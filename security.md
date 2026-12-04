# Aegis SOC — Security

**Scope:** the simulator, its local-first runtime, and the production account layer (Google OIDC, Postgres, Stripe, PostHog). The app does not connect to real endpoints, mailboxes, identity providers, network devices, or malware.

> **Trust boundary in one sentence:** everything the learner sees is fictional and runs in their browser; the only production secrets and personal data live in the server-side account layer, which is not in this build yet.

---

## 1. Assets and data classification

| Asset | Where it lives | Classification | Notes |
|---|---|---|---|
| Simulated telemetry, alerts, incidents | Browser `localStorage` | Public/fictional | No real people, hosts, or IOCs |
| Analyst profile and progress | Browser today; Postgres in production | Personal (low) | Name/email only after Google sign-in |
| Notes and dispositions | Browser today; Postgres later | Personal / user content | Never send to analytics |
| Session tokens | HTTP-only cookies in production | Confidential | Rotate on privilege change |
| Stripe customer/subscription IDs | Postgres + Stripe | Confidential | No card data touches the app |
| Google subject/email | Postgres | Personal | Minimal scope, delete on request |
| PostHog events | PostHog | Pseudonymous | No evidence, hostnames, hashes, or emails |
| Secrets | Env file / Podman secret | Secret | Never in the image or client bundle |

**Out of scope:** real customer telemetry, malware samples, production incident data, PII beyond the account.

---

## 2. Threat model

### 2.1 What an attacker might want

- Free access to paid content by tampering with entitlement.
- Another learner's account/progress.
- Secrets (Stripe, Google, database, PostHog).
- A way to make the app serve malicious content (XSS) to other users.
- Denial of service against the login or webhook.
- Reputation damage by making the simulation look like it handles real victim data.

### 2.2 Trust boundaries

```
[Browser: untrusted] ──HTTPS──▶ [Caddy: TLS, headers, rate limit]
                                      │
                                      ▼
                              [Next.js: trusted app]
                                 │      │       │
                          [Postgres] [Stripe] [Google OIDC]
                                 │
                            [PostHog: external]
```

Everything from the browser is untrusted, including the entire simulation state. The server must never trust a client-sent plan, role, entitlement, or price.

### 2.3 Primary threats and controls

| Threat | Control |
|---|---|
| Client-side entitlement tampering | Server-side entitlement check on every paid route/API; the client only renders what the server authorizes |
| Stolen session | HTTP-only, Secure, SameSite=Lax cookies; short-lived sessions; rotate on login/password/privilege change; revoke on logout |
| XSS via notes/free text | React escaping by default; no `dangerouslySetInnerHTML` for user content; CSP; output encoding for Markdown |
| CSRF on state-changing endpoints | SameSite cookies + origin check + anti-CSRF token for non-GET; Stripe webhook uses signature, not cookies |
| Open redirect | Allowlist post-login paths; never accept an arbitrary `returnTo` URL |
| Account enumeration | Uniform responses/timing for sign-in and password reset |
| Brute force / credential stuffing | Rate limits at Caddy and app; Google OIDC removes password handling |
| Stripe webhook forgery/replay | Verify `Stripe-Signature`, enforce timestamp tolerance, idempotency keys |
| Postgres exposure | Private network/firewall, `sslmode=require/verify-full`, least-privilege role, no superuser in the app |
| Secret leakage | Env file mode 600 / Podman secret; no secrets in `NEXT_PUBLIC_*`; rotate; scan the repo |
| Supply chain | Lockfile, `npm ci`, dependency review, minimal dependencies, pinned base image |
| Analytics PII | Event allowlist; no free text, hostnames, hashes, emails; redact IPs if configured |
| Container escape / host compromise | Rootless Podman, non-root user, no privileged, no host mounts, SELinux enforcing |
| DoS | Caddy rate limits, request body limits, timeouts, health checks, resource limits on the container |
| Phishing the learner | Clear simulation label; no request for real credentials; no external redirects in the demo |

---

## 3. OWASP Top 10 (2021) mapping

| Category | How Aegis addresses it |
|---|---|
| **A01 Broken Access Control** | Server-side entitlement and ownership checks; no client-trusted plan; paid routes gated; IDOR checks on account/progress records. |
| **A02 Cryptographic Failures** | TLS everywhere; HSTS; no secrets in client; Postgres TLS; secure cookies; no custom crypto. |
| **A03 Injection** | React JSX escaping; parameterized SQL; the hunt engine is a parser, not `eval`; no shell interpolation. |
| **A04 Insecure Design** | Simulation/real boundary explicit; one primary action; destructive confirmations; threat model in this doc; abuse cases considered in paywall and demo. |
| **A05 Security Misconfiguration** | Security headers in Caddy; no directory listing; docs not served; non-root container; default-deny firewall; no debug in production. |
| **A06 Vulnerable Components** | Lockfile, `npm ci`, dependency review before release, minimal dependency surface, base image updates. |
| **A07 Identification/Authentication Failures** | Google OIDC; session rotation; rate limits; uniform auth errors; no custom password store. |
| **A08 Software/Data Integrity** | Stripe signature verification; lockfile; signed container images when registry supports it; no runtime `eval`; deterministic seed integrity. |
| **A09 Logging/Monitoring Failures** | Audit log for actions; server access logs; auth and webhook events logged without secrets/PII; alerting on webhook failures and 5xx spikes. |
| **A10 SSRF** | No user-supplied URL fetch. The app never makes outbound requests from learner input. Stripe/Google are fixed endpoints. |

---

## 4. Current build controls

