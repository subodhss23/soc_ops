"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Badge,
  Btn,
  EmptyState,
  InfoBox,
  KV,
  LinkBtn,
  MitreChip,
  Panel,
  ProgressBar,
  SeverityChip,
  SimTime,
  SlaChip,
  StatusChip,
  TabBar,
  Tag,
} from "@/components/ui";
import { HashChip, HostChip, IncidentChip, UserChip } from "@/components/entities";
import { ProcessLineage } from "@/components/process-tree";
import { AttackGraph } from "@/components/attack-graph";
import { Icon, type IconName } from "@/components/icons";
import type { Disposition, IncidentStatus, StoryEventType } from "@/lib/types";
import {
  addIncidentNote,
  approvePlaybookStep,
  cancelPlaybookRun,
  assignIncident,
  closeIncident,
  getState,
  inspectEntity,
  isolateEndpoint,
  releaseEndpoint,
  resetUser,
  recordIncidentGraphReview,
  retryPlaybookRun,
  revokeSessions,
  runPlaybook,
  setIncidentStatus,
  toggleIncidentTask,
  useSoc,
} from "@/lib/store";
import { formatDateTime } from "@/lib/format";
import { getEndpointDeep } from "@/lib/deep";

const STORY_ICONS: Record<StoryEventType, IconName> = {
  email: "mail", process: "terminal", file: "file", network: "globe",
  identity: "fingerprint", detection: "shield", response: "zap", note: "log", cloud: "cloud",
};

const STATUS_FLOW: IncidentStatus[] = ["new", "investigating", "contained", "eradicated", "recovered"];

