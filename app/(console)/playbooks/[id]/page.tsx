"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Badge,
  Btn,
  ConfirmDialog,
  EmptyState,
  Kpi,
  LinkBtn,
  Modal,
  PageHeader,
  Panel,
  ProgressBar,
  SimTime,
  TabBar,
} from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import type { PlaybookStep } from "@/lib/types";
import { approvePlaybookStep, cancelPlaybookRun, deletePlaybook, duplicatePlaybook, inspectEntity, retryPlaybookRun, runPlaybook, togglePlaybook, useSoc } from "@/lib/store";
import { formatDateTime } from "@/lib/format";

const STEP_ICON: Record<PlaybookStep["type"], IconName> = {
  enrichment: "search", condition: "git-branch", action: "zap", approval: "lock", manual: "user", notification: "bell",
};

const STEP_TONE: Record<PlaybookStep["type"], string> = {
  enrichment: "info", condition: "violet", action: "accent", approval: "warn", manual: "", notification: "ok",
};

export default function PlaybookDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const playbooks = useSoc((s) => s.playbooks);
  const incidents = useSoc((s) => s.incidents);
  const [tab, setTab] = useState("steps");
  const [runOpen, setRunOpen] = useState(false);
  const [targetId, setTargetId] = useState("");
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const playbook = useMemo(() => playbooks.find((p) => p.id === id), [playbooks, id]);
  const openIncidents = useMemo(() => incidents.filter((i) => i.status !== "closed"), [incidents]);
  const selectedRun = useMemo(() => playbook?.runs.find((r) => r.id === selectedRunId) ?? playbook?.runs[0] ?? null, [playbook, selectedRunId]);

  useEffect(() => {
    if (id) inspectEntity("playbook", id);
  }, [id]);

  useEffect(() => {
    if (!playbook) return;
    if (!targetId) setTargetId(openIncidents[0]?.id ?? "");
    if (typeof window !== "undefined") {
      const runParam = new URLSearchParams(window.location.search).get("run");
      if (runParam) setSelectedRunId(runParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbook?.id, openIncidents.length]);

  if (!playbook) {
    return <EmptyState icon="workflow" title="Playbook not found" sub="The playbook may have been removed by a reset." action={<LinkBtn href="/playbooks" icon="arrow-left">Back to playbooks</LinkBtn>} />;
  }

  const completedSteps = selectedRun?.steps.filter((s) => s.status === "completed").length ?? 0;

  function execute() {
    const runId = runPlaybook(playbook!.id, "incident", targetId);
    if (runId) setSelectedRunId(runId);
    setRunOpen(false);
    setTab("execution");
  }

  return (
    <>
      <PageHeader
        eyebrow={<><Link href="/playbooks" style={{ color: "var(--faint)" }}>Playbooks</Link> · {playbook.id} · {playbook.category}</>}
        title={playbook.name}
        sub={`${playbook.trigger} · ${playbook.steps.length} steps · owner ${playbook.owner} · version ${playbook.version}`}
        actions={<><Btn variant="primary" icon="play" onClick={() => setRunOpen(true)}>Run playbook</Btn><Btn icon={playbook.enabled ? "pause" : "play"} onClick={() => togglePlaybook(playbook.id)}>{playbook.enabled ? "Pause" : "Enable"}</Btn><Btn variant="subtle" icon="copy" onClick={() => duplicatePlaybook(playbook.id)}>Duplicate</Btn>{playbook.isCustom ? <Btn variant="ghost" icon="trash" onClick={() => setDeleteOpen(true)}>Delete</Btn> : null}<LinkBtn href="/playbooks" variant="subtle" icon="arrow-left">Library</LinkBtn></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Status" value={playbook.enabled ? "Enabled" : "Paused"} sub="Trigger-based" icon="workflow" tone={playbook.enabled ? "good" : "warn"} />
        <Kpi label="Success rate" value={`${playbook.successRate}%`} sub={`${playbook.runs.length} executions`} icon="check-circle" />
        <Kpi label="Avg runtime" value={`${playbook.avgRuntimeSeconds}s`} sub="End to end" icon="timer" />
        <Kpi label="Steps" value={playbook.steps.length} sub={`${playbook.steps.filter((s) => s.requiresApproval).length} approvals`} icon="git-branch" />
        <Kpi label="Integrations" value={playbook.integrations.length} sub={playbook.integrations.slice(0, 2).join(", ")} icon="layers" />
        <Kpi label="Last run" value={playbook.lastRun ? <SimTime iso={playbook.lastRun} /> : "—"} sub={playbook.runs[0]?.status ?? "No runs"} icon="play" />
      </div>

      <div className="split">
        <div className="panel">
          <TabBar tabs={[{ id: "steps", label: "Workflow", count: playbook.steps.length }, { id: "execution", label: "Execution", count: playbook.runs.length }, { id: "history", label: "History", count: playbook.runs.length }]} active={tab} onChange={setTab} />
          <div className="panel-body">
            {tab === "steps" ? (
              <div className="stack">
                <div className="row wrap">
                  {playbook.integrations.map((integration) => <Badge key={integration} tone="accent">{integration}</Badge>)}
                  <Badge tone={STEP_TONE[playbook.category === "ransomware" ? "action" : "notification"]}>{playbook.category}</Badge>
                </div>
                <div className="timeline" style={{ paddingLeft: 22 }}>
                  {playbook.steps.map((step, index) => (
                    <div key={step.id} className="timeline-item" style={{ paddingBottom: 18 }}>
                      <span className={`timeline-dot ${step.type === "approval" ? "high" : step.type === "action" ? "medium" : "low"}`} style={{ left: -22 }} />
                      <div className="row between">
                        <div className="row" style={{ gap: 7 }}>
                          <span className="mono tiny faint">{String(index + 1).padStart(2, "0")}</span>
                          <Icon name={STEP_ICON[step.type]} size={13} style={{ color: "var(--accent)" }} />
                          <span className="timeline-title">{step.name}</span>
                          <Badge tone={STEP_TONE[step.type]} size="tiny">{step.type}</Badge>
                          {step.requiresApproval ? <Badge tone="warn" size="tiny" icon="lock">APPROVAL</Badge> : null}
                        </div>
                        <span className="mono tiny faint">{step.estimatedSeconds}s</span>
                      </div>
                      <div className="timeline-detail">{step.description}</div>
                      <div className="row wrap" style={{ marginTop: 4, gap: 5 }}>
                        {step.integration ? <Badge size="tiny">{step.integration}</Badge> : null}
                        {step.command ? <span className="mono tiny faint">{step.command}</span> : null}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="info-box"><b>Automation note.</b> A playbook is not a substitute for judgment. Approvals exist because the next action can affect a user, a host, or a customer.</div>
              </div>
            ) : null}

            {tab === "execution" ? (
              <div className="stack">
                {selectedRun ? (
                  <>
                    <div className="row between">
                      <div>
                        <div className="strong small">{selectedRun.id} · {selectedRun.targetId}</div>
                        <div className="mono tiny faint">started {formatDateTime(selectedRun.startedAt)} · {selectedRun.triggeredBy}</div>
                      </div>
                      <Badge tone={selectedRun.status === "completed" ? "ok" : selectedRun.status === "failed" || selectedRun.status === "cancelled" ? "danger" : "warn"}>{selectedRun.status}</Badge>
                    </div>
                    <div className="row between"><span className="small faint">Progress</span><span className="mono tiny">{completedSteps}/{selectedRun.steps.length}</span></div>
                    <ProgressBar value={(completedSteps / Math.max(1, selectedRun.steps.length)) * 100} />
                    <div className="row wrap">
                      {selectedRun.status === "running" || selectedRun.status === "waiting-approval" ? <Btn size="sm" variant="danger" icon="stop" onClick={() => cancelPlaybookRun(selectedRun.id)}>Cancel run</Btn> : null}
                      {selectedRun.status === "failed" || selectedRun.status === "cancelled" ? <Btn size="sm" variant="primary" icon="refresh" onClick={() => retryPlaybookRun(selectedRun.id)}>Retry run</Btn> : null}
                      <Link href={`/incidents/${selectedRun.targetId}`} className="btn sm subtle">Open target</Link>
                    </div>
                    <div className="stack-sm mt-8">
                      {selectedRun.steps.map((stepRun) => {
                        const step = playbook.steps.find((s) => s.id === stepRun.stepId);
                        return (
                          <div key={stepRun.stepId} className="row between" style={{ padding: "8px 9px", border: "1px solid var(--line)", borderRadius: 7, background: stepRun.status === "waiting-approval" ? "var(--warn-soft)" : "transparent" }}>
                            <div className="row" style={{ gap: 7, minWidth: 0 }}>
                              <Icon name={stepRun.status === "completed" ? "check-circle" : stepRun.status === "failed" || stepRun.status === "skipped" ? "x-circle" : stepRun.status === "running" ? "refresh" : stepRun.status === "waiting-approval" ? "lock" : "clock"} size={13} style={{ color: stepRun.status === "completed" ? "var(--ok)" : stepRun.status === "failed" ? "var(--danger)" : stepRun.status === "skipped" ? "var(--faint)" : "var(--warn)" }} />
                              <div style={{ minWidth: 0 }}>
                                <div className="small">{step?.name ?? stepRun.stepId}</div>
                                <div className="mono tiny faint truncate" style={{ maxWidth: 460 }}>{stepRun.output}</div>
                              </div>
                            </div>
                            {stepRun.status === "waiting-approval" ? <Btn size="xs" variant="primary" icon="check" onClick={() => approvePlaybookStep(selectedRun.id, stepRun.stepId)}>Approve</Btn> : <Badge size="tiny">{stepRun.status}</Badge>}
                          </div>
                        );
                      })}
                    </div>
                    <div className="row between"><span className="tiny faint">Duration</span><span className="mono tiny">{selectedRun.durationSeconds ?? "running"}s</span></div>
                  </>
                ) : <EmptyState icon="play" title="No executions yet" sub="Run this playbook against an incident to see step-by-step output." action={<Btn size="sm" variant="primary" icon="play" onClick={() => setRunOpen(true)}>Run playbook</Btn>} />}
              </div>
            ) : null}

            {tab === "history" ? (
              <div className="table-wrap">
                <table className="data compact">
                  <thead><tr><th>Run</th><th>Target</th><th>Triggered by</th><th>Started</th><th>Status</th><th className="num">Duration</th></tr></thead>
                  <tbody>
                    {playbook.runs.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map((run) => (
                      <tr key={run.id} className="clickable" onClick={() => { setSelectedRunId(run.id); setTab("execution"); }}>
                        <td className="mono-cell">{run.id}</td>
                        <td className="mono-cell">{run.targetId}</td>
                        <td className="mono-cell">{run.triggeredBy}</td>
                        <td className="mono-cell">{formatDateTime(run.startedAt)}</td>
                        <td><Badge tone={run.status === "completed" ? "ok" : run.status === "failed" || run.status === "cancelled" ? "danger" : "warn"}>{run.status}</Badge></td>
                        <td className="num">{run.durationSeconds ?? "—"}s</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </div>

        <div className="stack">
          <Panel title="Playbook details" icon="info">
            <div className="small muted" style={{ lineHeight: 1.7 }}>{playbook.description}</div>
            <div className="divider" />
            <div className="section-title">Trigger</div>
            <div className="small">{playbook.trigger}</div>
            <div className="divider" />
            <div className="stack-sm">
              <div className="row between"><span className="small faint">Owner</span><span className="small">{playbook.owner}</span></div>
              <div className="row between"><span className="small faint">Version</span><span className="mono small">{playbook.version}</span></div>
              <div className="row between"><span className="small faint">Success</span><span className="mono small">{playbook.successRate}%</span></div>
              <div className="row between"><span className="small faint">Avg runtime</span><span className="mono small">{playbook.avgRuntimeSeconds}s</span></div>
              <div className="row between"><span className="small faint">Awaiting approval</span><span className="mono small">{playbook.runs.filter((r) => r.status === "waiting-approval").length}</span></div>
            </div>
          </Panel>

          <Panel title="Integrations" icon="layers">
            <div className="row wrap">{playbook.integrations.map((integration) => <Badge key={integration} tone="accent">{integration}</Badge>)}</div>
            <div className="divider" />
            <div className="small faint" style={{ lineHeight: 1.6 }}>Integration calls are simulated. Failures and timeouts are modeled so you can practice handling partial automation.</div>
          </Panel>

          <Panel title="Run this playbook" icon="play">
            <div className="field">
              <label>Target incident</label>
              <select className="select" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                {openIncidents.map((incident) => <option key={incident.id} value={incident.id}>{incident.id} · {incident.title.slice(0, 44)}</option>)}
              </select>
            </div>
            <Btn variant="primary" icon="play" className="block mt-8" onClick={() => setRunOpen(true)} disabled={!targetId}>Review and run</Btn>
            <div className="tiny faint mt-8">Approval steps pause until you approve them in the execution tab.</div>
          </Panel>
        </div>
      </div>

      <Modal
        open={runOpen}
        onClose={() => setRunOpen(false)}
        title={`Run ${playbook.name}`}
        footer={<><Btn variant="ghost" onClick={() => setRunOpen(false)}>Cancel</Btn><Btn variant="primary" icon="play" onClick={execute} disabled={!targetId}>Start execution</Btn></>}
      >
        <div className="stack-sm">
          <div className="field"><label>Target incident</label><select className="select" value={targetId} onChange={(e) => setTargetId(e.target.value)}>{openIncidents.map((incident) => <option key={incident.id} value={incident.id}>{incident.id} · {incident.title}</option>)}</select></div>
          <div className="small muted">This will execute {playbook.steps.length} steps with {playbook.steps.filter((s) => s.requiresApproval).length} approval gate(s). The run is logged and linked to the incident.</div>
          <div className="info-box warn"><b>Blast radius.</b> Steps marked as actions may isolate hosts, terminate processes, or revoke sessions. Review the workflow before starting.</div>
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => { deletePlaybook(playbook.id); setDeleteOpen(false); }}
        title={`Delete ${playbook.id}?`}
        confirmLabel="Delete playbook"
      >
        <div className="stack-sm">
          <p className="small muted">This removes the custom playbook and its execution history from the library.</p>
          <div className="info-box warn">Existing incident references remain, but the playbook can no longer be run.</div>
        </div>
      </ConfirmDialog>
    </>
  );
}