- Local-first: no server API, database, or external calls.
- No real telemetry, malware, credentials, or PII.
- All state is browser-local; reset is explicit.
- Deterministic seed; no `eval`, no `dangerouslySetInnerHTML` for user input.
- Strict TypeScript; production build passes.
- No analytics or payment code in this build, therefore no secrets to leak.
- Clear simulation labelling in the login footer and status bar.
- Destructive actions confirm and record an audit entry in the simulated state.

**Known limitations of the current build**

- `localStorage` is readable by anyone with access to the browser profile. It contains only fictional data today.
- There is no server-side auth or entitlement yet; do not deploy this as a paid product without Phase 4.
- No CSP is set because there is no production server in this build; add it at the edge (see production.md).
- No rate limiting in the app; add it at Caddy and in the account API.
- The simulation state can be edited by the user. That is acceptable for a training sandbox and must not be used for assessment integrity in a paid cohort without server-side attestation.

---

## 5. Production controls (account layer)

### Authentication

- Google OIDC with PKCE; state and nonce validated.
- Session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, short TTL, rotation on login.
- Sign-out invalidates the server session, not just the client cookie.
- No passwords are stored.
- Admin/trainer roles are explicit and checked server-side.

### Authorization

- `requireEntitlement(accountId, feature)` on the server for every paid route and API.
- Account IDs never come from the client; derive from the session.
- Progress writes are scoped to the session account.
- Stripe price IDs are mapped server-side; never accept a client-supplied amount.

### Database

- Dedicated `aegis_soc` database and role.
- Parameterized queries only.
- Least privilege: runtime role has DML on app tables, no DDL, no superuser.
- TLS to Postgres; `scram-sha-256`.
- Migrations run from a separate role in a controlled job.
- Backups encrypted at rest; restore tested.

### Payments

- Stripe Checkout for card collection; no card data in the app.
- Webhook signature verification with timestamp tolerance.
- Idempotency for webhook handlers.
- Reconcile subscription state on a schedule, not only on webhook.
- Never unlock based on a client callback.

### Analytics

- PostHog project key is public by design; the personal API key is not.
- Event allowlist; properties are enums/numbers, not free text.
- No hostnames, hashes, notes, emails, or IPs.
- Respect consent and regional requirements; support opt-out.

### Edge

- Caddy/Nginx TLS, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- CSP after the account layer: `default-src 'self'`; scripts from self and the PostHog host; no `unsafe-eval`; frame-ancestors none.
- Request body limits and timeouts.
- Rate limits on `/api/auth/*`, `/api/stripe/*`, and login.
- Internal docs are not served; block them at the edge as defense in depth.

### Container and host

- Rootless Podman, non-root user, no privileged mode, no host network.
- Read-only root filesystem where possible; tmpfs for writable paths.
- SELinux enforcing; `:Z` on any bind mount.
- Firewall: only 80/443 public; 3010 loopback; Postgres private.
- Automatic security updates for the host; image rebuild cadence monthly or on CVE.
- Secrets in a 600 env file or Podman secret, not in the image.

---

## 6. Data protection

- Minimize: only Google subject, email, name, avatar, entitlement, progress, and portfolio items.
- Retention: progress 24 months after last activity; analytics 90 days; delete on request.
- Right to deletion: delete the account row cascades progress, missions, assessments, drills, portfolio, audit.
- Export: workspace JSON in the demo; a server-side account export when the account layer lands.
- Encryption: TLS in transit; disk encryption at rest on the VPS and Postgres host.
- Backups: encrypted; access limited; restore tested.
- No sensitive data in logs: redact cookies, tokens, query strings with auth codes, Stripe payloads beyond IDs.

---

## 7. Secure development

- TypeScript strict; no `any` creep in security-sensitive code.
- Lockfile committed; `npm ci` in CI and production.
- Dependency review before adding a package; prefer the platform.
- No `dangerouslySetInnerHTML` for learner content.
- No `eval` or `new Function` in the query engine.
- Secrets never committed; `.env*.local` is ignored; production env is host-managed.
- PR review for auth, entitlement, payment, and database changes.
- Threat model updated when a new trust boundary appears.

---

## 8. Incident response (production)

1. **Detect:** 5xx spike, webhook failures, auth anomaly, unexpected entitlement changes, secret scanning alert.
2. **Contain:** rotate the affected secret; revoke sessions; block the source at Caddy; pause the webhook endpoint if forged.
3. **Eradicate:** patch the dependency or code path; rebuild and redeploy the image; invalidate sessions.
4. **Recover:** restore from a verified backup if data integrity is in question; verify entitlement reconciliation.
5. **Learn:** write a short post-incident note with timeline, impact, root cause, and the control that failed. Update this document.

**Contacts:** founder/on-call, hosting provider, Stripe dashboard, Google Cloud console, PostHog project.

---

## 9. Security release checklist

- [ ] No secrets in the repo, image, or client bundle.
- [ ] `npm ci` and `npm run build` pass from a clean checkout.
- [ ] Entitlement is server-side for every paid feature.
- [ ] Stripe webhook signature verified and idempotent.
- [ ] Session cookies are `HttpOnly`, `Secure`, `SameSite`.
- [ ] Security headers set at the edge; CSP reviewed after the account layer.
- [ ] Postgres is private, TLS, least privilege.
- [ ] Rate limits on auth and webhook endpoints.
- [ ] Container runs rootless/non-root, no privileged, no host mounts.
- [ ] Internal docs return 404 externally.
- [ ] Analytics event allowlist contains no PII/free text.
- [ ] Deletion and export paths work.
- [ ] Backup restore tested.
- [ ] Simulation label is visible on login and in the status bar.