export default function IncidentDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const incidents = useSoc((s) => s.incidents);
  const endpoints = useSoc((s) => s.endpoints);
  const users = useSoc((s) => s.users);
  const alerts = useSoc((s) => s.alerts);
  const playbooks = useSoc((s) => s.playbooks);
  const actions = useSoc((s) => s.responseActions);
  const auditLog = useSoc((s) => s.auditLog);
  const profile = useSoc((s) => s.profile);
  const [tab, setTab] = useState("overview");
  const [noteDraft, setNoteDraft] = useState("");
  const [closeOpen, setCloseOpen] = useState(false);
  const [classification, setClassification] = useState<Disposition>("malicious");
  const [rootCause, setRootCause] = useState("Phishing email with a malicious attachment");
  const [lessons, setLessons] = useState("");

  const incident = useMemo(() => incidents.find((i) => i.id === id), [incidents, id]);
  const incidentAlerts = useMemo(() => (incident ? alerts.filter((a) => incident.alertIds.includes(a.id)) : []), [alerts, incident]);
  const incidentEndpoints = useMemo(() => (incident ? endpoints.filter((e) => incident.endpointIds.includes(e.id)) : []), [endpoints, incident]);
  const incidentUsers = useMemo(() => (incident ? users.filter((u) => incident.userIds.includes(u.id)) : []), [users, incident]);
  const responseActions = useMemo(() => (incident ? actions.filter((a) => incident.responseActionIds.includes(a.id)) : []), [actions, incident]);
  const runs = useMemo(() => {
    if (!incident) return [];
    return playbooks.flatMap((pb) => pb.runs.filter((run) => incident.playbookRunIds.includes(run.id)).map((run) => ({ pb, run }))).sort((a, b) => b.run.startedAt.localeCompare(a.run.startedAt));
  }, [playbooks, incident]);
  const activity = useMemo(() => (incident ? auditLog.filter((a) => a.target === incident.id || a.detail.includes(incident.id)).slice(0, 40) : []), [auditLog, incident]);
  const recommended = playbooks.find((pb) => pb.id === incident?.recommendedPlaybookId);
  const taskProgress = incident ? Math.round((incident.tasks.filter((t) => t.done).length / Math.max(1, incident.tasks.length)) * 100) : 0;
  const storySorted = useMemo(() => (incident ? [...incident.storyline].sort((a, b) => a.timestamp.localeCompare(b.timestamp)) : []), [incident]);

  useEffect(() => {
    if (id) inspectEntity("incident", id);
  }, [id]);

  useEffect(() => {
    if (id && tab === "graph") recordIncidentGraphReview(id);
  }, [tab, id]);

  if (!incident) {
    return <EmptyState icon="siren" title="Incident not found" sub="The case may have been removed by a simulation reset." action={<LinkBtn href="/incidents" icon="arrow-left">Back to incidents</LinkBtn>} />;
  }

  const closed = incident.status === "closed";
  const tabs = [
    { id: "overview", label: "Overview", guide: "tab-overview" },
    { id: "graph", label: "Attack graph", count: incident.endpointIds.length + incident.userIds.length + incident.alertIds.length, guide: "tab-attack-graph" },
    { id: "storyline", label: "Storyline", count: storySorted.length, guide: "tab-storyline" },
    { id: "assets", label: "Assets", count: incidentEndpoints.length + incidentUsers.length, guide: "tab-assets" },
    { id: "alerts", label: "Alerts", count: incidentAlerts.length, guide: "tab-alerts" },
    { id: "playbook", label: "Playbook", count: runs.length, guide: "tab-playbook" },
    { id: "notes", label: "Notes", count: incident.notes.length, guide: "tab-notes" },
    { id: "evidence", label: "Evidence", count: incident.evidence.length, guide: "tab-evidence" },
    { id: "response", label: "Response", count: responseActions.length, guide: "tab-response" },
    { id: "activity", label: "Activity", count: activity.length, guide: "tab-activity" },
  ];

  function updateStatus(next: IncidentStatus) {
    if (next === "closed") setCloseOpen(true);
    else setIncidentStatus(incident!.id, next);
  }

  function submitClose() {
    closeIncident(incident!.id, { classification, rootCause, lessons });
    setCloseOpen(false);
  }

  return (
    <>
      <div className="page-head" data-guide="incident-header">
        <div className="grow">
          <div className="page-eyebrow">
            <Link href="/incidents" style={{ color: "var(--faint)" }}>Incidents</Link>
            <Icon name="chevron-right" size={9} />
            <span>{incident.id}</span>
            <span>·</span>
            <span>{incident.severity.toUpperCase()} · {incident.status.toUpperCase()}</span>
          </div>
          <div className="row wrap" style={{ gap: 9 }}>
            <h1 className="page-title" style={{ fontSize: 25 }}>{incident.title}</h1>
            <SeverityChip severity={incident.severity} />
            <StatusChip status={incident.status} />
            <Badge tone={incident.containmentStatus === "complete" ? "ok" : incident.containmentStatus === "partial" ? "warn" : "danger"}>
              Containment {incident.containmentStatus}
            </Badge>
          </div>
          <p className="page-sub">
            {incident.id} · owner {incident.assignee} · created <SimTime iso={incident.createdAt} /> · {incidentAlerts.length} alerts · {incident.endpointIds.length} hosts · {incident.userIds.length} identities · SLA <SlaChip due={incident.slaDue} />
          </p>
        </div>
        <div className="head-actions">
          <select className="select" data-guide="incident-status" value={incident.status} onChange={(e) => updateStatus(e.target.value as IncidentStatus)} style={{ width: 140 }} disabled={closed}>
            {STATUS_FLOW.map((state) => <option key={state} value={state}>{state[0].toUpperCase() + state.slice(1)}</option>)}
            <option value="closed">Closed</option>
          </select>
          <Btn data-guide="incident-assign" icon="user" onClick={() => assignIncident(incident.id, profile?.name ?? "Analyst")} disabled={incident.assignee === profile?.name}>Assign to me</Btn>
          <Btn data-guide="incident-playbook" variant="primary" icon="workflow" onClick={() => runPlaybook(incident.recommendedPlaybookId, "incident", incident.id)} disabled={closed}>Run recommended playbook</Btn>
          <Btn data-guide="incident-close" variant="danger" icon="check-circle" onClick={() => setCloseOpen(true)} disabled={closed}>Close incident</Btn>
        </div>
      </div>

      {incident.severity === "critical" && !closed ? (
        <div className="info-box danger" style={{ marginBottom: 12 }}>
          <b>Critical case.</b> Confirm scope before containment, preserve evidence, and communicate the business impact. SLA target: {formatDateTime(incident.slaDue)}.
        </div>
      ) : null}

      <div className="panel" style={{ marginBottom: 14 }}>
        <TabBar tabs={tabs} active={tab} onChange={setTab} guide="incident-tabs" />
        <div className="panel-body">
          {tab === "overview" ? (
            <div className="split">
              <div className="stack">
                <Panel title="Attack narrative" icon="book">
                  <p style={{ fontSize: 12, color: "var(--text)", lineHeight: 1.75 }}>{incident.narrative}</p>
                  <div className="divider" />
                  <div className="section-title">Business impact</div>
                  <p style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.65 }}>{incident.impact}</p>
                </Panel>

                <Panel title="Response tasks" sub={`${incident.tasks.filter((t) => t.done).length}/${incident.tasks.length} complete`} icon="check-circle" guide="incident-tasks" actions={<span className="mono tiny">{taskProgress}%</span>}>
                  <ProgressBar value={taskProgress} />
                  <div className="stack-sm mt-12">
                    {incident.tasks.map((task) => (
                      <label key={task.id} className="row" style={{ gap: 8, alignItems: "flex-start", cursor: "pointer", padding: "7px 8px", borderRadius: 6, background: task.done ? "var(--accent-2-soft)" : "transparent" }}>
                        <input type="checkbox" className="checkbox" checked={task.done} onChange={() => toggleIncidentTask(incident.id, task.id)} style={{ marginTop: 2 }} />
                        <span className="grow">
                          <span className="small" style={{ textDecoration: task.done ? "line-through" : "none", color: task.done ? "var(--faint)" : "var(--text)" }}>{task.title}</span>
                          {task.owner ? <span className="mono tiny faint" style={{ display: "block" }}>{task.owner}</span> : null}
                        </span>
                      </label>
                    ))}
                  </div>
                </Panel>

                <Panel title="Attack chain" sub="MITRE ATT&CK mapping across the incident" icon="shield">
                  <div className="row wrap">{incident.mitre.map((technique) => <MitreChip key={technique} id={technique} showName />)}</div>
                  <div className="divider" />
                  <div className="row wrap">{incident.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>
                </Panel>
              </div>

              <div className="stack">
                <Panel title="Case summary" icon="target">
                  <div className="row" style={{ gap: 14, marginBottom: 12 }}>
                    <div><div className="mono tiny faint">SEVERITY</div><SeverityChip severity={incident.severity} /></div>
                    <div><div className="mono tiny faint">STATUS</div><StatusChip status={incident.status} /></div>
                    <div><div className="mono tiny faint">SLA</div><SlaChip due={incident.slaDue} /></div>
                  </div>
                  <KV
                    rows={[
                      { k: "Incident", v: <span className="mono">{incident.id}</span> },
                      { k: "Owner", v: incident.assignee },
                      { k: "Created", v: formatDateTime(incident.createdAt) },
                      { k: "Updated", v: formatDateTime(incident.updatedAt) },
                      { k: "Scope", v: `${incident.endpointIds.length} endpoints · ${incident.userIds.length} users` },
                      { k: "Alerts", v: `${incidentAlerts.length} linked` },
                      { k: "Playbooks", v: `${runs.length} executions` },
                      ...(incident.rootCause ? [{ k: "Root cause", v: incident.rootCause }] : []),
                      ...(incident.lessons ? [{ k: "Lessons", v: incident.lessons }] : []),
                    ]}
                  />
                  <div className="divider" />
                  <div className="row between"><span className="small faint">Alert closure</span><span className="mono small">{incidentAlerts.filter((a) => a.status === "closed").length}/{incidentAlerts.length}</span></div>
                  <ProgressBar value={(incidentAlerts.filter((a) => a.status === "closed").length / Math.max(1, incidentAlerts.length)) * 100} thin />
                </Panel>

                <Panel title="Recommended playbook" icon="workflow">
                  {recommended ? (
                    <>
                      <div className="strong small">{recommended.name}</div>
                      <div className="tiny faint" style={{ marginTop: 3 }}>{recommended.trigger} · {recommended.steps.length} steps · {recommended.avgRuntimeSeconds}s avg</div>
                      <div className="row wrap mt-8">
                        <Badge tone="accent">{recommended.category}</Badge>
                        <Badge>{recommended.integrations.length} integrations</Badge>
                        <Badge tone="ok">{recommended.successRate}% success</Badge>
                      </div>
                      <div className="row mt-12">
                        <Btn size="sm" variant="primary" icon="play" onClick={() => runPlaybook(recommended.id, "incident", incident.id)} disabled={closed}>Run playbook</Btn>
                        <LinkBtn href={`/playbooks/${recommended.id}`} size="sm" variant="subtle" icon="arrow-right">Inspect</LinkBtn>
                      </div>
                    </>
                  ) : <div className="small faint">No playbook recommendation.</div>}
                </Panel>

                <Panel title="Containment" icon="shield" guide="incident-containment">
                  {incidentEndpoints.length === 0 ? <div className="small faint">No endpoint assets in scope.</div> : incidentEndpoints.map((endpoint) => (
                    <div key={endpoint.id} className="row between" style={{ padding: "7px 0", borderBottom: "1px solid rgba(126,180,200,.06)" }}>
                      <div className="row" style={{ gap: 7, minWidth: 0 }}>
                        <span className={`status-dot ${endpoint.status}`} />
                        <span className="mono tiny truncate">{endpoint.hostname}</span>
                      </div>
                      {endpoint.status === "isolated" ? <Btn size="xs" variant="subtle" onClick={() => releaseEndpoint(endpoint.id)}>Release</Btn> : <Btn size="xs" variant="danger" onClick={() => isolateEndpoint(endpoint.id, { incidentId: incident.id })}>Isolate</Btn>}
                    </div>
                  ))}
                  <div className="tiny faint mt-8">Containment state updates as actions complete. Isolating a host without evidence costs quality points.</div>
                </Panel>
              </div>
            </div>
          ) : null}

          {tab === "graph" ? (
            <Panel
              title="Attack graph"
              guide="attack-graph"
              sub="Entity relationships reconstructed from linked detections, process lineage, and network callbacks"
              icon="git-branch"
              flush
              actions={<span className="mono tiny faint">{incident.id} · live case model</span>}
            >
              <AttackGraph incident={incident} endpoints={endpoints} users={users} alerts={alerts} />
            </Panel>
          ) : null}

          {tab === "storyline" ? (
            <Panel title="Attack storyline" sub="Chronological reconstruction across email, endpoint, identity, and network" icon="activity" flush>
              <div style={{ padding: "18px 20px" }}>
                <div className="timeline">
                  {storySorted.map((event) => (
                    <div className="timeline-item" key={event.id}>
                      <span className={`timeline-dot ${event.severity}`} />
                      <div className="row" style={{ gap: 7 }}>
                        <Icon name={STORY_ICONS[event.type]} size={12} style={{ color: event.severity === "critical" ? "var(--danger)" : "var(--accent)" }} />
                        <span className="timeline-time">{formatDateTime(event.timestamp)} · {event.type.toUpperCase()}{event.technique ? ` · ${event.technique}` : ""}</span>
                      </div>
                      <div className="timeline-title">{event.title}</div>
                      <div className="timeline-detail">{event.detail}</div>
                      <div className="row wrap" style={{ marginTop: 5, gap: 5 }}>
                        {event.endpointId ? <HostChip endpoint={endpoints.find((e) => e.id === event.endpointId) ?? incidentEndpoints[0]} /> : null}
                        {event.processId ? <Link href={`/processes/${event.processId}`} className="chip mono" style={{ height: 20 }}><Icon name="terminal" size={9} />{event.processId}</Link> : null}
                        {event.userId ? <span className="chip"><Icon name="user" size={9} />{event.userId}</span> : null}
                        {event.technique ? <MitreChip id={event.technique} /> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          ) : null}

          {tab === "assets" ? (
            <div className="split">
              <Panel title="Affected endpoints" sub={`${incidentEndpoints.length} in scope`} icon="monitor" flush>
                <div style={{ padding: 10 }}>
                  {incidentEndpoints.map((endpoint) => (
                    <div key={endpoint.id} className="panel" style={{ marginBottom: 8, padding: 10 }}>
                      <div className="row between">
                        <div className="row" style={{ gap: 8, minWidth: 0 }}>
                          <span className="host-icon"><Icon name={endpoint.platform === "cloud" ? "cloud" : "monitor"} size={12} /></span>
                          <div>
                            <Link href={`/endpoints/${endpoint.id}`} className="strong small" style={{ color: "var(--text-strong)" }}>{endpoint.hostname}</Link>
                            <div className="mono tiny faint">{endpoint.id} · {endpoint.ip} · risk {endpoint.riskScore}</div>
                          </div>
                        </div>
                        <StatusChip status={endpoint.status} />
                      </div>
                      <div className="row between mt-8">
                        <span className="tiny faint">{endpoint.userName} · {endpoint.criticality} criticality · {endpoint.openAlerts} open alerts</span>
                        <div className="row" style={{ gap: 5 }}>
                          <LinkBtn href={`/endpoints/${endpoint.id}`} size="xs" variant="subtle" icon="external">Open</LinkBtn>
                          {endpoint.status === "isolated" ? <Btn size="xs" variant="subtle" onClick={() => releaseEndpoint(endpoint.id)}>Release</Btn> : <Btn size="xs" variant="danger" onClick={() => isolateEndpoint(endpoint.id, { incidentId: incident.id })}>Isolate</Btn>}
                        </div>
                      </div>
                    </div>
                  ))}
                  {incidentEndpoints.length === 0 ? <div className="small faint" style={{ padding: 10 }}>No endpoint assets.</div> : null}
                </div>
              </Panel>

              <Panel title="Affected identities" sub={`${incidentUsers.length} users`} icon="fingerprint" flush>
                <div style={{ padding: 10 }}>
                  {incidentUsers.map((user) => (
                    <div key={user.id} className="panel" style={{ marginBottom: 8, padding: 10 }}>
                      <div className="row between">
                        <div className="row" style={{ gap: 8 }}>
                          <span className="mini-avatar">{user.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
                          <div>
                            <div className="strong small">{user.name}</div>
                            <div className="mono tiny faint">{user.email} · risk {user.riskScore}</div>
                          </div>
                        </div>
                        <Badge tone={user.mfaEnabled ? "ok" : "warn"} icon="lock">{user.mfaEnabled ? "MFA" : "No MFA"}</Badge>
                      </div>
                      <div className="row wrap mt-8">
                        <Btn size="xs" variant="subtle" icon="refresh" onClick={() => resetUser(user.id)}>Reset password</Btn>
                        <Btn size="xs" variant="subtle" icon="lock" onClick={() => revokeSessions(user.id)}>Revoke sessions</Btn>
                      </div>
                    </div>
                  ))}
                  {incidentUsers.length === 0 ? <div className="small faint" style={{ padding: 10 }}>No identity assets.</div> : null}
                </div>
              </Panel>
            </div>
          ) : null}

          {tab === "alerts" ? (
            <Panel title="Linked alerts" sub={`${incidentAlerts.length} detections`} icon="alert" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Severity</th><th>Alert</th><th>Technique</th><th>Status</th><th>Disposition</th><th>Time</th></tr></thead>
                  <tbody>
                    {incidentAlerts.slice().sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map((alert) => (
                      <tr key={alert.id} className="clickable">
                        <td><SeverityChip severity={alert.severity} /></td>
                        <td><Link href={`/alerts?open=${alert.id}`} className="table-title" style={{ color: "var(--text-strong)" }}>{alert.title}</Link><div className="table-sub">{alert.id} · {alert.ruleName}</div></td>
                        <td>{alert.mitre[0] ? <MitreChip id={alert.mitre[0]} /> : <span className="faint">—</span>}</td>
                        <td><StatusChip status={alert.status} /></td>
                        <td><Badge tone={alert.disposition === "malicious" ? "danger" : alert.disposition === "benign" ? "ok" : ""}>{alert.disposition ?? "pending"}</Badge></td>
                        <td className="mono-cell"><SimTime iso={alert.timestamp} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          ) : null}

          {tab === "playbook" ? (
            <div className="stack">
              <Panel title="Playbook executions" sub={`${runs.length} runs linked to this incident`} icon="workflow" flush>
                <div style={{ padding: 12 }}>
                  {runs.length === 0 ? <div className="empty"><div className="empty-icon"><Icon name="workflow" size={20} /></div><div className="empty-title">No playbook has run</div><div className="empty-sub">Run the recommended playbook to automate enrichment, approvals, and containment steps.</div>{recommended ? <Btn size="sm" variant="primary" icon="play" onClick={() => runPlaybook(recommended.id, "incident", incident.id)}>Run {recommended.name}</Btn> : null}</div> : runs.map(({ pb, run }) => (
                    <div key={run.id} className="panel" style={{ marginBottom: 10, padding: 12 }}>
                      <div className="row between">
                        <div>
                          <div className="strong small">{pb.name}</div>
                          <div className="mono tiny faint">{run.id} · started {formatDateTime(run.startedAt)} · {run.triggeredBy}</div>
                        </div>
                        <Badge tone={run.status === "completed" ? "ok" : run.status === "failed" || run.status === "cancelled" ? "danger" : "warn"}>{run.status}</Badge>
                      </div>
                      <div className="stack-sm mt-8">
                        {run.steps.map((stepRun) => {
                          const step = pb.steps.find((s) => s.id === stepRun.stepId);
                          return (
                            <div key={stepRun.stepId} className="row between" style={{ padding: "6px 8px", border: "1px solid var(--line)", borderRadius: 6 }}>
                              <div className="row" style={{ gap: 7, minWidth: 0 }}>
                                <Icon name={stepRun.status === "completed" ? "check-circle" : stepRun.status === "failed" ? "x-circle" : stepRun.status === "running" ? "refresh" : stepRun.status === "waiting-approval" ? "timer" : "clock"} size={12} style={{ color: stepRun.status === "completed" ? "var(--ok)" : stepRun.status === "failed" ? "var(--danger)" : "var(--warn)" }} />
                                <div style={{ minWidth: 0 }}>
                                  <div className="small">{step?.name ?? stepRun.stepId}</div>
                                  <div className="mono tiny faint truncate" style={{ maxWidth: 440 }}>{stepRun.output}</div>
                                </div>
                              </div>
                              {stepRun.status === "waiting-approval" ? <Btn size="xs" variant="primary" icon="check" onClick={() => approvePlaybookStep(run.id, stepRun.stepId)}>Approve</Btn> : <span className="mono tiny faint">{stepRun.status}</span>}
                            </div>
                          );
                        })}
                      </div>
                      <div className="row between mt-8">
                        <div className="row">
                          <Link href={`/playbooks/${pb.id}`} className="btn xs subtle">Open playbook <Icon name="arrow-right" size={10} /></Link>
                          {run.status === "running" || run.status === "waiting-approval" ? <Btn size="xs" variant="danger" icon="stop" onClick={() => cancelPlaybookRun(run.id)}>Cancel</Btn> : null}
                          {run.status === "failed" || run.status === "cancelled" ? <Btn size="xs" variant="primary" icon="refresh" onClick={() => retryPlaybookRun(run.id)}>Retry</Btn> : null}
                        </div>
                        <span className="mono tiny faint">{run.durationSeconds ?? "—"}s</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          ) : null}

          {tab === "notes" ? (
            <div className="split">
              <Panel title="Investigation notes" sub="Timestamped, audited, and visible in the handover" icon="log">
                <div className="field">
                  <label>Add note</label>
                  <textarea className="textarea" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Facts, decisions, open questions, and next actions. Write for the next analyst." />
                  <div className="row between">
                    <span className="field-hint">Notes support the after-action report.</span>
                    <Btn size="sm" variant="primary" icon="plus" disabled={!noteDraft.trim()} onClick={() => { addIncidentNote(incident.id, noteDraft); setNoteDraft(""); }}>Add note</Btn>
                  </div>
                </div>
                <div className="divider" />
                <div className="stack-sm">
                  {incident.notes.map((entry) => (
                    <div key={entry.id} style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 10 }}>
                      <div className="row between" style={{ marginBottom: 4 }}>
                        <span className="strong small">{entry.author}</span>
                        <span className="row" style={{ gap: 6 }}>{entry.handover ? <Badge tone="violet">Handover</Badge> : null}<span className="mono tiny faint">{formatDateTime(entry.timestamp)}</span></span>
                      </div>
                      <p className="small muted" style={{ lineHeight: 1.65 }}>{entry.body}</p>
                    </div>
                  ))}
                  {incident.notes.length === 0 ? <div className="small faint">No notes yet.</div> : null}
                </div>
              </Panel>
              <Panel title="Closure requirements" icon="check-circle">
                <ul className="bullet-list">
                  <li>Classification matches the evidence, not the alert title.</li>
                  <li>Root cause identifies the first successful adversary action.</li>
                  <li>Containment verified on every affected host.</li>
                  <li>Credentials rotated for exposed identities.</li>
                  <li>Evidence preserved for the after-action review.</li>
                  <li>Lessons recorded for detection tuning.</li>
                </ul>
                <div className="divider" />
                <Btn variant="danger" size="sm" icon="check-circle" onClick={() => setCloseOpen(true)} disabled={closed}>Close with root cause</Btn>
              </Panel>
            </div>
          ) : null}

          {tab === "evidence" ? (
            <Panel title="Evidence locker" sub="Preserved artifacts and forensic packages" icon="file" flush>
              <div style={{ padding: 12 }}>
                {incident.evidence.length === 0 ? <div className="small faint">No evidence has been collected yet. Use Collect forensics on an affected endpoint.</div> : incident.evidence.map((evidence) => (
                  <div key={evidence.id} className="row between" style={{ padding: "9px 10px", border: "1px solid var(--line)", borderRadius: 7, marginBottom: 7 }}>
                    <div className="row" style={{ gap: 8, minWidth: 0 }}>
                      <Icon name={evidence.kind === "forensic" ? "box" : evidence.kind === "email" ? "mail" : evidence.kind === "network" ? "globe" : "file"} size={14} style={{ color: "var(--accent)" }} />
                      <div style={{ minWidth: 0 }}>
                        <div className="small strong">{evidence.name}</div>
                        <div className="tiny faint truncate">{evidence.detail}</div>
                      </div>
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      {evidence.hash ? <HashChip hash={evidence.hash} /> : null}
                      <Badge>{evidence.kind}</Badge>
                      <span className="mono tiny faint">{formatDateTime(evidence.collectedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          ) : null}

          {tab === "response" ? (
            <Panel title="Containment & response" sub="All actions tied to this case" icon="zap" flush>
              <div className="table-wrap flush">
                <table className="data">
                  <thead><tr><th>Action</th><th>Target</th><th>Status</th><th>Requested</th><th>Details</th></tr></thead>
                  <tbody>
                    {responseActions.map((action) => (
                      <tr key={action.id}>
                        <td className="table-title">{action.type}</td>
                        <td className="mono-cell">{action.targetLabel}</td>
                        <td><Badge tone={action.status === "completed" ? "ok" : action.status === "failed" ? "danger" : "warn"}>{action.status}</Badge></td>
                        <td className="mono-cell">{formatDateTime(action.requestedAt)}<div className="tiny faint">{action.requestedBy}</div></td>
                        <td className="small faint" style={{ maxWidth: 300 }}>{action.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {responseActions.length === 0 ? <div className="empty"><div className="empty-icon"><Icon name="zap" size={20} /></div><div className="empty-title">No response actions yet</div><div className="empty-sub">Use the Assets tab to isolate a host or reset an identity. Every action is audited.</div></div> : null}
              </div>
            </Panel>
          ) : null}

          {tab === "activity" ? (
            <Panel title="Activity log" sub="Every state change on this case" icon="log" flush>
              <div style={{ padding: 12 }}>
                {activity.length === 0 ? <div className="small faint">No activity recorded yet.</div> : activity.map((entry) => (
                  <div key={entry.id} className="row-top" style={{ gap: 8, padding: "7px 4px", borderBottom: "1px solid rgba(126,180,200,.06)" }}>
                    <span className={`status-dot ${entry.category === "response" ? "isolated" : "online"}`} style={{ marginTop: 5 }} />
                    <div className="grow">
                      <div className="row between"><span className="small">{entry.action}</span><span className="mono tiny faint">{formatDateTime(entry.timestamp)}</span></div>
                      <div className="tiny faint">{entry.actor} · {entry.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          ) : null}
        </div>
      </div>

      {/* Close incident modal */}
      <div className={`modal-wrap ${closeOpen ? "" : "hidden"}`} aria-hidden={!closeOpen}>
        {closeOpen ? (
          <>
            <div className="overlay" onClick={() => setCloseOpen(false)} />
            <div className="modal" role="dialog" aria-modal="true">
              <div className="modal-head"><div><div className="drawer-title" style={{ fontSize: 17 }}>Close {incident.id}</div><div className="faint small">The after-action summary is generated from these fields.</div></div><button className="icon-btn" onClick={() => setCloseOpen(false)}><Icon name="close" size={16} /></button></div>
              <div className="modal-body stack-sm">
                <div className="field"><label>Classification</label>
                  <select className="select" value={classification} onChange={(e) => setClassification(e.target.value as Disposition)}>
                    <option value="malicious">Malicious — confirmed intrusion</option>
                    <option value="suspicious">Suspicious — unconfirmed</option>
                    <option value="benign">Benign — authorized activity</option>
                    <option value="policy-violation">Policy violation</option>
                  </select>
                </div>
                <div className="field"><label>Root cause</label>
                  <select className="select" value={rootCause} onChange={(e) => setRootCause(e.target.value)}>
                    <option>Phishing email with a malicious attachment</option>
                    <option>Credential theft and reuse</option>
                    <option>Exposed internet-facing service</option>
                    <option>Unpatched software vulnerability</option>
                    <option>MFA fatigue / social engineering</option>
                    <option>Misconfigured cloud permissions</option>
                    <option>Removable media or unknown vector</option>
                  </select>
                </div>
                <div className="field"><label>Lessons learned</label><textarea className="textarea" value={lessons} onChange={(e) => setLessons(e.target.value)} placeholder="What detection, control, or process should change?" /></div>
                <InfoBox tone="warn">Closing without verifying containment and credential rotation is a quality failure. The debrief will reveal what was missed.</InfoBox>
              </div>
              <div className="modal-foot">
                <Btn variant="ghost" onClick={() => setCloseOpen(false)}>Cancel</Btn>
                <Btn variant="danger" icon="check-circle" onClick={submitClose} disabled={!lessons.trim()}>Close incident</Btn>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  );
}
