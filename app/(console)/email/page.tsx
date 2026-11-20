"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Btn,
  Drawer,
  EmptyState,
  InfoBox,
  Kpi,
  KV,
  PageHeader,
  Panel,
  Pagination,
  Search,
} from "@/components/ui";
import { usePagination } from "@/lib/pagination";
import { HashChip } from "@/components/entities";
import { Icon } from "@/components/icons";
import { MiniBarRow } from "@/components/charts";
import { blockEmailSender, inspectEntity, purgeEmail, useSoc } from "@/lib/store";
import { formatDateTime } from "@/lib/format";
import type { EmailMessage } from "@/lib/types";

export default function EmailPage() {
  const emails = useSoc((s) => s.emails);
  const [search, setSearch] = useState("");
  const [verdict, setVerdict] = useState("all");
  const [action, setAction] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(() => emails.find((email) => email.id === selectedId), [emails, selectedId]);
  useEffect(() => {
    if (selectedId) inspectEntity("email", selectedId);
  }, [selectedId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return emails.filter((email) => {
      if (verdict !== "all" && email.verdict !== verdict) return false;
      if (action !== "all" && email.action !== action) return false;
      if (q && !`${email.subject} ${email.sender} ${email.recipients.join(" ")} ${email.verdict}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  }, [emails, search, verdict, action]);

  const pager = usePagination(filtered.length, `${search}|${verdict}|${action}`);

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Signals · Email security · {emails.length} messages</>}
        title="Email Security"
        sub="Phishing remains the most common initial access vector. Inspect authentication, attachments, URLs, and clicks before the endpoint alert fires."
        actions={<Btn icon="book" onClick={() => window.location.assign("/academy/5")}>Phishing drill</Btn>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Messages" value={emails.length} sub="30-day trace" icon="mail" />
        <Kpi label="Phishing / malicious" value={emails.filter((e) => e.verdict === "phishing" || e.verdict === "malicious").length} sub="High-confidence verdicts" tone="alarm" icon="alert" />
        <Kpi label="Quarantined" value={emails.filter((e) => e.action === "quarantined").length} sub="Blocked before delivery" tone="good" icon="shield" />
        <Kpi label="Link clicks" value={emails.reduce((sum, e) => sum + e.clicks, 0)} sub="Across all messages" tone="warn" icon="link" />
        <Kpi label="Attachments" value={emails.reduce((sum, e) => sum + e.attachments.length, 0)} sub={`${emails.reduce((sum, e) => sum + e.attachments.filter((a) => a.verdict === "malicious").length, 0)} malicious`} icon="file" />
        <Kpi label="Auth failures" value={emails.filter((e) => e.dmarc === "fail").length} sub="DMARC fail" tone="warn" icon="x-circle" />
      </div>

      <div className="split-wide">
        <div>
          <div className="filter-bar" style={{ borderBottom: "1px solid var(--line)", borderRadius: 12, marginBottom: 10 }}>
            <Search value={search} onChange={setSearch} placeholder="Search subject, sender, recipient…" className="grow" />
            <select className="select sm" value={verdict} onChange={(e) => setVerdict(e.target.value)} style={{ width: 130 }}>
              <option value="all">All verdicts</option>
              {["malicious", "phishing", "suspicious", "spam", "clean"].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
            <select className="select sm" value={action} onChange={(e) => setAction(e.target.value)} style={{ width: 130 }}>
              <option value="all">All actions</option>
              {["delivered", "quarantined", "purged", "blocked"].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Subject</th><th>Sender</th><th>Recipient</th><th>Verdict</th><th>Action</th><th>Attach</th><th className="num">Clicks</th><th>Received</th></tr></thead>
              <tbody>
                {filtered.slice(pager.start, pager.end).map((email) => (
                  <tr key={email.id} className="clickable" onClick={() => setSelectedId(email.id)}>
                    <td><div className="table-title truncate" style={{ maxWidth: 330 }}>{email.subject}</div><div className="mono tiny faint">{email.id}</div></td>
                    <td className="mono-cell">{email.sender}</td>
                    <td className="mono-cell">{email.recipients.length} recipient{email.recipients.length > 1 ? "s" : ""}<div className="tiny faint">{email.recipients[0]}</div></td>
                    <td><Badge tone={email.verdict === "malicious" ? "danger" : email.verdict === "phishing" ? "warn" : email.verdict === "clean" ? "ok" : ""}>{email.verdict}</Badge></td>
                    <td><Badge tone={email.action === "quarantined" || email.action === "blocked" ? "ok" : email.action === "delivered" ? "warn" : "danger"}>{email.action}</Badge></td>
                    <td>{email.attachments.length ? <Badge tone="warn" icon="file">{email.attachments.length}</Badge> : <span className="faint">—</span>}</td>
                    <td className="num">{email.clicks}</td>
                    <td className="mono-cell">{formatDateTime(email.receivedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 ? <EmptyState icon="mail" title="No messages match" sub="Clear the filters or review the full trace." /> : null}
          </div>
          <div className="table-footer">
            <span>{filtered.length} messages · showing {filtered.length === 0 ? 0 : pager.start + 1}–{pager.end} · {filtered.reduce((sum, e) => sum + e.clicks, 0)} clicks</span>
            <div className="row" style={{ gap: 10 }}>
              <Pagination page={pager.page} pages={pager.pages} onPage={pager.setPage} />
              <span className="mono">M365 · PROOFPOINT</span>
            </div>
          </div>
        </div>

        <div className="stack">
          <Panel title="Verdict mix" icon="chart">
            <MiniBarRow
              items={["malicious", "phishing", "suspicious", "spam", "clean"].map((v) => ({ label: v, value: emails.filter((e) => e.verdict === v).length }))}
              color="var(--warn)"
            />
          </Panel>
          <Panel title="High-risk messages" sub="Review or purge" icon="alert" flush>
            <div style={{ padding: 8 }}>
              {emails.filter((e) => e.verdict === "malicious" || e.verdict === "phishing").slice(0, 6).map((email) => (
                <button key={email.id} className="saved-view" onClick={() => setSelectedId(email.id)}>
                  <span className={`status-dot ${email.verdict === "malicious" ? "malicious" : "isolated"}`} />
                  <span className="truncate">{email.subject}</span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="Email response" icon="zap">
            <ul className="bullet-list">
              <li>Purge removes the message from all mailboxes; quarantine blocks delivery.</li>
              <li>Block the sender only after confirming the domain is not a shared service.</li>
              <li>Check clicks before resetting credentials.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.subject ?? "Message"}
        subtitle={selected ? <><Badge tone={selected.verdict === "malicious" ? "danger" : selected.verdict === "phishing" ? "warn" : "ok"}>{selected.verdict}</Badge><Badge>{selected.action}</Badge><span className="mono">{selected.id}</span></> : null}
        footer={selected ? <><Btn variant="danger" icon="trash" onClick={() => purgeEmail(selected.id)} disabled={selected.action === "purged"}>Purge message</Btn><Btn icon="shield" onClick={() => blockEmailSender(selected.id)}>Block sender</Btn><Btn variant="subtle" icon="link" onClick={() => selected.alertId && window.location.assign(`/alerts?open=${selected.alertId}`)} disabled={!selected.alertId}>Open alert</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <div className="row between">
              <div><div className="mono tiny faint">FROM</div><div className="mono small">{selected.sender}</div><div className="tiny faint">{selected.senderName}</div></div>
              <div className="right"><div className="mono tiny faint">RECEIVED</div><div className="mono tiny">{formatDateTime(selected.receivedAt)}</div></div>
            </div>
            <div className="stat-strip">
              <div><div className="stat-label">SPF</div><Badge tone={selected.spf === "pass" ? "ok" : "danger"}>{selected.spf}</Badge></div>
              <div><div className="stat-label">DKIM</div><Badge tone={selected.dkim === "pass" ? "ok" : "danger"}>{selected.dkim}</Badge></div>
              <div><div className="stat-label">DMARC</div><Badge tone={selected.dmarc === "pass" ? "ok" : "danger"}>{selected.dmarc}</Badge></div>
              <div><div className="stat-label">Clicks</div><div className="stat-value">{selected.clicks}</div></div>
            </div>
            <p className="small muted" style={{ lineHeight: 1.65, borderLeft: "2px solid var(--line)", paddingLeft: 10 }}>{selected.bodyPreview}</p>
            <KV rows={[
              { k: "Recipients", v: selected.recipients.join(", ") },
              { k: "Reply-To", v: selected.replyTo ?? "—" },
              { k: "Return-Path", v: selected.returnPath ?? "—" },
              { k: "User", v: selected.userId ?? "—" },
              { k: "Endpoint", v: selected.endpointId ?? "—" },
            ]} />
            {selected.attachments.length > 0 ? (
              <>
                <div className="section-title">Attachments</div>
                {selected.attachments.map((attachment) => (
                  <div key={attachment.name} className="row between" style={{ padding: "8px 9px", border: "1px solid var(--line)", borderRadius: 7 }}>
                    <div className="row" style={{ gap: 7, minWidth: 0 }}><Icon name="file" size={13} style={{ color: attachment.verdict === "malicious" ? "var(--danger)" : "var(--muted)" }} /><div><div className="small">{attachment.name}</div><div className="mono tiny faint">{attachment.sizeKb} KB · {attachment.type}</div></div></div>
                    <div className="row" style={{ gap: 6 }}><Badge tone={attachment.verdict === "malicious" ? "danger" : "ok"}>{attachment.verdict}</Badge><HashChip hash={attachment.hash} /></div>
                  </div>
                ))}
              </>
            ) : null}
            {selected.urls.length > 0 ? (
              <><div className="section-title">URLs</div><div className="row wrap">{selected.urls.map((url) => <span key={url} className="chip mono" style={{ maxWidth: "100%", overflow: "hidden" }}><Icon name="link" size={9} />{url}</span>)}</div></>
            ) : null}
            {selected.verdict === "phishing" || selected.verdict === "malicious" ? <InfoBox tone="danger" icon="alert">High-confidence phishing. Purge after confirming no credential entry, then check the recipient's sign-ins.</InfoBox> : null}
            {selected.action === "quarantined" ? <InfoBox tone="ok" icon="shield-check">Blocked by the gateway. Verify no recipient released it from quarantine.</InfoBox> : null}
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
