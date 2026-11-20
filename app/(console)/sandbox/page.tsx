"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  EmptyState,
  Field,
  Kpi,
  MitreChip,
  Modal,
  PageHeader,
  Panel,
  Search,
  SeverityChip,
  SimTime,
} from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { addIntelIoc, blockIndicator, toast, useSoc, useSimNow } from "@/lib/store";
import {
  buildAdHocReport,
  buildSandboxReports,
  verdictTone,
  type BehaviorCategory,
  type SandboxReport,
} from "@/lib/sandbox";
import { formatBytes } from "@/lib/format";

const CATEGORY_ICON: Record<BehaviorCategory, IconName> = {
  process: "terminal",
  file: "file",
  registry: "database",
  network: "globe",
  memory: "cpu",
  evasion: "eye",
};

const CATEGORY_LABEL: Record<BehaviorCategory, string> = {
  process: "Process",
  file: "File",
  registry: "Registry",
  network: "Network",
  memory: "Memory",
  evasion: "Evasion",
};

const VERDICT_OPTIONS = ["all", "malicious", "evasive", "suspicious", "benign"] as const;

export default function SandboxPage() {
  const endpoints = useSoc((s) => s.endpoints);
  const profile = useSoc((s) => s.profile);
  const simNow = useSimNow(30);
  const seeded = useMemo(() => buildSandboxReports(endpoints), [endpoints]);
  const [extra, setExtra] = useState<SandboxReport[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [verdict, setVerdict] = useState<(typeof VERDICT_OPTIONS)[number]>("all");
  const [detonateOpen, setDetonateOpen] = useState(false);
  const [sampleName, setSampleName] = useState("");
  const [sampleHash, setSampleHash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const reportRef = useRef<HTMLElement | null>(null);

  const reports = useMemo(() => [...extra, ...seeded], [extra, seeded]);
  const selected = reports.find((report) => report.id === selectedId) ?? reports[0];

  useEffect(() => () => {
    for (const timer of timers.current) clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const hash = params.get("hash");
    if (!hash) return;
    const match = reports.find((report) => report.sha256 === hash || report.md5 === hash);
    if (match) {
      setSelectedId(match.id);
      return;
    }
    setSampleHash(hash);
    setSampleName(params.get("name") ?? "submitted-sample.bin");
    setDetonateOpen(true);
    // The deep link is read once on mount; reports are seeded deterministically.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reports.filter((report) => {
      if (verdict !== "all" && report.verdict !== verdict) return false;
      if (!query) return true;
      return `${report.fileName} ${report.family} ${report.sha256} ${report.hostname ?? ""} ${report.id} ${report.tags.join(" ")}`
        .toLowerCase()
        .includes(query);
    });
  }, [reports, search, verdict]);

  const counts = useMemo(() => ({
    total: reports.length,
    malicious: reports.filter((report) => report.verdict === "malicious").length,
    suspicious: reports.filter((report) => report.verdict === "suspicious" || report.verdict === "evasive").length,
    benign: reports.filter((report) => report.verdict === "benign").length,
    median: Math.round(
      reports.filter((report) => report.status === "complete").reduce((sum, report) => sum + report.analysisSeconds, 0) /
        Math.max(1, reports.filter((report) => report.status === "complete").length),
    ),
  }), [reports]);

  const quarantineCandidates = useMemo(
    () => seeded.filter((report) => report.verdict !== "benign").slice(0, 4),
    [seeded],
  );

  function selectReport(id: string) {
    setSelectedId(id);
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1180px)").matches) {
      window.setTimeout(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  }

  function openDetonate(prefill?: SandboxReport) {
    setSampleName(prefill?.fileName ?? "");
    setSampleHash(prefill?.sha256 ?? "");
    setDetonateOpen(true);
  }

  function submitDetonation() {
    const hash = sampleHash.trim();
    if (!hash) return;
    setSubmitting(true);
    const report = buildAdHocReport(
      hash,
      sampleName || "submitted-sample.bin",
      endpoints,
      simNow,
      profile?.name ?? "Analyst",
    );
    setExtra((current) => [report, ...current]);
    selectReport(report.id);
    setDetonateOpen(false);
    setSubmitting(false);
    setSampleName("");
    setSampleHash("");
    toast("Detonation started", `${report.fileName} queued in an isolated guest.`, "info", "/sandbox");
    const timer = setTimeout(() => {
      setExtra((current) => current.map((item) => (item.id === report.id ? { ...item, status: "complete" } : item)));
      toast("Detonation complete", `${report.id} · ${report.verdict.toUpperCase()} · score ${report.score}`, report.verdict === "benign" ? "success" : "warning", "/sandbox");
    }, 1600);
    timers.current.push(timer);
  }

  return (
    <>
      <PageHeader
        guide="sandbox-header"
        eyebrow={<><span className="sim-dot" /> Investigate · Malware detonation</>}
        title="Sandbox"
        sub="Detonate suspicious artifacts in a disposable guest, then pivot from observed behavior into endpoint response, threat hunting, and intelligence. Every report keeps its evidence and verdict."
        actions={<Btn data-guide="sandbox-detonate" variant="primary" icon="plus" onClick={() => openDetonate()}>Detonate sample</Btn>}
      />

      <div className="kpi-grid" style={{ marginBottom: 20 }}>
        <Kpi label="Reports" value={counts.total} sub="Last 24 hours" icon="box" />
        <Kpi label="Malicious" value={counts.malicious} sub="Confirmed payloads" tone="alarm" icon="alert" />
        <Kpi label="Evasive / suspicious" value={counts.suspicious} sub="Needs analyst review" tone="warn" icon="eye" />
        <Kpi label="Benign" value={counts.benign} sub="False-positive candidates" tone="good" icon="shield-check" />
        <Kpi label="Median analysis" value={`${counts.median}s`} sub="Time to verdict" icon="timer" />
      </div>

      <div className="sandbox-layout">
        <Panel
          title="Detonation queue"
          sub={`${filtered.length} of ${reports.length} reports`}
          icon="box"
          flush
          guide="sandbox-queue"
          actions={<button className="btn xs ghost" onClick={() => openDetonate()}>New detonation</button>}
        >
          <div className="filter-bar sandbox-filter">
            <Search value={search} onChange={setSearch} placeholder="Search file, hash, family…" className="grow" />
            <select className="select sm" value={verdict} onChange={(event) => setVerdict(event.target.value as typeof verdict)} style={{ width: 132 }}>
              {VERDICT_OPTIONS.map((option) => (
                <option key={option} value={option}>{option === "all" ? "All verdicts" : option}</option>
              ))}
            </select>
          </div>
          <div className="sandbox-list">
            {filtered.map((report) => {
              const active = selected?.id === report.id;
              return (
                <button
                  key={report.id}
                  type="button"
                  className={`sandbox-row ${active ? "active" : ""} ${report.verdict}`}
                  onClick={() => selectReport(report.id)}
                >
                  <span className={`sandbox-row-mark ${report.verdict}`} aria-hidden="true" />
                  <span className="sandbox-row-main">
                    <span className="row between" style={{ gap: 8 }}>
                      <span className="sandbox-row-name">{report.fileName}</span>
                      <span className="mono tiny faint">{report.id}</span>
                    </span>
                    <span className="sandbox-row-meta">
                      {report.status === "analyzing" ? <span className="sandbox-live"><span className="status-dot online" /> Analyzing</span> : <Badge tone={verdictTone(report.verdict)} size="tiny">{report.verdict}</Badge>}
                      <span className="tiny faint truncate">{report.family}</span>
                    </span>
                    <span className="row between sandbox-row-foot">
                      <span className="mono tiny faint truncate">{report.hostname ?? report.source}</span>
                      <span className="mono tiny faint">{report.status === "analyzing" ? "—" : `${report.score}`}</span>
                    </span>
                  </span>
                </button>
              );
            })}
            {filtered.length === 0 ? (
              <EmptyState icon="search" title="No reports match" sub="Clear the search or select all verdicts." action={<Btn size="sm" onClick={() => { setSearch(""); setVerdict("all"); }}>Reset filters</Btn>} />
            ) : null}
          </div>
        </Panel>

        {selected ? (
          <section ref={reportRef} data-guide="sandbox-report" className={`panel sandbox-report ${selected.verdict}`}>
            <div className="sandbox-report-head">
              <div className={`sandbox-score ${selected.verdict}`} data-guide="sandbox-score" style={{ "--score": `${selected.status === "analyzing" ? 20 : selected.score}%` } as CSSProperties}>
                <div className="sandbox-score-inner">
                  <span className="sandbox-score-value">{selected.status === "analyzing" ? "…" : selected.score}</span>
                  <span className="mono tiny faint">/100</span>
                </div>
              </div>
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="row wrap" style={{ gap: 6, marginBottom: 5 }}>
                  {selected.status === "analyzing" ? <Badge tone="accent" icon="radio">Analyzing</Badge> : <Badge tone={verdictTone(selected.verdict)}>{selected.verdict.toUpperCase()}</Badge>}
                  <Badge tone="violet">{selected.family}</Badge>
                  <span className="mono tiny faint">{selected.id}</span>
                  <span className="mono tiny faint">·</span>
                  <span className="mono tiny faint">{formatBytes(selected.sizeBytes)}</span>
                </div>
                <h2 className="sandbox-file">{selected.fileName}</h2>
                <div className="mono tiny faint sandbox-hash" title={selected.sha256}>{selected.sha256}</div>
                <div className="row wrap sandbox-report-meta">
                  <span className="tiny faint"><Icon name="calendar" size={10} /> <SimTime iso={selected.submittedAt} /></span>
                  <span className="tiny faint"><Icon name="user" size={10} /> {selected.submittedBy}</span>
                  <span className="tiny faint"><Icon name="box" size={10} /> {selected.source}</span>
                  {selected.endpointId ? <Link href={`/endpoints/${selected.endpointId}`} className="chip tiny"><Icon name="monitor" size={9} /> {selected.hostname ?? selected.endpointId}</Link> : null}
                </div>
              </div>
              <div className="sandbox-report-actions" data-guide="sandbox-actions">
                <Btn size="sm" variant="subtle" icon="shield" onClick={() => { blockIndicator("hash", selected.sha256, selected.fileName); }} disabled={selected.status === "analyzing"}>Block hash</Btn>
                <Btn size="sm" variant="ghost" icon="fingerprint" onClick={() => {
                  addIntelIoc({ type: "hash", value: selected.sha256, verdict: selected.verdict === "benign" ? "benign" : "malicious", description: `${selected.family} observed in sandbox report ${selected.id}.` });
                }} disabled={selected.status === "analyzing"}>Add to intel</Btn>
              </div>
            </div>

            {selected.status === "analyzing" ? (
              <div className="sandbox-analyzing">
                <div className="sandbox-scan">
                  <span />
                </div>
                <div className="row between" style={{ marginTop: 10 }}>
                  <span className="small">Static extraction · behavioral detonation · network capture</span>
                  <span className="mono tiny faint">guest win11-23h2</span>
                </div>
                <div className="sandbox-stage-track">
                  <span className="done">Static</span>
                  <span className="done">Guest boot</span>
                  <span className="active">Behavior</span>
                  <span>Network</span>
                  <span>Report</span>
                </div>
              </div>
            ) : (
              <>
                <div className="sandbox-stat-strip">
                  <div><span className="mono tiny faint">VERDICT</span><strong className={selected.verdict}>{selected.verdict}</strong></div>
                  <div><span className="mono tiny faint">FAMILY</span><strong>{selected.family}</strong></div>
                  <div><span className="mono tiny faint">ANALYSIS</span><strong>{selected.analysisSeconds}s</strong></div>
                  <div><span className="mono tiny faint">OBSERVABLES</span><strong>{selected.behaviors.length + selected.dropped.length + selected.network.length}</strong></div>
                  <div><span className="mono tiny faint">DETECTIONS</span><strong>{selected.signatures.length}</strong></div>
                </div>

                <div className="sandbox-detail-grid">
                  <div className="sandbox-column">
                    <section className="sandbox-section" data-guide="sandbox-behaviors">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="activity" size={13} /> Behavior chain</span>
                        <span className="mono tiny faint">{selected.behaviors.length} events</span>
                      </div>
                      <div className="sandbox-behaviors">
                        {selected.behaviors.map((behavior) => (
                          <div className={`sandbox-behavior ${behavior.severity}`} key={behavior.id}>
                            <span className="sandbox-behavior-time">{behavior.offsetSeconds < 60 ? `+${String(behavior.offsetSeconds).padStart(2, "0")}s` : `+${Math.floor(behavior.offsetSeconds / 60)}m ${String(behavior.offsetSeconds % 60).padStart(2, "0")}s`}</span>
                            <span className="sandbox-behavior-icon"><Icon name={CATEGORY_ICON[behavior.category]} size={12} /></span>
                            <span className="grow" style={{ minWidth: 0 }}>
                              <span className="sandbox-behavior-title">{behavior.title}</span>
                              <span className="sandbox-behavior-detail">{behavior.detail}</span>
                            </span>
                            <span className="mono tiny faint">{CATEGORY_LABEL[behavior.category]}</span>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="sandbox-section">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="file" size={13} /> Dropped artifacts</span>
                        <span className="mono tiny faint">{selected.dropped.length} files</span>
                      </div>
                      {selected.dropped.length === 0 ? <div className="small faint">No files written outside the guest temp directory.</div> : (
                        <div className="sandbox-file-list">
                          {selected.dropped.map((file) => (
                            <div className="sandbox-file-row" key={file.path}>
                              <span className="sandbox-file-icon"><Icon name="file" size={12} /></span>
                              <span className="grow" style={{ minWidth: 0 }}>
                                <span className="mono tiny truncate" style={{ display: "block", color: "var(--text)" }}>{file.path}</span>
                                <span className="mono tiny faint truncate" style={{ display: "block" }} title={file.hash}>{file.hash}</span>
                              </span>
                              <Badge tone={file.verdict === "malicious" ? "danger" : file.verdict === "suspicious" ? "warn" : "ok"} size="tiny">{file.verdict}</Badge>
                              <button className="btn xs ghost" onClick={() => blockIndicator("hash", file.hash, file.path.split(/[\\/]/).at(-1))}>Block</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="sandbox-section" data-guide="sandbox-network">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="network" size={13} /> Network activity</span>
                        <span className="mono tiny faint">{selected.network.length} connections</span>
                      </div>
                      {selected.network.length === 0 ? <div className="small faint">No outbound connections observed.</div> : (
                        <div className="table-wrap flush">
                          <table className="data compact">
                            <thead><tr><th>Destination</th><th>Port</th><th>Protocol</th><th>Verdict</th><th /></tr></thead>
                            <tbody>
                              {selected.network.map((connection) => (
                                <tr key={`${connection.host}-${connection.port}`}>
                                  <td className="mono-cell">{connection.host}</td>
                                  <td className="mono-cell">{connection.port}</td>
                                  <td className="mono-cell">{connection.protocol}</td>
                                  <td><Badge tone={connection.verdict === "malicious" ? "danger" : connection.verdict === "suspicious" ? "warn" : "ok"} size="tiny">{connection.verdict}</Badge></td>
                                  <td style={{ textAlign: "right" }}>
                                    <Link href={`/hunt?domain=${encodeURIComponent(connection.host)}`} className="btn xs ghost">Hunt <Icon name="arrow-right" size={10} /></Link>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </section>

                    {selected.registry.length > 0 ? (
                      <section className="sandbox-section">
                        <div className="sandbox-section-head">
                          <span className="panel-title"><Icon name="database" size={13} /> Registry changes</span>
                          <span className="mono tiny faint">{selected.registry.length}</span>
                        </div>
                        <div className="stack-sm">
                          {selected.registry.map((entry) => (
                            <div key={`${entry.key}-${entry.value}`} className="sandbox-registry">
                              <span className="mono tiny faint">{entry.action.toUpperCase()}</span>
                              <div>
                                <div className="mono tiny truncate" style={{ color: "var(--text)" }}>{entry.key}</div>
                                <div className="tiny faint">{entry.value}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    ) : null}
                  </div>

                  <div className="sandbox-column">
                    <section className="sandbox-section" data-guide="sandbox-signatures">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="shield" size={13} /> Signatures</span>
                        <span className="mono tiny faint">{selected.signatures.length} matched</span>
                      </div>
                      <div className="sandbox-signatures">
                        {selected.signatures.map((signature) => (
                          <div className="sandbox-signature" key={signature.id}>
                            <div className="row between" style={{ gap: 8 }}>
                              <span className="small strong">{signature.name}</span>
                              <SeverityChip severity={signature.severity} small />
                            </div>
                            <div className="tiny faint" style={{ marginTop: 3, lineHeight: 1.5 }}>{signature.detail}</div>
                            <div className="mono tiny faint" style={{ marginTop: 4 }}>{signature.id} · {signature.engine} engine</div>
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="sandbox-section">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="target" size={13} /> MITRE ATT&amp;CK</span>
                        <span className="mono tiny faint">{selected.mitre.length}</span>
                      </div>
                      {selected.mitre.length === 0 ? <div className="small faint">No adversarial techniques mapped.</div> : (
                        <div className="row wrap" style={{ gap: 5 }}>
                          {selected.mitre.map((technique) => <MitreChip key={technique} id={technique} showName />)}
                        </div>
                      )}
                    </section>

                    <section className="sandbox-section" data-guide="sandbox-iocs">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="fingerprint" size={13} /> Indicators</span>
                        <span className="mono tiny faint">{selected.iocs.length}</span>
                      </div>
                      {selected.iocs.length === 0 ? <div className="small faint">No indicators extracted. Report is clean.</div> : (
                        <div className="sandbox-ioc-list">
                          {selected.iocs.map((ioc) => (
                            <div className="sandbox-ioc" key={`${ioc.type}-${ioc.value}`}>
                              <span className="chip tiny">{ioc.type}</span>
                              <span className="mono tiny truncate grow" title={ioc.value}>{ioc.value}</span>
                              {ioc.type !== "registry" ? (
                                <button
                                  className="btn xs ghost"
                                  onClick={() => blockIndicator(ioc.type === "domain" ? "domain" : ioc.type === "ip" ? "ip" : "hash", ioc.value, selected.fileName)}
                                >
                                  Block
                                </button>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </section>

                    <section className="sandbox-section" data-guide="sandbox-capture">
                      <div className="sandbox-section-head">
                        <span className="panel-title"><Icon name="monitor" size={13} /> {selected.observed.title}</span>
                        <span className="mono tiny faint">guest capture</span>
                      </div>
                      <div className="sandbox-preview">
                        <div className="sandbox-preview-bar"><span /><span /><span /><em>win11-sandbox</em></div>
                        <div className="sandbox-preview-body">
                          {selected.observed.lines.map((line, index) => (
                            <span key={`${line}-${index}`} className="mono tiny">{line}</span>
                          ))}
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              </>
            )}
          </section>
        ) : null}
      </div>

      <Modal
        open={detonateOpen}
        onClose={() => setDetonateOpen(false)}
        title="Detonate a sample"
        size="lg"
        footer={
          <>
            <span className="tiny faint">Runs in an isolated guest · no production egress</span>
            <span style={{ flex: 1 }} />
            <Btn variant="ghost" onClick={() => setDetonateOpen(false)}>Cancel</Btn>
            <Btn variant="primary" icon="play" onClick={submitDetonation} disabled={!sampleHash.trim() || submitting}>Detonate sample</Btn>
          </>
        }
      >
        <div className="stack">
          <div className="info-box">
            <b>Contained detonation.</b> The sample executes in a disposable Windows 11 guest with no corporate network path. All behavior, network callbacks, and dropped files are recorded for the report.
          </div>
          <div className="split-equal">
            <Field label="Sample name" hint="Shown in the report and used for file-type inference.">
              <input className="input" value={sampleName} onChange={(event) => setSampleName(event.target.value)} placeholder="Invoice_NWL-88412.docm" />
            </Field>
            <Field label="SHA-256" hint="Paste a hash or choose a quarantined artifact below.">
              <input className="input mono" value={sampleHash} onChange={(event) => setSampleHash(event.target.value)} placeholder="7c9e13d4a8b5f2e1…" spellCheck={false} />
            </Field>
          </div>
          <div>
            <div className="mono tiny faint" style={{ marginBottom: 6 }}>FROM QUARANTINE</div>
            <div className="sandbox-candidates">
              {quarantineCandidates.map((report) => (
                <button
                  key={report.id}
                  type="button"
                  className={`sandbox-candidate ${sampleHash === report.sha256 ? "active" : ""}`}
                  onClick={() => { setSampleName(report.fileName); setSampleHash(report.sha256); }}
                >
                  <span className={`sandbox-row-mark ${report.verdict}`} />
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="small truncate" style={{ display: "block" }}>{report.fileName}</span>
                    <span className="mono tiny faint">{report.id} · {report.hostname ?? report.source}</span>
                  </span>
                  <Badge tone={verdictTone(report.verdict)} size="tiny">{report.verdict}</Badge>
                </button>
              ))}
            </div>
          </div>
          <div className="row between">
            <span className="tiny faint">A new report appears immediately and completes in this simulation.</span>
            <span className="mono tiny faint">1 credit · policy sandbox-standard</span>
          </div>
        </div>
      </Modal>
    </>
  );
}
