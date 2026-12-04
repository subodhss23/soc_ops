# Aegis SOC — Production Deployment (AlmaLinux + Podman)

This is the copy-paste runbook for running Aegis SOC on an AlmaLinux server behind Caddy, with a shared PostgreSQL server for the account layer. It assumes a fresh AlmaLinux 9 VPS and a DNS name you control.

> **Current build note.** v1 is local-first: the simulation runs in the browser and persists to `localStorage`. The container below serves the Next.js app; it does not yet read Postgres. Postgres, Google OIDC, Stripe, and PostHog are provisioned now so the production account layer can be enabled without re-architecting the host. Sections marked **[account layer]** apply when that service lands. The simulation itself stays client-side.

---

## 1. Target topology

```
Internet
   │ 443/80
   ▼
 Caddy (TLS, security headers, rate limits)
   │ 127.0.0.1:3010
   ▼
 Podman container: aegis-soc (rootless, non-root user)
   │
   ├── [account layer] Postgres 16 on db.internal:5432  (database: aegis_soc)
   ├── [account layer] Google OIDC
   ├── [account layer] Stripe Checkout + webhook
   └── [account layer] PostHog
```

- One shared Postgres server hosts one database per app. This app owns `aegis_soc` only.
- The app never exposes Postgres, Stripe, or Google secrets to the browser.
- Caddy terminates TLS. The app binds loopback only.
- Podman runs rootless under a dedicated `aegis` system user, with systemd linger enabled.

---

## 2. Host preparation

Run as a sudo-capable user on AlmaLinux 9.

```bash
sudo dnf -y update
sudo dnf -y install podman git curl tar jq policycoreutils-python-utils
sudo dnf -y install epel-release
sudo dnf -y install caddy
sudo systemctl enable --now podman.socket
```

Create the service user:

```bash
sudo useradd --create-home --shell /bin/bash aegis
sudo loginctl enable-linger aegis
```

Firewall:

```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

SELinux stays enforcing. Container bind mounts use `:Z`.

---

## 3. Get the code

```bash
sudo -iu aegis
mkdir -p ~/apps && cd ~/apps
git clone <YOUR_REPO_URL> aegis-soc
cd aegis-soc
git checkout main
```

If you deploy from a tarball instead of Git:

```bash
mkdir -p ~/apps/aegis-soc && cd ~/apps/aegis-soc
tar -xzf /tmp/aegis-soc.tar.gz --strip-components=1
```

---

## 4. Containerfile

A ready-to-build `Containerfile` ships in the repo root. It is reproduced here so you can audit the layers:

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3010
ENV HOSTNAME=0.0.0.0

RUN addgroup -S aegis && adduser -S aegis -G aegis

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/package-lock.json ./package-lock.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts

USER aegis
EXPOSE 3010

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3010/login').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "start"]
```

Build:

```bash
cd ~/apps/aegis-soc
podman build -t aegis-soc:1.0.0 .
podman images | grep aegis-soc
```

The image is self-contained and runs as the unprivileged `aegis` user.

---

## 5. Environment file

Create the env directory and file. Use real values; never commit them.

```bash
sudo mkdir -p /etc/aegis-soc
sudo chown aegis:aegis /etc/aegis-soc
sudo chmod 700 /etc/aegis-soc
sudo -u aegis tee /etc/aegis-soc/aegis.env >/dev/null <<'ENV'
# ---- runtime ----
NODE_ENV=production
PORT=3010
APP_URL=https://soc.example.com

# ---- [account layer] database ----
DATABASE_URL=postgresql://aegis_soc:REPLACE_ME@db.internal:5432/aegis_soc?sslmode=require

# ---- [account layer] Google OIDC ----
GOOGLE_CLIENT_ID=REPLACE_ME.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=REPLACE_ME
AUTH_SECRET=REPLACE_WITH_32_BYTES_OF_RANDOM_HEX

# ---- [account layer] Stripe ----
STRIPE_SECRET_KEY=sk_live_REPLACE_ME
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_ME
STRIPE_PRICE_PRO_MONTHLY=price_REPLACE_ME
STRIPE_PRICE_PRO_YEARLY=price_REPLACE_ME
STRIPE_PRICE_TEAM_MONTHLY=price_REPLACE_ME

# ---- [account layer] PostHog ----
NEXT_PUBLIC_POSTHOG_KEY=phc_REPLACE_ME
NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
ENV
sudo chmod 600 /etc/aegis-soc/aegis.env
```

Generate the auth secret:

```bash
openssl rand -hex 32
```

