"use client";

import { useEffect, useMemo, useState } from "react";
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
  RiskBar,
  Search,
  SimTime,
  TabBar,
} from "@/components/ui";
import { Icon } from "@/components/icons";
import {
  disableUser,
  inspectEntity,
  resetUser,
  revokeSessions,
  useSoc,
} from "@/lib/store";
import { usePagination } from "@/lib/pagination";
import type { SignIn, User } from "@/lib/types";
import { formatDateTime } from "@/lib/format";

export default function IdentityPage() {
  const users = useSoc((s) => s.users);
  const [tab, setTab] = useState("users");
  const [search, setSearch] = useState("");
  const [risk, setRisk] = useState("all");
  const [mfa, setMfa] = useState("all");
  const [signinResult, setSigninResult] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(() => users.find((u) => u.id === selectedId), [users, selectedId]);
  useEffect(() => {
    if (selectedId) inspectEntity("user", selectedId);
  }, [selectedId]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((user) => {
      if (risk === "high" && user.riskScore < 60) return false;
      if (risk === "privileged" && !user.privileged) return false;
      if (mfa === "missing" && user.mfaEnabled) return false;
      if (mfa === "enabled" && !user.mfaEnabled) return false;
      if (q && !`${user.name} ${user.email} ${user.department} ${user.title} ${user.tags.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.riskScore - a.riskScore);
  }, [users, search, risk, mfa]);

  const signIns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.flatMap((user) => user.signIns.map((signIn) => ({ ...signIn, user })))
      .filter((signIn) => {
        if (signinResult !== "all" && signIn.result !== signinResult) return false;
        if (q && !`${signIn.userName} ${signIn.application} ${signIn.geo} ${signIn.ip} ${signIn.reason}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [users, search, signinResult]);

  const risky = users.filter((u) => u.riskScore >= 60).sort((a, b) => b.riskScore - a.riskScore);
  const usersPager = usePagination(filteredUsers.length, `${search}|${risk}|${mfa}`);
  const signinsPager = usePagination(signIns.length, `${search}|${signinResult}`);

  return (
    <>
      <PageHeader
        eyebrow={<><span className="sim-dot" /> Signals · Identity & access · {users.length} identities</>}
        title="Identity"
        sub="Most intrusions become incidents through identity. Review sign-in anomalies, MFA gaps, privilege, and post-authentication behavior."
        actions={<Btn icon="book" onClick={() => window.location.assign("/academy/17")}>Credential drill</Btn>}
      />

      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        <Kpi label="Identities" value={users.length} sub={`${users.filter((u) => u.privileged).length} privileged`} icon="users" />
        <Kpi label="High risk" value={risky.length} sub="Score ≥ 60" tone="alarm" icon="alert" />
        <Kpi label="MFA gaps" value={users.filter((u) => !u.mfaEnabled).length} sub="No second factor" tone="warn" icon="lock" />
        <Kpi label="Failed sign-ins" value={users.flatMap((u) => u.signIns).filter((s) => s.result !== "success").length} sub="Last 48 hours" icon="x-circle" />
        <Kpi label="Impossible travel" value={users.flatMap((u) => u.signIns).filter((s) => s.reason.toLowerCase().includes("impossible")).length} sub="Geo anomaly" tone="alarm" icon="globe" />
        <Kpi label="Disabled" value={users.filter((u) => u.status === "disabled").length} sub="Access removed" tone="good" icon="shield" />
      </div>

      <div className="split-wide">
        <div className="panel">
          <div className="filter-bar" style={{ border: 0, borderBottom: "1px solid var(--line)", borderRadius: 0 }}>
            <Search value={search} onChange={setSearch} placeholder={tab === "users" ? "Search name, email, department…" : "Search user, app, IP, geo…"} className="grow" />
            {tab === "users" ? (
              <>
                <select className="select sm" value={risk} onChange={(e) => setRisk(e.target.value)} style={{ width: 125 }}>
                  <option value="all">All risk</option>
                  <option value="high">High risk</option>
                  <option value="privileged">Privileged</option>
                </select>
                <select className="select sm" value={mfa} onChange={(e) => setMfa(e.target.value)} style={{ width: 125 }}>
                  <option value="all">All MFA</option>
                  <option value="enabled">MFA enabled</option>
                  <option value="missing">MFA missing</option>
                </select>
              </>
            ) : (
              <select className="select sm" value={signinResult} onChange={(e) => setSigninResult(e.target.value)} style={{ width: 125 }}>
                <option value="all">All results</option>
                <option value="success">Success</option>
                <option value="failure">Failure</option>
                <option value="blocked">Blocked</option>
              </select>
            )}
          </div>
          <TabBar tabs={[{ id: "users", label: "Users", count: users.length }, { id: "signins", label: "Sign-ins", count: signIns.length }]} active={tab} onChange={setTab} />
          <div style={{ padding: 14 }}>
            {tab === "users" ? (
              <div className="table-wrap">
                <table className="data">
                  <thead><tr><th>User</th><th>Department</th><th>Title</th><th>MFA</th><th>Risk</th><th>Last sign-in</th><th>Status</th></tr></thead>
                  <tbody>
                    {filteredUsers.slice(usersPager.start, usersPager.end).map((user) => (
                      <tr key={user.id} className="clickable" onClick={() => setSelectedId(user.id)}>
                        <td><div className="row" style={{ gap: 7 }}><span className="mini-avatar">{user.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span><div><div className="table-title">{user.name}</div><div className="mono tiny faint">{user.id} · {user.email}</div></div></div></td>
                        <td className="mono-cell">{user.department}<div className="tiny faint">{user.siteName}</div></td>
                        <td className="mono-cell">{user.title}{user.privileged ? <Badge tone="warn" size="tiny">ADMIN</Badge> : null}</td>
                        <td><Badge tone={user.mfaEnabled ? "ok" : "danger"} icon="lock">{user.mfaEnabled ? user.mfaMethod : "MISSING"}</Badge></td>
                        <td style={{ width: 100 }}><RiskBar score={user.riskScore} /></td>
                        <td className="mono-cell"><SimTime iso={user.lastLogin} /></td>
                        <td><Badge tone={user.status === "active" ? "ok" : "danger"}>{user.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredUsers.length === 0 ? <EmptyState icon="users" title="No identities match" sub="Clear the search or risk filter." /> : null}
                <div className="table-footer">
                  <span>{filteredUsers.length} identities · showing {filteredUsers.length === 0 ? 0 : usersPager.start + 1}–{usersPager.end}</span>
                  <Pagination page={usersPager.page} pages={usersPager.pages} onPage={usersPager.setPage} />
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data compact">
                  <thead><tr><th>Time</th><th>User</th><th>Application</th><th>IP / geo</th><th>MFA</th><th>Risk</th><th>Result</th></tr></thead>
                  <tbody>
                    {signIns.slice(signinsPager.start, signinsPager.end).map((signIn) => (
                      <tr key={signIn.id} className="clickable" onClick={() => setSelectedId(signIn.user.id)}>
                        <td className="mono-cell nowrap">{formatDateTime(signIn.timestamp)}</td>
                        <td className="mono-cell">{signIn.userName}</td>
                        <td className="small">{signIn.application}</td>
                        <td className="mono-cell">{signIn.ip}<div className="tiny faint">{signIn.geo}</div></td>
                        <td><Badge>{signIn.mfa}</Badge></td>
                        <td><Badge tone={signIn.risk === "high" ? "danger" : signIn.risk === "medium" ? "warn" : "ok"}>{signIn.risk}</Badge></td>
                        <td><Badge tone={signIn.result === "success" ? "ok" : "danger"}>{signIn.result}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {signIns.length === 0 ? <EmptyState icon="fingerprint" title="No sign-ins match" sub="Clear the search or result filter." /> : null}
                <div className="table-footer">
                  <span>{signIns.length} sign-ins · showing {signIns.length === 0 ? 0 : signinsPager.start + 1}–{signinsPager.end}</span>
                  <Pagination page={signinsPager.page} pages={signinsPager.pages} onPage={signinsPager.setPage} />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="stack">
          <Panel title="Risky identities" sub="Review before the queue" icon="alert" flush>
            <div style={{ padding: 8 }}>
              {risky.slice(0, 6).map((user) => (
                <button key={user.id} className="saved-view" onClick={() => setSelectedId(user.id)}>
                  <span className={`status-dot ${user.riskScore > 80 ? "malicious" : "isolated"}`} />
                  <span className="truncate">{user.name}</span>
                  <span className="count">{user.riskScore}</span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel title="MFA coverage" icon="lock">
            <div className="row between" style={{ marginBottom: 5 }}><span className="small faint">Enrolled</span><span className="mono small">{users.filter((u) => u.mfaEnabled).length}/{users.length}</span></div>
            <div className="progress"><span style={{ width: `${(users.filter((u) => u.mfaEnabled).length / users.length) * 100}%` }} /></div>
            <div className="divider" />
            <div className="row between"><span className="small faint">FIDO2</span><span className="mono small">{users.filter((u) => u.mfaMethod === "FIDO2").length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">Push / OTP / SMS</span><span className="mono small">{users.filter((u) => ["Push", "OTP", "SMS"].includes(u.mfaMethod)).length}</span></div>
            <div className="row between" style={{ marginTop: 5 }}><span className="small faint">No MFA</span><span className="mono small text-danger">{users.filter((u) => !u.mfaEnabled).length}</span></div>
          </Panel>
          <Panel title="Identity signals" icon="fingerprint">
            <ul className="bullet-list">
              <li>Impossible travel is a signal, not proof. Check the device and MFA method.</li>
              <li>MFA fatigue usually ends with one approval from a new device.</li>
              <li>Post-auth mailbox rules are a BEC fingerprint.</li>
              <li>Cloud keys do not need MFA; source ASN matters.</li>
            </ul>
          </Panel>
        </div>
      </div>

      <Drawer
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? "Identity"}
        subtitle={selected ? <><Badge tone={selected.status === "active" ? "ok" : "danger"}>{selected.status}</Badge>{selected.privileged ? <Badge tone="warn">Privileged</Badge> : null}<Badge>{selected.department}</Badge><span className="mono">{selected.id}</span></> : null}
        footer={selected ? <><Btn icon="refresh" onClick={() => resetUser(selected.id)}>Reset password</Btn><Btn icon="lock" onClick={() => revokeSessions(selected.id)}>Revoke sessions</Btn><Btn variant="danger" icon="shield" onClick={() => disableUser(selected.id)} disabled={selected.status === "disabled"}>{selected.status === "disabled" ? "Disabled" : "Disable account"}</Btn></> : null}
      >
        {selected ? (
          <div className="stack">
            <div className="row between">
              <div className="row" style={{ gap: 10 }}>
                <span className="avatar" style={{ width: 40, height: 40 }}>{selected.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}</span>
                <div><div className="strong">{selected.name}</div><div className="mono tiny faint">{selected.email}</div></div>
              </div>
              <div className="right"><div className="mono tiny faint">RISK</div><span className="score-big" style={{ fontSize: 22, color: selected.riskScore > 75 ? "var(--danger)" : "var(--warn)" }}>{selected.riskScore}</span></div>
            </div>
            <KV rows={[
              { k: "Title", v: selected.title },
              { k: "Department", v: selected.department },
              { k: "Site", v: selected.siteName },
              { k: "Manager", v: selected.manager },
              { k: "MFA", v: selected.mfaEnabled ? selected.mfaMethod : "Not enrolled" },
              { k: "Privileged", v: selected.privileged ? "Yes" : "No" },
              { k: "Last login", v: formatDateTime(selected.lastLogin) },
            ]} />
            <div className="row wrap">{selected.tags.map((tag) => <Badge key={tag} tone="accent">{tag}</Badge>)}</div>
            <div className="section-title">Recent sign-ins</div>
            <div className="stack-sm">
              {selected.signIns.slice(0, 8).map((signIn) => (
                <div key={signIn.id} style={{ padding: "7px 9px", border: "1px solid var(--line)", borderRadius: 6 }}>
                  <div className="row between"><span className="small">{signIn.application}</span><Badge tone={signIn.result === "success" ? "ok" : "danger"} size="tiny">{signIn.result}</Badge></div>
                  <div className="mono tiny faint" style={{ marginTop: 3 }}>{formatDateTime(signIn.timestamp)} · {signIn.ip} · {signIn.geo}</div>
                  <div className="tiny" style={{ marginTop: 2, color: signIn.risk === "high" ? "var(--warn)" : "var(--muted)" }}>{signIn.reason} · {signIn.device}</div>
                </div>
              ))}
            </div>
            {selected.riskScore > 70 ? <InfoBox tone="warn" icon="alert">High-risk identity. Review the mailbox, cloud sessions, and recent authentication methods before resetting.</InfoBox> : null}
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
