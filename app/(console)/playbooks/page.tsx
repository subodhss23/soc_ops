"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  Field,
  Kpi,
  LinkBtn,
  Modal,
  PageHeader,
  Panel,
  ProgressBar,
  Search,
  SimTime,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import { createPlaybook, useSoc } from "@/lib/store";
import type { Playbook } from "@/lib/types";

export default function PlaybooksPage() {
  const playbooks = useSoc((s) => s.playbooks);
  const incidents = useSoc((s) => s.incidents);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builder, setBuilder] = useState({
    name: "", description: "", trigger: "", category: "containment" as Playbook["category"],
    steps: [
      { name: "Correlate affected telemetry", description: "Collect process, identity, and network context.", type: "enrichment" as const, integration: "Aegis XDR", requiresApproval: false },
      { name: "Contain affected endpoint", description: "Isolate the host while preserving response access.", type: "action" as const, integration: "EDR", requiresApproval: true },
      { name: "Notify and document", description: "Post the outcome to the incident and notify the owner.", type: "notification" as const, integration: "Slack", requiresApproval: false },
    ],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return playbooks.filter((pb) => {
      if (category !== "all" && pb.category !== category) return false;
      if (q && !`${pb.name} ${pb.description} ${pb.trigger} ${pb.integrations.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [playbooks, search, category]);

  const runs = playbooks.flatMap((pb) => pb.runs.map((run) => ({ pb, run })));
  const waiting = runs.filter((r) => r.run.status === "waiting-approval").length;
  const success = Math.round((runs.filter((r) => r.run.status === "completed").length / Math.max(1, runs.length)) * 100);
  const openIncidents = incidents.filter((i) => i.status !== "closed");

  return (
    <>
      <PageHeader
        guide="playbooks-header"
        eyebrow={<><span className="sim-dot" /> Operate · SOAR · {playbooks.length} playbooks</>}
        title="Playbooks"
        sub="Automate enrichment, approvals, containment, and notification. Every step is visible, attributable, and reversible where it matters."
        actions={<><Btn icon="clock" onClick={() => { const element = document.getElementById("executions"); element?.scrollIntoView({ behavior: "smooth" }); }}>Execution history</Btn><Btn data-guide="playbooks-new" variant="primary" icon="plus" onClick={() => setBuilderOpen(true)}>New playbook</Btn><LinkBtn href="/academy/20" variant="subtle" icon="book">SOAR drill</LinkBtn></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Playbooks" value={playbooks.length} sub={`${playbooks.filter((p) => p.enabled).length} enabled`} icon="workflow" />
        <Kpi label="Executions" value={runs.length} sub="Last 30 days" icon="play" />
        <Kpi label="Success rate" value={`${success}%`} sub="Completed without failure" tone="good" icon="check-circle" />
        <Kpi label="Avg runtime" value={`${Math.round(playbooks.reduce((sum, p) => sum + p.avgRuntimeSeconds, 0) / playbooks.length)}s`} sub="Per execution" icon="timer" />
        <Kpi label="Awaiting approval" value={waiting} sub="Analyst action required" tone={waiting ? "warn" : ""} icon="lock" />
        <Kpi label="Active incidents" value={openIncidents.length} sub="Available run targets" icon="siren" />
      </div>

      <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 12 }}>
        <Search value={search} onChange={setSearch} placeholder="Search playbook, trigger, integration…" className="grow" />
        <select className="select sm" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 160 }}>
          <option value="all">All categories</option>
          {["phishing", "ransomware", "credential-theft", "containment", "enrichment", "notification"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="grid grid-3" style={{ marginBottom: 14 }}>
        {filtered.map((pb) => (
          <PlaybookCard key={pb.id} playbook={pb} />
        ))}
      </div>
      {filtered.length === 0 ? <EmptyState icon="workflow" title="No playbooks match" sub="Clear the filters or create a new automation from the detection page." /> : null}

      <div id="executions">
        <Panel title="Execution history" sub="Most recent automated responses" icon="play" flush guide="playbooks-runs" actions={<Badge tone={waiting ? "warn" : "ok"}>{waiting ? `${waiting} awaiting approval` : "No pending approvals"}</Badge>}>
          <div className="table-wrap flush">
            <table className="data compact">
              <thead><tr><th>Run</th><th>Playbook</th><th>Target</th><th>Triggered by</th><th>Started</th><th>Status</th><th className="num">Duration</th><th /></tr></thead>
              <tbody>
                {runs.sort((a, b) => b.run.startedAt.localeCompare(a.run.startedAt)).slice(0, 16).map(({ pb, run }) => (
                  <tr key={run.id}>
                    <td className="mono-cell">{run.id}</td>
                    <td><Link href={`/playbooks/${pb.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{pb.name}</Link></td>
                    <td className="mono-cell">{run.targetId}</td>
                    <td className="mono-cell">{run.triggeredBy}</td>
                    <td className="mono-cell"><SimTime iso={run.startedAt} /></td>
                    <td><Badge tone={run.status === "completed" ? "ok" : run.status === "failed" || run.status === "cancelled" ? "danger" : "warn"}>{run.status}</Badge></td>
                    <td className="num">{run.durationSeconds ?? "—"}s</td>
                    <td><Link href={`/playbooks/${pb.id}?run=${run.id}`} className="btn xs subtle">Inspect</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {runs.length === 0 ? <EmptyState icon="workflow" title="No executions" sub="Run a playbook against an active incident to populate the history." /> : null}
          </div>
        </Panel>
      </div>

      <Modal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title="New SOAR playbook"
        size="xl"
        footer={<><Btn variant="ghost" onClick={() => setBuilderOpen(false)}>Cancel</Btn><Btn variant="primary" icon="plus" disabled={!builder.name.trim() || builder.steps.length === 0} onClick={() => {
          createPlaybook(builder);
          setBuilderOpen(false);
          setBuilder({ ...builder, name: "", description: "", trigger: "" });
        }}>Create playbook</Btn></>}
      >
        <div className="stack-sm">
          <div className="row" style={{ gap: 10 }}>
            <div className="field grow"><label>Playbook name</label><input className="input" value={builder.name} onChange={(e) => setBuilder({ ...builder, name: e.target.value })} placeholder="e.g. Suspicious SaaS OAuth Grant Response" autoFocus /></div>
            <div className="field" style={{ width: 170 }}><label>Category</label><select className="select" value={builder.category} onChange={(e) => setBuilder({ ...builder, category: e.target.value as Playbook["category"] })}>{["phishing", "ransomware", "credential-theft", "containment", "enrichment", "notification"].map((c) => <option key={c} value={c}>{c}</option>)}</select></div>
          </div>
          <div className="field"><label>Description</label><textarea className="textarea" value={builder.description} onChange={(e) => setBuilder({ ...builder, description: e.target.value })} placeholder="What decision does this orchestrate?" /></div>
          <div className="field"><label>Trigger</label><input className="input" value={builder.trigger} onChange={(e) => setBuilder({ ...builder, trigger: e.target.value })} placeholder="e.g. OAuth consent grant from a new application" /></div>
          <div className="section-title">Steps</div>
          {builder.steps.map((step, index) => (
            <div key={index} className="panel" style={{ padding: 10 }}>
              <div className="row between" style={{ marginBottom: 5 }}>
                <span className="mono tiny faint">STEP {index + 1}</span>
                <button className="icon-btn" style={{ width: 22, height: 22 }} onClick={() => setBuilder({ ...builder, steps: builder.steps.filter((_, i) => i !== index) })} aria-label="Remove step"><Icon name="trash" size={11} /></button>
              </div>
              <div className="row" style={{ gap: 7 }}>
                <input className="input" value={step.name} onChange={(e) => setBuilder({ ...builder, steps: builder.steps.map((s, i) => i === index ? { ...s, name: e.target.value } : s) })} placeholder="Step name" />
                <select className="select" style={{ width: 135 }} value={step.type} onChange={(e) => setBuilder({ ...builder, steps: builder.steps.map((s, i) => i === index ? { ...s, type: e.target.value as typeof step.type } : s) })}>{["enrichment", "condition", "action", "approval", "manual", "notification"].map((t) => <option key={t} value={t}>{t}</option>)}</select>
                <input className="input" style={{ width: 145 }} value={step.integration ?? ""} onChange={(e) => setBuilder({ ...builder, steps: builder.steps.map((s, i) => i === index ? { ...s, integration: e.target.value } : s) })} placeholder="Integration" />
              </div>
              <input className="input mt-8" value={step.description} onChange={(e) => setBuilder({ ...builder, steps: builder.steps.map((s, i) => i === index ? { ...s, description: e.target.value } : s) })} placeholder="What does this step do?" />
              <label className="switch mt-8"><input type="checkbox" checked={step.requiresApproval} onChange={(e) => setBuilder({ ...builder, steps: builder.steps.map((s, i) => i === index ? { ...s, requiresApproval: e.target.checked } : s) })} /><span className="switch-track" /><span className="tiny faint">Requires analyst approval</span></label>
            </div>
          ))}
          <Btn size="sm" variant="subtle" icon="plus" onClick={() => setBuilder({ ...builder, steps: [...builder.steps, { name: "", description: "", type: "action", integration: "Aegis XDR", requiresApproval: false }] })}>Add step</Btn>
          <div className="info-box warn">Custom playbooks execute simulated integrations. Approval gates pause the run until an analyst approves.</div>
        </div>
      </Modal>
    </>
  );
}

function PlaybookCard({ playbook }: { playbook: Playbook }) {
  const lastRun = playbook.runs.map((r) => r.startedAt).sort().at(-1);
  const categoryColor = playbook.category === "ransomware" ? "danger" : playbook.category === "phishing" ? "warn" : playbook.category === "credential-theft" ? "violet" : playbook.category === "containment" ? "accent" : "";
  return (
    <Panel className="playbook-card">
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div className="row" style={{ gap: 8 }}>
          <span className="host-icon" style={{ width: 30, height: 30, color: "var(--accent)" }}><Icon name="workflow" size={15} /></span>
          <div>
            <Link href={`/playbooks/${playbook.id}`} className="strong" style={{ fontSize: 13, color: "var(--text-strong)" }}>{playbook.name}</Link>
            <div className="mono tiny faint">{playbook.id} · v{playbook.version}</div>
          </div>
        </div>
        <Badge tone={playbook.enabled ? "ok" : "warn"}>{playbook.enabled ? "Enabled" : "Paused"}</Badge>
      </div>
      <div className="small faint" style={{ marginTop: 8, lineHeight: 1.55, minHeight: 34 }}>{playbook.description}</div>
      <div className="row wrap" style={{ marginTop: 8 }}>
        <Badge tone={categoryColor}>{playbook.category}</Badge>
        <Badge>{playbook.steps.length} steps</Badge>
        <Badge tone="violet">{playbook.integrations.length} integrations</Badge>
      </div>
      <div className="divider" />
      <div className="row between" style={{ fontSize: 9 }}>
        <span className="faint">Success rate</span>
        <span className="mono">{playbook.successRate}%</span>
      </div>
      <ProgressBar value={playbook.successRate} thin />
      <div className="row between mt-8">
        <span className="mono tiny faint">{lastRun ? <>Last run <SimTime iso={lastRun} /></> : "Never run"}</span>
        <LinkBtn href={`/playbooks/${playbook.id}`} size="xs" icon="arrow-right">Open</LinkBtn>
      </div>
    </Panel>
  );
}