Do not put any of these in `NEXT_PUBLIC_*` unless the browser is supposed to see them. Only the PostHog project key and host are public.

---

## 6. Run the container (manual first)

```bash
sudo -iu aegis
podman run -d --name aegis-soc \
  --restart=unless-stopped \
  -p 127.0.0.1:3010:3010 \
  --env-file /etc/aegis-soc/aegis.env \
  --security-opt label=disable \
  aegis-soc:1.0.0

sleep 3
podman logs --tail 50 aegis-soc
curl -fsS http://127.0.0.1:3010/login >/dev/null && echo "app up"
```

`--security-opt label=disable` is used because no host path is mounted. If you later mount files, keep SELinux enforcing and use `:Z` on the mount instead.

Use `podman generate systemd` only for throwaway tests. For production, use a Quadlet unit (next).

---

## 7. Quadlet service

As the `aegis` user:

```bash
mkdir -p ~/.config/containers/systemd
cat > ~/.config/containers/systemd/aegis-soc.container <<'UNIT'
[Unit]
Description=Aegis SOC
After=network-online.target
Wants=network-online.target

[Container]
Image=localhost/aegis-soc:1.0.0
ContainerName=aegis-soc
PublishPort=127.0.0.1:3010:3010
EnvironmentFile=/etc/aegis-soc/aegis.env
NoNewPrivileges=true
DropCapability=all
AddCapability=NET_BIND_SERVICE
SecurityLabelDisable=true
AutoUpdate=registry

[Service]
Restart=always
RestartSec=5
TimeoutStartSec=120

[Install]
WantedBy=default.target
UNIT

systemctl --user daemon-reload
systemctl --user enable --now aegis-soc.service
systemctl --user status aegis-soc.service --no-pager
```

`NET_BIND_SERVICE` is only needed if you bind a privileged port inside the container; the app binds 3010, so you can remove it.

---

## 8. Caddy (TLS + reverse proxy)

Create `/etc/caddy/Caddyfile` as root:

```caddyfile
soc.example.com {
  encode zstd gzip

  header {
    Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
    X-Content-Type-Options "nosniff"
    X-Frame-Options "DENY"
    Referrer-Policy "strict-origin-when-cross-origin"
    Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"
    -Server
  }

  @blocked path /overview.html /AGENTS.md /prompts.md /prd.md /design.md /architecture.md /technical_architect.md /production.md /security.md /testing.md
  respond @blocked 404

  reverse_proxy 127.0.0.1:3010 {
    health_uri /login
    health_interval 30s
    health_timeout 5s
  }

  log {
    output file /var/log/caddy/aegis-soc-access.log {
      roll_size 50mb
      roll_keep 10
    }
    format json
  }
}
```

> The internal docs live in the repo root, not in `public/`. They are not served by Next.js. The Caddy `@blocked` rule above is defense in depth in case an operator ever copies the docs into a served directory.

Reload:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
```

Open `https://soc.example.com`. First certificate issuance needs ports 80 and 443 reachable.

---

## 9. Postgres [account layer]

The app uses the shared Postgres server, with its own database and least-privilege role. Run this once as the Postgres superuser:

```sql
CREATE ROLE aegis_soc LOGIN PASSWORD 'REPLACE_WITH_A_LONG_RANDOM_PASSWORD';
CREATE DATABASE aegis_soc OWNER aegis_soc;
REVOKE ALL ON DATABASE aegis_soc FROM PUBLIC;
GRANT CONNECT ON DATABASE aegis_soc TO aegis_soc;
```

Connect and create the schema when the account layer is enabled:

```bash
psql "postgresql://aegis_soc:...@db.internal:5432/aegis_soc?sslmode=require" -f db/schema.sql
```

The schema is documented in `technical_architect.md` §10 and `security.md` §6. Rules:

- One database per app. Do not share tables across apps.
- The app role owns only `aegis_soc`; it cannot read other app databases.
- `sslmode=require`; prefer certificate verification (`verify-full`) on the private network.
- Use a separate migration role for DDL, and a runtime role with DML only.
- Never expose Postgres to the internet. Firewall it to the app host (or a private network).
- Back up with `pg_dump` (see §11).

Example `pg_hba.conf` entry on the DB server:

```
hostssl aegis_soc aegis_soc 10.0.0.0/24 scram-sha-256
```

---

## 10. Google, Stripe, PostHog [account layer]

### Google OIDC

