"use client";

import { TACTICS, TECHNIQUES } from "@/lib/mitre";

export function AttackCoverage({
  counts,
  rows = 4,
  showHeader = true,
}: {
  counts: Record<string, number>;
  rows?: number;
  showHeader?: boolean;
}) {
  return (
    <div className="attack-matrix">
      {TACTICS.map((tactic) => {
        const techniques = Object.values(TECHNIQUES)
          .filter((technique) => technique.tactic === tactic.id)
          .sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))
          .slice(0, rows);
        return (
          <div className="attack-col" key={tactic.id}>
            {showHeader ? (
              <div className="attack-head" style={{ color: tactic.color }} title={tactic.name}>
                {tactic.short}
              </div>
            ) : null}
            {techniques.map((technique) => {
              const count = counts[technique.id] ?? 0;
              return (
                <div
                  key={technique.id}
                  className={`attack-cell ${count >= 5 ? "hot" : count > 0 ? "covered" : ""}`}
                  title={`${technique.id} · ${technique.name}${count ? ` · ${count} detections` : ""}`}
                >
                  {technique.id}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
