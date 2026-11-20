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
  const [selected, setSelected] = useState("alex-mercer");
  const [password, setPassword] = useState("aegis-demo");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    hydrateStore();
  }, []);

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

          <div className="orbit" aria-hidden="true">
            <div className="orbit-ring" />
            <div className="orbit-core"><AegisMark size={42} /></div>
            {[
              { left: "47%", top: "6%", kind: "ok", label: "EP-014 · beacon" },
              { left: "86%", top: "24%", kind: "mal", label: "C2 185.234.72.19" },
              { left: "90%", top: "68%", kind: "mal", label: "LSASS dump" },
              { left: "56%", top: "90%", kind: "ok", label: "IAM anomaly" },
              { left: "14%", top: "74%", kind: "ok", label: "S3 exfil" },
              { left: "6%", top: "38%", kind: "ok", label: "Shadow copy" },
              { left: "26%", top: "16%", kind: "mal", label: "Invoice.docm" },
            ].map((node, index) => (
              <div key={node.label}>
                <span
                  className={`orbit-node ${node.kind}`}
                  style={{ left: node.left, top: node.top, animationDelay: `${index * 0.3}s` }}
                />
                <span className="orbit-label" style={{ left: `calc(${node.left} + 13px)`, top: `calc(${node.top} - 5px)` }}>
                  {node.label}
                </span>
              </div>
            ))}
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
              <span className="avatar" style={{ background: `linear-gradient(145deg, ${analyst.color}, ${analyst.color}99)` }}>{analyst.initials}</span>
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