1. Google Cloud Console → APIs & Services → Credentials → OAuth client ID → Web application.
2. Authorized redirect URI: `https://soc.example.com/api/auth/callback/google`.
3. Authorized JavaScript origin: `https://soc.example.com`.
4. Put the client ID/secret in `/etc/aegis-soc/aegis.env`.
5. Restart the service. Test in an incognito window.

### Stripe

1. Create products/prices for Pro monthly, Pro yearly, and Team monthly. Put the price IDs in the env file.
2. Add the webhook endpoint: `https://soc.example.com/api/stripe/webhook`.
3. Subscribe to `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`.
4. Put the signing secret in `STRIPE_WEBHOOK_SECRET`.
5. Test with the Stripe CLI against staging before going live:

```bash
stripe listen --forward-to https://staging.soc.example.com/api/stripe/webhook
stripe trigger checkout.session.completed
```

6. Verify the app rejects unsigned or replayed events.

### PostHog

1. Create a project. Use the project key and host in the env file.
2. Enable autocapture only for UI elements that contain no evidence text.
3. Never send free-text notes, hostnames, hashes, or emails. Use the event list in `prompts.md` §13.
4. Confirm consent/cookie behavior for your jurisdiction.

---

## 11. Backups

Postgres [account layer]:

```bash
sudo -u postgres mkdir -p /var/backups/aegis-soc
sudo -u postgres pg_dump -Fc aegis_soc > /var/backups/aegis-soc/aegis_soc-$(date +%F).dump
```

Retain 14 daily, 8 weekly, 12 monthly. Copy off-host. Test a restore quarterly:

```bash
createdb aegis_soc_restore
pg_restore -d aegis_soc_restore /var/backups/aegis-soc/aegis_soc-2026-12-02.dump
```

The simulation itself is client-side; there is no server telemetry to back up. If progress sync is enabled, it is in Postgres and covered by the dump.

Caddy logs rotate via Caddy's own `roll_size`/`roll_keep`. Podman logs:

```bash
sudo -u aegis podman logs --tail 200 aegis-soc
journalctl --user -u aegis-soc -n 200 --no-pager
```

---

## 12. Upgrade

Build a new tag, test locally, then swap:

```bash
cd ~/apps/aegis-soc
git pull --ff-only
podman build -t aegis-soc:1.0.1 .
podman stop aegis-soc
podman rm aegis-soc
podman run -d --name aegis-soc --restart=unless-stopped \
  -p 127.0.0.1:3010:3010 \
  --env-file /etc/aegis-soc/aegis.env \
  aegis-soc:1.0.1
curl -fsS http://127.0.0.1:3010/login >/dev/null && echo "healthy"
```

Quadlet path: update `Image=localhost/aegis-soc:1.0.1`, then:

```bash
systemctl --user daemon-reload
systemctl --user restart aegis-soc.service
```

Zero-downtime option: run the new version on `127.0.0.1:3011`, verify it, switch Caddy upstream, then stop the old container. Keep the previous image tag for rollback.

---

## 13. Rollback

```bash
podman stop aegis-soc
podman rm aegis-soc
podman run -d --name aegis-soc --restart=unless-stopped \
  -p 127.0.0.1:3010:3010 \
  --env-file /etc/aegis-soc/aegis.env \
  aegis-soc:1.0.0
```

For the account layer, roll back the app only after confirming the previous schema version is compatible. If a migration is destructive, restore the database dump first.

---

## 14. Go-live checklist

- [ ] `https://soc.example.com` serves a valid certificate (A grade on SSL Labs).
- [ ] `http://` redirects to `https://`.
- [ ] `curl -I https://soc.example.com/login` shows HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`.
- [ ] `/overview.html`, `/prompts.md`, `/prd.md` return 404 externally.
- [ ] The app is not reachable on `:3010` from the public interface (`ss -ltnp` shows 127.0.0.1).
- [ ] Container runs as non-root; `podman inspect` shows no privileged mode.
- [ ] `podman healthcheck run aegis-soc` passes.
- [ ] `systemctl --user status aegis-soc` is active; linger is enabled.
- [ ] Postgres is not publicly reachable; the app role can only use `aegis_soc`.
- [ ] `pg_dump` cron works and a restore has been tested.
- [ ] Stripe webhook signature verification passes; failed events are logged.
- [ ] Google OAuth redirect works in incognito; sessions expire correctly.
- [ ] PostHog receives no PII or evidence text.
- [ ] Caddy access logs rotate; no secrets in logs.
- [ ] A new image can be built, deployed, and rolled back in under five minutes.
- [ ] README screenshot and design docs match the deployed build.
