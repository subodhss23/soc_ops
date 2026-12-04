"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AegisMark, Icon } from "@/components/icons";
import { Btn, Field, ToastHost } from "@/components/ui";
import { ANALYST_PROFILES } from "@/lib/seed";
import { getState, hydrateStore, login, useSoc } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const hydrated = useSoc((s) => s.hydrated);
  const profile = useSoc((s) => s.profile);
  const theme = useSoc((s) => s.settings.theme);
  const [selected, setSelected] = useState("alex-mercer");
  const [password, setPassword] = useState("aegis-demo");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    hydrateStore();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (hydrated && profile) router.replace("/learn");
  }, [hydrated, profile, router]);

  function enter() {
    setBusy(true);
    login(selected);
    setTimeout(() => router.push("/learn"), 220);
  }

  return (
    <main className="login">
      <section className="login-art">
        <div className="login-brand">
          <span className="brand-mark" style={{ width: 38, height: 38, borderRadius: 11 }}>
            <AegisMark size={24} />
          </span>
          <div>
            <div className="brand-name" style={{ fontSize: 17 }}>AEGIS SOC</div>
            <div className="brand-sub">Security Operations Simulator</div>
          </div>
          <span className="chip accent" style={{ marginLeft: 8 }}><span className="sim-dot" />SIM</span>
        </div>

        <div className="login-art-body">
          <div className="login-kicker"><Icon name="radio" size={12} /> Northwind Logistics · 150 endpoints · live queue</div>
          <h1 className="login-headline">
            Learn the shift.<br />
            <em>Not just the tool.</em>
          </h1>
          <p className="login-lead">
            Investigate malicious processes, contain real-looking intrusions, hunt across telemetry, and run incident command — in a
            console modeled on CrowdStrike Falcon, SentinelOne Singularity, and Cortex XSIAM.
          </p>

          <div className="login-console" aria-label="Simulated watch-floor telemetry">
            <div className="login-console-head">
              <span className="dots"><span /><span /><span /></span>
              <span>northwind / watch-a / ingest</span>
              <span>TLP:CLEAR</span>
            </div>
            <div className="login-console-body" role="img" aria-label="A sample of the simulated alert stream">
              <div className="login-console-line"><span className="t">08:00:04</span><span className="src">shift</span><span className="msg">open — A. Mercer · Tier 2 · ATP</span><span className="sev info">INFO</span></div>
              <div className="login-console-line"><span className="t">08:02:11</span><span className="src">edr</span><span className="msg">DNS queries with high entropy · SRV-DC-RTM-02</span><span className="sev crit">CRIT</span></div>
              <div className="login-console-line"><span className="t">08:03:47</span><span className="src">id</span><span className="msg">service account interactive logon · WEB-EDGE-073</span><span className="sev high">HIGH</span></div>
              <div className="login-console-line"><span className="t">08:05:02</span><span className="src">net</span><span className="msg">C2 beacon observed · 185.234.72.19</span><span className="sev crit">CRIT</span></div>
              <div className="login-console-line"><span className="t">08:06:33</span><span className="src">email</span><span className="msg">macro document delivered · invoice_Q4.docm</span><span className="sev high">HIGH</span></div>
              <div className="login-console-line"><span className="t">08:08:10</span><span className="src">cloud</span><span className="msg">role trust policy changed · prod-iam</span><span className="sev info">INFO</span></div>
            </div>
            <div className="login-console-foot">
              <span className="sim-dot" /> stream idle until sign-in · 9 sources · 150 endpoints
            </div>
          </div>

          <div className="login-stats">
            <div className="login-stat"><b>150</b><span>Endpoints</span></div>
            <div className="login-stat"><b>320</b><span>Alerts seeded</span></div>
            <div className="login-stat"><b>30</b><span>Shift academy</span></div>
            <div className="login-stat"><b>6</b><span>Attack campaigns</span></div>
          </div>
        </div>

        <div className="login-art-foot">
          <span className="sim-dot" />
          Simulation environment · fictional organization · no real telemetry
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-brand">
          <span className="brand-mark"><AegisMark size={19} /></span>
          <div>
            <b>AEGIS SOC</b>
            <span>Security operations simulator</span>
          </div>
        </div>
        <div className="login-card">
          <div className="page-eyebrow"><Icon name="lock" size={11} /> Secure analyst access</div>
          <h2>Enter the SOC</h2>
          <p className="sub">
            Choose an analyst profile. Your queue, incident state, and academy progress are restored from this browser.
          </p>

          <div className="field" style={{ marginBottom: 6 }}>
            <label>Analyst profile</label>
          </div>
          {ANALYST_PROFILES.map((analyst) => (
            <button
              key={analyst.id}
              className={`profile-option ${selected === analyst.id ? "active" : ""}`}
              onClick={() => setSelected(analyst.id)}
              type="button"
            >
              <span className="avatar">{analyst.initials}</span>
              <span>
                <span className="name" style={{ display: "block" }}>{analyst.name}</span>
                <span className="role" style={{ display: "block" }}>{analyst.role} · {analyst.team}</span>
              </span>
              {selected === analyst.id ? <span className="check"><Icon name="check-circle" size={17} /></span> : null}
            </button>
          ))}

          <div className="login-form">
            <Field label="Email">
              <input className="input" value={ANALYST_PROFILES.find((p) => p.id === selected)?.email ?? ""} readOnly />
            </Field>
            <Field label="Password" hint="Simulation credential — no real authentication occurs.">
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Btn variant="primary" size="lg" icon="arrow-right" className="block" onClick={enter} disabled={busy}>
              {busy ? "Opening workspace…" : "Enter Aegis SOC"}
            </Btn>
          </div>

          <div className="login-foot">
            <Icon name="info" size={10} style={{ verticalAlign: "-1px", marginRight: 4 }} />
            Local-first demo. Data stays in this browser. Reset anytime in Settings.
            <br />
            <span className="mono">v1.0 · Aegis Security · Training environment</span>
          </div>
        </div>
      </section>
      <ToastHost />
    </main>
  );
}
