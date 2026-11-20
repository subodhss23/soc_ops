"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Badge,
  Btn,
  ConfirmDialog,
  Drawer,
  Field,
  InfoBox,
  KV,
  MitreChip,
  SeverityChip,
  SimTime,
  SlaChip,
  SourceChip,
  StatusChip,
  TabBar,
  Tag,
} from "./ui";
import { HashChip, HostChip, IncidentChip, IpChip, ProcessChip, UserChip } from "./entities";
import { Icon } from "./icons";
import { ProcessLineage } from "./process-tree";
import { formatDateTime } from "@/lib/format";
import { getEndpointDeep } from "@/lib/deep";
import type { Disposition } from "@/lib/types";
import {
  addAlertNote,
  addIntelIoc,
  assignAlert,
  blockIndicator,
  closeAlert,
  escalateAlert,
  inspectEntity,
  quarantineFile,
  runPlaybook,
  toggleAlertFlag,
  triageAlert,
  useSoc,
} from "@/lib/store";

export function AlertDrawer({
  alertId,
  onClose,
  onSelectAlert,
}: {
  alertId: string | null;
  onClose: () => void;
  onSelectAlert?: (id: string) => void;
}) {
  const router = useRouter();
  const alerts = useSoc((s) => s.alerts);
  const endpoints = useSoc((s) => s.endpoints);
  const users = useSoc((s) => s.users);
  const incidents = useSoc((s) => s.incidents);
  const events = useSoc((s) => s.events);
  const profile = useSoc((s) => s.profile);
  const [tab, setTab] = useState("overview");
  const [closeOpen, setCloseOpen] = useState(false);
  const [disposition, setDisposition] = useState<Disposition>("malicious");
  const [note, setNote] = useState("");
  const [noteDraft, setNoteDraft] = useState("");

  const alert = useMemo(() => alerts.find((a) => a.id === alertId), [alerts, alertId]);
  const endpoint = useMemo(() => (alert?.endpointId ? endpoints.find((e) => e.id === alert.endpointId) : undefined), [alert, endpoints]);
  const user = useMemo(() => (alert?.userId ? users.find((u) => u.id === alert.userId) : undefined), [alert, users]);
  const incident = useMemo(() => (alert?.incidentId ? incidents.find((i) => i.id === alert.incidentId) : undefined), [alert, incidents]);
  const process = useMemo(() => (endpoint && alert?.processId ? getEndpointDeep(endpoint).processes.find((p) => p.id === alert.processId) : undefined), [endpoint, alert]);
  const lineage = useMemo(() => {
    if (!endpoint || !process) return [];
    const deep = getEndpointDeep(endpoint);
    const chain = [];
    let current = process;
    const seen = new Set<string>();
    while (current && !seen.has(current.id)) {
      chain.unshift(current);
      seen.add(current.id);
      current = current.parentId ? deep.processes.find((p) => p.id === current!.parentId)! : undefined as never;
    }
    return chain;
  }, [endpoint, process]);

  useEffect(() => {
    if (alertId) {
      inspectEntity("alert", alertId);
      setTab("overview");
      setCloseOpen(false);
      setNoteDraft("");
      setDisposition("malicious");
    }
  }, [alertId]);

  const related = useMemo(() => {
    if (!alert) return [];
    return alerts
      .filter((a) => a.id !== alert.id)
      .filter((a) => alert.relatedAlertIds.includes(a.id) || (alert.endpointId && a.endpointId === alert.endpointId) || (alert.userId && a.userId === alert.userId))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8);
  }, [alerts, alert]);

  const telemetry = useMemo(() => {
    if (!alert) return [];
    return events
      .filter((event) => event.alertId === alert.id || (alert.endpointId && event.endpointId === alert.endpointId && Math.abs(new Date(event.timestamp).getTime() - new Date(alert.timestamp).getTime()) < 1000 * 60 * 20))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 16);
  }, [events, alert]);

  if (!alert) return null;

  const closed = alert.status === "closed";
  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "telemetry", label: "Telemetry", count: telemetry.length },
    { id: "process", label: "Process" },
    { id: "related", label: "Related", count: related.length },
    { id: "notes", label: "Notes", count: alert.notes.length },
  ];

  function submitClose() {
    if (!alert) return;
    const result = closeAlert(alert.id, disposition);
    if (note.trim()) addAlertNote(alert.id, note.trim());
    setNote("");
    setCloseOpen(false);
    setTab("overview");
    if (result.correct) {
      // Feedback is rendered from the alert record.
    }
  }

  return (
    <>
      <Drawer
        open={Boolean(alertId)}
        onClose={onClose}
        wide
        title={alert.title}
        subtitle={
          <>
            <SeverityChip severity={alert.severity} small />
            <StatusChip status={alert.status} />
            <SourceChip source={alert.source} />
            <SlaChip due={alert.slaDue} />
            {alert.flagged ? <Badge tone="warn" icon="flag">Flagged</Badge> : null}
            <span className="mono">{alert.id}</span>
            <span>·</span>
            <span>detected <SimTime iso={alert.timestamp} /></span>
          </>
        }
        footer={
          <>
            {!closed ? (
              <>
                <Btn variant="primary" icon="check" onClick={() => { triageAlert(alert.id); }} disabled={alert.status !== "new"}>
                  Triage
                </Btn>
                <Btn icon="siren" onClick={() => escalateAlert(alert.id)}>Escalate</Btn>
                <Btn icon="user" onClick={() => assignAlert(alert.id)} disabled={alert.assignee === profile?.name}>
                  {alert.assignee === profile?.name ? "Assigned to you" : "Assign to me"}
                </Btn>
                <Btn icon="flag" onClick={() => toggleAlertFlag(alert.id)}>{alert.flagged ? "Unflag" : "Flag"}</Btn>
                <Btn variant="danger" icon="x-circle" onClick={() => setCloseOpen(true)}>Close alert</Btn>
              </>
            ) : (
              <Btn icon="refresh" onClick={() => setCloseOpen(false)} disabled>Closed</Btn>
            )}
            <span style={{ flex: 1 }} />
            {incident ? <Btn variant="subtle" icon="siren" onClick={() => router.push(`/incidents/${incident.id}`)}>{incident.id}</Btn> : null}
            {process ? <Btn variant="subtle" icon="terminal" onClick={() => router.push(`/processes/${process.id}`)}>Open process</Btn> : null}
          </>
        }
      >
        {alert.feedback ? (
          <div style={{ marginBottom: 14 }}>
            <InfoBox tone={alert.feedback === "correct" ? "ok" : alert.feedback === "partial" ? "warn" : "danger"} icon={alert.feedback === "correct" ? "check-circle" : alert.feedback === "partial" ? "info" : "x-circle"}>
              <b>{alert.feedback === "correct" ? "Disposition confirmed." : alert.feedback === "partial" ? "Partially correct." : "Quality review."}</b>{" "}
              {alert.feedbackText}
            </InfoBox>
          </div>
        ) : null}

        <TabBar tabs={tabs} active={tab} onChange={setTab} />

        <div style={{ paddingTop: 14 }}>
          {tab === "overview" ? (
            <div className="stack">
              <p style={{ fontSize: 12, color: "var(--text)", lineHeight: 1.65 }}>{alert.description}</p>

              <div className="row wrap">
                {alert.endpointHostname && alert.endpointId ? <HostChip endpoint={endpoint!} /> : null}
                {user ? <UserChip user={user} /> : null}
                {process ? <ProcessChip processId={process.id} name={process.name} endpointId={endpoint?.id} /> : null}
                {incident ? <IncidentChip id={incident.id} title={incident.title} /> : null}
                {alert.remoteIp ? <IpChip ip={alert.remoteIp} /> : null}
                {alert.domain ? <span className="chip mono"><Icon name="link" size={9} />{alert.domain}</span> : null}
                {alert.fileHash ? <HashChip hash={alert.fileHash} /> : null}
              </div>

              <InfoBox tone={alert.severity === "critical" ? "danger" : "warn"} icon="zap">
                <b>Recommended action.</b> {alert.recommendation}
              </InfoBox>

              <div>
                <div className="section-title">Why this fired</div>
                <div className="detection-logic">{alert.detectionLogic}</div>
              </div>

              <div className="section-title">Detection context</div>
              <KV
                rows={[
                  { k: "Rule", v: <span className="mono">{alert.ruleId} · {alert.ruleName}</span> },
                  { k: "Confidence", v: `${alert.confidence}%` },
                  { k: "Assignee", v: alert.assignee ?? "Unassigned" },
                  { k: "First event", v: formatDateTime(alert.timestamp) },
                  { k: "SLA due", v: formatDateTime(alert.slaDue) },
                  ...(alert.commandLine ? [{ k: "Command line", v: <span className="cmdline">{alert.commandLine}</span> }] : []),
                  ...(alert.fileHash ? [{ k: "SHA-256", v: <HashChip hash={alert.fileHash} /> }] : []),
                  { k: "Log events", v: `${alert.logCount.toLocaleString()} correlated` },
                ]}
              />

              {alert.mitre.length > 0 ? (
                <div>
                  <div className="section-title">MITRE ATT&CK</div>
                  <div className="row wrap">{alert.mitre.map((id) => <MitreChip key={id} id={id} showName />)}</div>
                </div>
              ) : null}

              {alert.tags.length > 0 ? (
                <div className="row wrap">{alert.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>
              ) : null}

              {alert.evidence.length > 0 ? (
                <div>
                  <div className="section-title">Evidence</div>
                  <div className="stack-sm">
                    {alert.evidence.map((evidence) => (
                      <div key={evidence.id} className="row between" style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 7, fontSize: 10 }}>
                        <div className="row" style={{ gap: 8, minWidth: 0 }}>
                          <Icon name="file" size={13} style={{ color: "var(--accent)" }} />
                          <div style={{ minWidth: 0 }}>
                            <div className="truncate" style={{ color: "var(--text)", fontWeight: 550 }}>{evidence.name}</div>
                            <div className="truncate faint">{evidence.detail}</div>
                          </div>
                        </div>
                        <div className="row" style={{ gap: 5 }}>
                          {evidence.hash ? <HashChip hash={evidence.hash} /> : <Badge>{evidence.kind}</Badge>}
                          {evidence.hash && alert.endpointId ? <Btn size="xs" variant="subtle" icon="box" onClick={() => quarantineFile(evidence.hash!, alert.endpointId, evidence.name)}>Quarantine</Btn> : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {!closed ? (
                <div className="row wrap">
                  <Btn size="sm" variant="subtle" icon="shield" onClick={() => blockIndicator("hash", alert.fileHash ?? "", alert.id)} disabled={!alert.fileHash}>
                    Block file hash
                  </Btn>
                  <Btn size="sm" variant="subtle" icon="globe" onClick={() => blockIndicator("ip", alert.remoteIp ?? "", alert.id)} disabled={!alert.remoteIp}>
                    Block remote IP
                  </Btn>
                  <Btn size="sm" variant="subtle" icon="link" onClick={() => blockIndicator("domain", alert.domain ?? "", alert.id)} disabled={!alert.domain}>
                    Block domain
                  </Btn>
                  <Btn
                    size="sm"
                    variant="subtle"
                    icon="fingerprint"
                    onClick={() => addIntelIoc({ type: alert.fileHash ? "hash" : alert.domain ? "domain" : "ip", value: alert.fileHash ?? alert.domain ?? alert.remoteIp ?? "", verdict: "malicious", description: `Analyst submission from ${alert.id}` })}
                    disabled={!alert.fileHash && !alert.domain && !alert.remoteIp}
                  >
                    Add IOC
                  </Btn>
                  {incident ? (
                    <Btn size="sm" variant="subtle" icon="workflow" onClick={() => runPlaybook(incident.recommendedPlaybookId, "incident", incident.id)}>
                      Run recommended playbook
                    </Btn>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "telemetry" ? (
            <div className="stack">
              <div className="row between">
                <span className="faint small">Events within 20 minutes of the detection, or directly linked to this alert.</span>
                <Badge tone="accent">{telemetry.length} shown</Badge>
              </div>
              {telemetry.length === 0 ? (
                <EmptyTelemetry />
              ) : (
                <div className="table-wrap">
                  <table className="data compact">
                    <thead>
                      <tr><th>Time</th><th>Source</th><th>Event</th><th>Process / user</th></tr>
                    </thead>
                    <tbody>
                      {telemetry.map((event) => (
                        <tr key={event.id}>
                          <td className="mono-cell nowrap">{formatDateTime(event.timestamp)}</td>
                          <td><SourceChip source={event.source} /></td>
                          <td>
                            <div className="table-title" style={{ fontSize: 10.5 }}>{event.action}</div>
                            <div className="table-sub" style={{ maxWidth: 360, whiteSpace: "normal" }}>{event.message}</div>
                          </td>
                          <td className="mono-cell">
                            {event.processName ?? "—"}<br />
                            <span className="faint">{event.userName ?? "—"}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}

          {tab === "process" ? (
            process && endpoint ? (
              <div className="stack">
                <div className="row wrap">
                  <ProcessChip processId={process.id} name={process.name} endpointId={endpoint.id} />
                  <Badge tone={process.malicious ? "danger" : "ok"}>{process.malicious ? "Malicious" : process.verdict}</Badge>
                  <Badge>Confidence {process.confidence}%</Badge>
                </div>
                <div>
                  <div className="section-title">Command line</div>
                  <div className="cmdline">{process.commandLine}</div>
                  {process.decodedCommand ? (
                    <div style={{ marginTop: 6 }}>
                      <div className="mono tiny faint" style={{ marginBottom: 4 }}>DECODED</div>
                      <div className="cmdline" style={{ color: "#ffd7a1" }}>{process.decodedCommand}</div>
                    </div>
                  ) : null}
                </div>
                <div>
                  <div className="section-title">Parent chain</div>
                  <ProcessLineage lineage={lineage} endpointId={endpoint.id} />
                </div>
                <div className="section-title">Explanation</div>
                <p style={{ fontSize: 11, color: "var(--muted)", lineHeight: 1.65 }}>{process.explanation}</p>
                {process.network.length > 0 ? (
                  <div>
                    <div className="section-title">Network</div>
                    <div className="stack-sm">
                      {process.network.slice(0, 4).map((connection) => (
                        <div key={connection.id} className="row between" style={{ fontSize: 10 }}>
                          <span className="mono">{connection.domain ?? connection.dstIp}:{connection.dstPort}</span>
                          <span className={connection.verdict === "malicious" ? "text-danger" : "faint"}>{connection.verdict}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                <Btn size="sm" variant="subtle" icon="external" onClick={() => router.push(`/processes/${process.id}`)}>Open full process workspace</Btn>
              </div>
            ) : (
              <div className="empty">
                <div className="empty-icon"><Icon name="terminal" size={20} /></div>
                <div className="empty-title">No process context</div>
                <div className="empty-sub">This detection is identity, email, cloud, or network-only. Use the entity chips to inspect the source.</div>
              </div>
            )
          ) : null}

          {tab === "related" ? (
            <div className="stack">
              {incident ? (
                <div className="panel" style={{ padding: 12 }}>
                  <div className="row between">
                    <div>
                      <div className="eyebrow mono tiny faint">LINKED INCIDENT</div>
                      <div className="strong" style={{ fontSize: 12 }}>{incident.id} · {incident.title}</div>
                      <div className="faint small">{incident.status} · {incident.severity} · {incident.alertIds.length} alerts</div>
                    </div>
                    <Btn size="sm" icon="arrow-right" onClick={() => router.push(`/incidents/${incident.id}`)}>Open</Btn>
                  </div>
                </div>
              ) : null}
              <div className="section-title">Related alerts</div>
              {related.length === 0 ? <div className="faint small">No related alerts on this entity.</div> : (
                <div className="stack-sm">
                  {related.map((item) => (
                    <button key={item.id} className="row between" style={{ textAlign: "left", padding: "9px 10px", border: "1px solid var(--line)", borderRadius: 7, background: "transparent" }} onClick={() => onSelectAlert?.(item.id)}>
                      <span className="row" style={{ gap: 8, minWidth: 0 }}>
                        <SeverityChip severity={item.severity} small />
                        <span style={{ minWidth: 0 }}>
                          <span className="truncate" style={{ display: "block", fontSize: 10.5, color: "var(--text)", fontWeight: 550 }}>{item.title}</span>
                          <span className="mono tiny faint">{item.id} · {item.source} · <SimTime iso={item.timestamp} /></span>
                        </span>
                      </span>
                      <StatusChip status={item.status} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {tab === "notes" ? (
            <div className="stack">
              <div className="field">
                <label>Add investigation note</label>
                <textarea className="textarea" value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="What did you verify? What remains unknown? Write for the next analyst." />
                <div className="row between">
                  <span className="field-hint">Notes are timestamped and audited.</span>
                  <Btn size="sm" variant="primary" icon="plus" disabled={!noteDraft.trim()} onClick={() => { addAlertNote(alert.id, noteDraft); setNoteDraft(""); }}>
                    Add note
                  </Btn>
                </div>
              </div>
              <div className="section-title">Notes</div>
              {alert.notes.length === 0 ? <div className="faint small">No notes yet.</div> : (
                <div className="stack-sm">
                  {alert.notes.map((entry) => (
                    <div key={entry.id} style={{ border: "1px solid var(--line)", borderRadius: 7, padding: "9px 10px" }}>
                      <div className="row between" style={{ marginBottom: 4 }}>
                        <span className="strong small">{entry.author}</span>
                        <span className="mono tiny faint">{formatDateTime(entry.timestamp)}</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: "var(--muted)", lineHeight: 1.6 }}>{entry.body}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </Drawer>

      <ConfirmDialog
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        onConfirm={submitClose}
        title={`Close ${alert.id}`}
        confirmLabel="Save disposition"
        tone="primary"
      >
        <div className="stack-sm">
          <p className="small muted">Choose the disposition you can defend. This is scored against the hidden ground truth and affects your accuracy.</p>
          {[
            ["malicious", "Malicious — confirmed threat, action taken or documented"],
            ["suspicious", "Suspicious — needs deeper work but not confirmed"],
            ["benign", "Benign — legitimate activity, no threat"],
            ["policy-violation", "Policy violation — unwanted but not malicious"],
          ].map(([value, label]) => (
            <label key={value} className="row" style={{ padding: "8px 10px", border: `1px solid ${disposition === value ? "rgba(215,154,59,.4)" : "var(--line)"}`, borderRadius: 7, cursor: "pointer", background: disposition === value ? "var(--accent-soft)" : "transparent" }}>
              <input type="radio" name="disposition" checked={disposition === value} onChange={() => setDisposition(value as Disposition)} style={{ accentColor: "var(--accent)" }} />
              <span className="small">{label}</span>
            </label>
          ))}
          <Field label="Closing note (optional)">
            <textarea className="textarea" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why is this disposition correct?" />
          </Field>
          <InfoBox tone="warn" icon="info">
            Wrong benign closes on true positives reduce your quality score. Wrong containment has a larger business impact.
          </InfoBox>
        </div>
      </ConfirmDialog>
    </>
  );
}

function EmptyTelemetry() {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name="database" size={20} /></div>
      <div className="empty-title">No linked events in the retention window</div>
      <div className="empty-sub">The detection may be based on email or identity metadata. Open the source entity to continue.</div>
    </div>
  );
}
