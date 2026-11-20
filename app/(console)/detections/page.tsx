"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Btn,
  ConfirmDialog,
  Drawer,
  EmptyState,
  InfoBox,
  Kpi,
  KV,
  MitreChip,
  Modal,
  PageHeader,
  Pagination,
  Panel,
  Search,
  SeverityChip,
  SourceChip,
  SourceIcon,
  TabBar,
  Tag,
  Toggle,
} from "@/components/ui";
import { AttackCoverage } from "@/components/attack";
import { usePagination } from "@/lib/pagination";
import { Icon } from "@/components/icons";
import { runQuery } from "@/lib/query";
import {
  createRule,
  deleteRule,
  duplicateRule,
  inspectEntity,
  recordCoverageReview,
  recordRuleTest,
  toggleRule,
  triggerRuleAlert,
  updateRule,
  useSoc,
} from "@/lib/store";
import type { DetectionRule, LogSource, SecurityEvent, Severity } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function DetectionsPage() {
  const detections = useSoc((s) => s.detections);
  const events = useSoc((s) => s.events);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [source, setSource] = useState("all");
  const [enabled, setEnabled] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [test, setTest] = useState<{ rule: DetectionRule; count: number; events: SecurityEvent[] } | null>(null);
  const [form, setForm] = useState({
    name: "", description: "", severity: "high" as Severity, source: "edr" as LogSource,
    query: 'source == "edr" and processName == "powershell.exe" and commandLine contains "-enc"',
    schedule: "Every 15 minutes", mitre: "T1059.001",
  });

  useEffect(() => {
    recordCoverageReview();
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("promote") === "1") {
      const query = params.get("query") ?? form.query;
      setForm((current) => ({ ...current, name: "Promoted hunt", query }));
      setCreateOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId) inspectEntity("detection", selectedId);
  }, [selectedId]);

  const selected = useMemo(() => detections.find((r) => r.id === selectedId), [detections, selectedId]);
  const recentMatches = useMemo(() => (selected ? runQuery(events, selected.query, 3) : null), [events, selected]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return detections.filter((rule) => {
      if (severity !== "all" && rule.severity !== severity) return false;
      if (source !== "all" && rule.source !== source) return false;
      if (enabled === "on" && !rule.enabled) return false;
      if (enabled === "off" && rule.enabled) return false;
      if (q && !`${rule.id} ${rule.name} ${rule.description} ${rule.mitre.join(" ")} ${rule.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [detections, search, severity, source, enabled]);

  const pager = usePagination(filtered.length, `${search}|${severity}|${source}|${enabled}`);

  const coverageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const rule of detections) {
      for (const technique of rule.mitre) counts[technique] = (counts[technique] ?? 0) + (rule.enabled ? 1 : 0);
    }
    return counts;
  }, [detections]);

  function testRule(rule: DetectionRule) {
    const result = runQuery(events, rule.query, 10);
    setTest({ rule, count: result.total, events: result.events });
    recordRuleTest(rule.id, result.total);
  }

  function openNew() {
    setEditingId(null);
    setForm({ name: "", description: "", severity: "high", source: "edr", query: 'source == "edr" and processName == "powershell.exe" and commandLine contains "-enc"', schedule: "Every 15 minutes", mitre: "T1059.001" });
    setCreateOpen(true);
  }

  function openEdit(rule: DetectionRule) {
    setEditingId(rule.id);
    setForm({ name: rule.name, description: rule.description, severity: rule.severity, source: rule.source, query: rule.query, schedule: rule.schedule, mitre: rule.mitre.join(", ") });
    setCreateOpen(true);
  }

  function submitCreate() {
    const input = {
      name: form.name || "Untitled detection",
      description: form.description || "Promoted from a hunt. Review logic before enabling.",
      severity: form.severity,
      source: form.source,
      query: form.query,
      mitre: form.mitre.split(",").map((x) => x.trim()).filter(Boolean),
      schedule: form.schedule,
    };
    if (editingId) updateRule(editingId, input);
    else createRule(input);
    setCreateOpen(false);
    setEditingId(null);
    setForm((current) => ({ ...current, name: "", description: "" }));
  }

  const noisy = detections.slice().sort((a, b) => b.falsePositiveRate - a.falsePositiveRate)[0];

  return (
    <>
      <PageHeader
        guide="detections-header"
        eyebrow={<><span className="sim-dot" /> Operate · Detection engineering · {detections.filter((r) => r.enabled).length} active rules</>}
        title="Detections"
        sub="Read the logic, test against the lake, tune the noise, and close ATT&CK gaps. A rule is only useful if an analyst can act on its output."
        actions={<><Btn icon="layers" onClick={() => setSelectedId(noisy?.id ?? null)}>Review noisiest</Btn><Btn data-guide="detections-create" variant="primary" icon="plus" onClick={openNew}>New detection</Btn></>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Rules" value={detections.length} sub={`${detections.filter((r) => r.enabled).length} enabled`} icon="shield" />
        <Kpi label="Total hits" value={detections.reduce((sum, r) => sum + r.hits, 0)} sub="30-day window" icon="activity" />
        <Kpi label="Median FP rate" value={`${Math.round(detections.reduce((sum, r) => sum + r.falsePositiveRate, 0) / detections.length)}%`} sub="Tuning target < 20%" tone="warn" icon="filter" />
        <Kpi label="High fidelity" value={detections.filter((r) => r.fidelity === "high").length} sub="Low analyst effort" tone="good" icon="target" />
        <Kpi label="ATT&CK techniques" value={new Set(detections.flatMap((r) => r.mitre)).size} sub="Mapped coverage" icon="layers" />
        <Kpi label="Custom rules" value={detections.filter((r) => r.tags.includes("custom")).length} sub="Created in this workspace" icon="edit" />
      </div>

      <div className="split">
        <div>
          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search rule, technique, tag…" className="grow" />
            <select className="select sm" value={severity} onChange={(e) => setSeverity(e.target.value)} style={{ width: 120 }}>
              <option value="all">All severity</option>
              {(["critical", "high", "medium", "low"] as Severity[]).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={source} onChange={(e) => setSource(e.target.value)} style={{ width: 120 }}>
              <option value="all">All sources</option>
              {["edr", "identity", "email", "network", "cloud", "dns", "firewall"].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="select sm" value={enabled} onChange={(e) => setEnabled(e.target.value)} style={{ width: 110 }}>
              <option value="all">All rules</option>
              <option value="on">Enabled</option>
              <option value="off">Disabled</option>
            </select>
          </div>

          <div className="table-wrap" data-guide="detections-table">
            <table className="data">
              <thead><tr><th style={{ width: 44 }}>On</th><th>Rule</th><th>Severity</th><th>Source</th><th>ATT&CK</th><th className="num">Hits</th><th className="num">FP</th><th>Fidelity</th><th>Last hit</th></tr></thead>
              <tbody>
                {filtered.slice(pager.start, pager.end).map((rule) => (
                  <tr key={rule.id} className="clickable" onClick={() => setSelectedId(rule.id)}>
                    <td onClick={(e) => e.stopPropagation()}><Toggle checked={rule.enabled} onChange={() => toggleRule(rule.id)} /></td>
                    <td>
                      <div className="table-title" style={{ maxWidth: 320 }}>{rule.name}</div>
                      <div className="table-sub">{rule.id} · {rule.schedule} · {rule.type}</div>
                    </td>
                    <td><SeverityChip severity={rule.severity} /></td>
                    <td><SourceChip source={rule.source} /></td>
                    <td><div className="row wrap" style={{ gap: 4 }}>{rule.mitre.slice(0, 2).map((id) => <MitreChip key={id} id={id} />)}</div></td>
                    <td className="num">{rule.hits}</td>
                    <td className="num" style={{ color: rule.falsePositiveRate > 30 ? "var(--warn)" : "inherit" }}>{rule.falsePositiveRate}%</td>
                    <td><Badge tone={rule.fidelity === "high" ? "ok" : rule.fidelity === "medium" ? "warn" : "danger"}>{rule.fidelity}</Badge></td>
                    <td className="mono-cell">{rule.lastHit ? formatDateTime(rule.lastHit) : <span className="faint">never</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? <EmptyState icon="shield" title="No rules match" sub="Clear the filters or create a detection from a hunt." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} rules · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {filtered.reduce((sum, r) => sum + r.hits, 0)} hits</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">AEGIS DETECTION ENGINE</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="ATT&CK coverage" sub="Techniques with at least one enabled rule" icon="layers" guide="detections-coverage">
            <AttackCoverage counts={coverageCounts} rows={4} />
            <div className="divider" />
            <div className="row between"><span className="small faint">Mapped techniques</span><span className="mono small">{Object.values(coverageCounts).filter((n) => n > 0).length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Noisiest rule</span><span className="mono tiny">{noisy?.id}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Next tuning target</span><span className="small">DET-001</span></div>
          </Panel>


        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? "Detection rule"}
        subtitle={selected ? <><Badge tone={selected.enabled ? "ok" : "warn"}>{selected.enabled ? "Enabled" : "Disabled"}</Badge><SourceChip source={selected.source} /><SeverityChip severity={selected.severity} /><span className="mono">{selected.id}</span></> : null}
        footer={selected ? <><Btn variant="primary" icon="crosshair" onClick={() => testRule(selected)}>Test</Btn><Btn icon="edit" onClick={() => openEdit(selected)}>Edit</Btn><Btn icon="copy" onClick={() => duplicateRule(selected.id)}>Duplicate</Btn><Btn icon={selected.enabled ? "pause" : "play"} onClick={() => toggleRule(selected.id)}>{selected.enabled ? "Disable" : "Enable"}</Btn><Btn variant="subtle" icon="zap" onClick={() => triggerRuleAlert(selected.id)}>Emit alert</Btn>{selected.tags.includes("custom") || selected.tags.includes("copy") ? <Btn variant="ghost" icon="trash" onClick={() => setDeleteOpen(true)}>Delete</Btn> : null}</> : null}
      >
        {selected ? (
          <div className="stack">
            <p className="small" style={{ lineHeight: 1.65 }}>{selected.description}</p>
            <div className="section-title">Rule logic</div>
            <div className="code-block">{selected.query}</div>
            <div className="row wrap">{selected.mitre.map((id) => <MitreChip key={id} id={id} showName />)}</div>
            <KV rows={[
              { k: "Author", v: selected.author },
              { k: "Schedule", v: `${selected.schedule} · ${selected.type}` },
              { k: "Hits", v: selected.hits.toLocaleString() },
              { k: "False positive rate", v: `${selected.falsePositiveRate}%` },
              { k: "Fidelity", v: selected.fidelity },
              { k: "Created", v: formatDateTime(selected.createdAt) },
              { k: "Updated", v: formatDateTime(selected.updatedAt) },
            ]} />
            <div className="section-title">Runbook</div>
            <div className="info-box">{selected.runbook}</div>
            <div className="row wrap">{selected.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>
            <div className="divider" />
            <div className="row wrap">
              <Btn size="sm" variant="subtle" icon="crosshair" onClick={() => testRule(selected)}>Test rule</Btn>
              <Btn size="sm" variant="subtle" icon="zap" onClick={() => triggerRuleAlert(selected.id)}>Emit test alert</Btn>
              <Btn size="sm" variant="subtle" icon="edit" onClick={() => openEdit(selected)}>Edit logic</Btn>
            </div>
            <div className="section-title">Recent matches</div>
            {!recentMatches || recentMatches.total === 0 ? <div className="small faint">No current matches. Test with a broader time window.</div> : (
              <div className="stack-sm">
                {recentMatches.events.map((event) => (
                  <div key={event.id} style={{ padding: "7px 9px", border: "1px solid var(--line)", borderRadius: 6 }}>
                    <div className="row between"><span className="mono tiny faint">{formatDateTime(event.timestamp)}</span><Badge tone={event.severity === "critical" ? "danger" : "warn"} size="tiny">{event.severity}</Badge></div>
                    <div className="small truncate" style={{ marginTop: 2 }}>{event.hostname ?? "—"} · {event.processName ?? event.action}</div>
                    <div className="tiny faint truncate">{event.message}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </Drawer>

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); setEditingId(null); }} title={editingId ? `Edit ${editingId}` : "New detection rule"} size="lg" footer={<><Btn variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Btn><Btn variant="primary" icon={editingId ? "check" : "plus"} onClick={submitCreate} disabled={!form.name.trim() || !form.query.trim()}>{editingId ? "Save changes" : "Create rule"}</Btn></>}>
        <div className="stack-sm">
          <div className="field"><label>Rule name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rare parent-child: Excel spawning certutil" autoFocus /></div>
          <div className="field"><label>Description</label><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What behavior does this detect, and what should the analyst do?" /></div>
          <div className="row" style={{ gap: 10 }}>
            <div className="field grow"><label>Severity</label><select className="select" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}>{["critical", "high", "medium", "low"].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="field grow"><label>Source</label><select className="select" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as LogSource })}>{["edr", "identity", "email", "network", "cloud", "dns", "firewall", "siem"].map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <div className="field grow"><label>Schedule</label><input className="input" value={form.schedule} onChange={(e) => setForm({ ...form, schedule: e.target.value })} /></div>
          </div>
          <div className="field"><label>Query</label><textarea className="textarea" style={{ fontFamily: "var(--mono)", fontSize: 11, minHeight: 110 }} value={form.query} onChange={(e) => setForm({ ...form, query: e.target.value })} /></div>
          <div className="field"><label>ATT&CK techniques (comma separated)</label><input className="input" value={form.mitre} onChange={(e) => setForm({ ...form, mitre: e.target.value })} placeholder="T1059.001, T1027.010" /></div>
          <InfoBox icon="info">New rules are enabled immediately. Test the query after creation to validate that it matches the intended events.</InfoBox>
        </div>
      </Modal>

      <Modal open={Boolean(test)} onClose={() => setTest(null)} title={test ? `Test · ${test.rule.name}` : "Test"} size="lg" footer={<Btn variant="ghost" onClick={() => setTest(null)}>Close</Btn>}>
        {test ? (
          <div className="stack">
            <div className="row wrap">
              <Badge tone={test.count > 0 ? "accent" : "warn"}>{test.count} matches</Badge>
              <Badge>Query ran against the current lake</Badge>
              <Badge tone="violet">{test.rule.id}</Badge>
            </div>
            {test.count === 0 ? <EmptyState icon="search" title="No matches" sub="The rule is valid but nothing in the current window matches. Check field names and time range." /> : (
              <div className="table-wrap">
                <table className="data compact">
                  <thead><tr><th>Time</th><th>Host</th><th>Process</th><th>Message</th></tr></thead>
                  <tbody>
                    {test.events.map((event) => (
                      <tr key={event.id}>
                        <td className="mono-cell">{formatDateTime(event.timestamp)}</td>
                        <td className="mono-cell">{event.hostname ?? "—"}</td>
                        <td className="mono-cell">{event.processName ?? "—"}</td>
                        <td><span className="truncate tiny faint" style={{ display: "block", maxWidth: 380 }}>{event.message}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <InfoBox tone="warn" icon="info">If this returns too many events, add a parent-process or signer exclusion before enabling.</InfoBox>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => { if (selected) deleteRule(selected.id); setDeleteOpen(false); setSelectedId(null); }}
        title={`Delete ${selected?.id ?? "rule"}?`}
        confirmLabel="Delete rule"
      >
        <div className="stack-sm">
          <p className="small muted">This removes the rule from the library and coverage calculations. Existing alerts are preserved.</p>
          <div className="info-box warn">Built-in rules can be restored by resetting the simulation. Custom rules cannot be recovered.</div>
        </div>
      </ConfirmDialog>
    </>
  );
}
