"use client";

import type { ReactNode } from "react";

/* -------------------------------------------------------------------------- */
/*  Sparkline                                                                 */
/* -------------------------------------------------------------------------- */

export function Sparkline({
  data,
  color = "var(--accent)",
  width = 86,
  height = 26,
  fill = true,
  strokeWidth = 1.4,
}: {
  data: number[];
  color?: string;
  width?: number;
  height?: number;
  fill?: boolean;
  strokeWidth?: number;
}) {
  if (data.length < 2) return null;
  const max = Math.max(1, ...data);
  const min = Math.min(0, ...data);
  const span = Math.max(1, max - min);
  const pts = data.map((value, index) => {
    const x = (index / (data.length - 1)) * width;
    const y = height - 2 - ((value - min) / span) * (height - 4);
    return [x, y] as const;
  });
  const line = pts.map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="sparkline">
      {fill ? <path d={area} fill={color} opacity="0.09" /> : null}
      <path d={line} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Area chart                                                                */
/* -------------------------------------------------------------------------- */

export interface AreaSeries {
  label: string;
  color: string;
  points: number[];
}

export function AreaChart({
  series,
  labels,
  height = 170,
  yTicks = 4,
  valueSuffix = "",
}: {
  series: AreaSeries[];
  labels: string[];
  height?: number;
  yTicks?: number;
  valueSuffix?: string;
}) {
  const W = 720;
  const H = height;
  const pad = { left: 34, right: 12, top: 14, bottom: 26 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const count = Math.max(2, series[0]?.points.length ?? 2);

  const x = (index: number) => pad.left + (index / (count - 1)) * innerW;
  const y = (value: number) => pad.top + innerH - (value / max) * innerH;

  const gridValues = Array.from({ length: yTicks + 1 }, (_, i) => Math.round((max / yTicks) * i));
  const labelIndices = [0, Math.floor((count - 1) / 2), count - 1];

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Time series chart">
        <defs>
          {series.map((s, index) => (
            <linearGradient key={s.label} id={`area-${index}-${s.label.replace(/\W/g, "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.01" />
            </linearGradient>
          ))}
        </defs>
        {gridValues.map((value) => (
          <g key={value}>
            <line x1={pad.left} x2={W - pad.right} y1={y(value)} y2={y(value)} stroke="var(--line)" strokeWidth="0.7" strokeDasharray="3 5" />
            <text x={pad.left - 8} y={y(value) + 3} textAnchor="end" fontSize="7.5" fill="var(--faint)" fontFamily="var(--mono)">
              {value}{valueSuffix}
            </text>
          </g>
        ))}
        {series.map((s, index) => {
          const line = s.points
            .map((value, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(value).toFixed(1)}`)
            .join(" ");
          const area = `${line} L${x(count - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
          return (
            <g key={s.label}>
              <path d={area} fill={`url(#area-${index}-${s.label.replace(/\W/g, "")})`} />
              <path d={line} fill="none" stroke={s.color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
              {s.points.map((value, i) => (
                <circle key={i} cx={x(i)} cy={y(value)} r="1.7" fill="var(--surface)" stroke={s.color} strokeWidth="1" opacity={i === s.points.length - 1 ? 1 : 0}>
                  <title>{`${labels[i] ?? i} · ${s.label}: ${value}${valueSuffix}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
        {labelIndices.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === count - 1 ? "end" : "middle"} fontSize="7.5" fill="var(--faint)" fontFamily="var(--mono)">
            {labels[i] ?? ""}
          </text>
        ))}
      </svg>
      <div className="chart-legend" style={{ marginTop: 4 }}>
        {series.map((s) => (
          <span key={s.label}>
            <span className="legend-dot" style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Severity bars                                                             */
/* -------------------------------------------------------------------------- */

export function StackedBars({
  data,
  colors,
  height = 110,
  showLabels = true,
}: {
  data: Array<{ label: string; values: number[] }>;
  colors: string[];
  height?: number;
  showLabels?: boolean;
}) {
  const max = Math.max(1, ...data.map((d) => d.values.reduce((a, b) => a + b, 0)));
  return (
    <div>
      <div className="histogram" style={{ height }}>
        {data.map((bucket, bucketIndex) => {
          const total = bucket.values.reduce((a, b) => a + b, 0);
          return (
            <div key={`${bucket.label}-${bucketIndex}`} className="hist-bar" title={`${bucket.label} · ${total} events`}>
              {bucket.values.map((value, index) => (
                <div
                  key={index}
                  className="hist-seg"
                  style={{
                    height: `${(value / max) * 100}%`,
                    background: colors[index],
                    opacity: index === 0 ? 0.65 : 0.9,
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>
      {showLabels ? (
        <div className="row between" style={{ marginTop: 5, fontSize: 8, color: "var(--faint)", fontFamily: "var(--mono)" }}>
          <span>{data[0]?.label}</span>
          <span>{data[Math.floor(data.length / 2)]?.label}</span>
          <span>{data[data.length - 1]?.label}</span>
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Donut                                                                     */
/* -------------------------------------------------------------------------- */

export function Donut({
  segments,
  size = 132,
  thickness = 11,
  center,
  centerSub,
  legend = true,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  size?: number;
  thickness?: number;
  center?: ReactNode;
  centerSub?: string;
  legend?: boolean;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} role="img" aria-label="Distribution chart">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(126,180,200,0.09)" strokeWidth={thickness} />
          {segments.map((segment) => {
            const fraction = total > 0 ? segment.value / total : 0;
            const length = fraction * c;
            const circle = (
              <circle
                key={segment.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={segment.color}
                strokeWidth={thickness}
                strokeDasharray={`${Math.max(0, length - 2)} ${c - Math.max(0, length - 2)}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
                opacity="0.9"
              >
                <title>{`${segment.label}: ${segment.value}`}</title>
              </circle>
            );
            offset += length;
            return circle;
          })}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", textAlign: "center" }}>
          <div>
            <div style={{ fontFamily: "var(--mono)", fontSize: 20, fontWeight: 650, color: "var(--text-strong)", letterSpacing: "-0.03em", lineHeight: 1 }}>{center ?? total}</div>
            {centerSub ? <div style={{ fontFamily: "var(--mono)", fontSize: 7, color: "var(--faint)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 4 }}>{centerSub}</div> : null}
          </div>
        </div>
      </div>
      {legend ? (
        <div className="stack-sm" style={{ flex: 1, minWidth: 100 }}>
          {segments.map((segment) => (
            <div key={segment.label} className="row between" style={{ fontSize: 10 }}>
              <span className="row" style={{ gap: 6, color: "var(--muted)" }}>
                <span className="legend-dot" style={{ background: segment.color }} />
                {segment.label}
              </span>
              <span className="mono" style={{ color: "var(--text)", fontSize: 10 }}>{segment.value}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Radial score                                                              */
/* -------------------------------------------------------------------------- */

export function RadialScore({
  value,
  size = 86,
  thickness = 7,
  color = "var(--accent)",
  label,
  sub,
}: {
  value: number;
  size?: number;
  thickness?: number;
  color?: string;
  label?: string;
  sub?: string;
}) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, value)) / 100) * c;
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(126,180,200,0.1)" strokeWidth={thickness} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={thickness} strokeDasharray={`${filled} ${c - filled}`} strokeLinecap="round" />
      </svg>
      <div className="score-ring-label">
        <span className="score-ring-value" style={{ fontSize: size > 110 ? 24 : size > 90 ? 20 : size > 78 ? 17 : 15 }}>{label ?? Math.round(value)}</span>
        {sub ? <span className="score-ring-sub">{sub}</span> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Heat grid                                                                 */
/* -------------------------------------------------------------------------- */

export function HeatGrid({
  values,
  columns = 10,
  max,
}: {
  values: number[];
  columns?: number;
  max?: number;
}) {
  const ceiling = Math.max(1, max ?? Math.max(...values));
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${columns}, 1fr)`, gap: 3 }}>
      {values.map((value, index) => {
        const intensity = Math.ceil((value / ceiling) * 4);
        return (
          <div
            key={index}
            className={`heat-cell ${intensity > 0 ? `l${intensity}` : ""}`}
            title={`${value} events`}
          />
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Mini bar row                                                              */
/* -------------------------------------------------------------------------- */

export function MiniBarRow({
  items,
  max,
  color = "var(--accent)",
}: {
  items: Array<{ label: string; value: number; sub?: string }>;
  max?: number;
  color?: string;
}) {
  const ceiling = Math.max(1, max ?? Math.max(...items.map((i) => i.value)));
  return (
    <div className="stack-sm">
      {items.map((item) => (
        <div key={item.label}>
          <div className="row between" style={{ marginBottom: 3, fontSize: 10 }}>
            <span className="truncate" style={{ color: "var(--muted)" }}>{item.label}</span>
            <span className="mono" style={{ color: "var(--text)", fontSize: 9.5 }}>{item.value}{item.sub ? ` ${item.sub}` : ""}</span>
          </div>
          <div className="progress thin">
            <span style={{ width: `${(item.value / ceiling) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Skill radar                                                               */
/* -------------------------------------------------------------------------- */

export function SkillRadar({
  items,
  size = 240,
  color = "var(--accent)",
  targetColor = "var(--line-strong)",
}: {
  items: Array<{ label: string; value: number }>;
  size?: number;
  color?: string;
  targetColor?: string;
}) {
  const count = items.length;
  if (count < 3) return null;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 38;
  const angleFor = (index: number) => (Math.PI * 2 * index) / count - Math.PI / 2;
  const pointFor = (index: number, ratio: number) => {
    const angle = angleFor(index);
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio] as const;
  };
  const polygon = (ratio: number) =>
    items.map((_, index) => pointFor(index, ratio).map((value) => value.toFixed(1)).join(",")).join(" ");
  const dataPoints = items.map((item, index) => {
    const ratio = Math.max(0.04, Math.min(1, item.value / 100));
    return pointFor(index, ratio);
  });
  const dataPolygon = dataPoints.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const labelPoint = (index: number) => {
    const angle = angleFor(index);
    const lx = cx + Math.cos(angle) * (radius + 22);
    const ly = cy + Math.sin(angle) * (radius + 22);
    const anchor: "middle" | "start" | "end" = Math.abs(Math.cos(angle)) < 0.3 ? "middle" : Math.cos(angle) > 0 ? "start" : "end";
    return { lx, ly, anchor };
  };

  return (
    <svg width="100%" height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Skill coverage radar">
      {[0.25, 0.5, 0.75, 1].map((ratio) => (
        <polygon
          key={ratio}
          points={polygon(ratio)}
          fill="none"
          stroke={ratio === 1 ? targetColor : "var(--line)"}
          strokeWidth={ratio === 1 ? 1.1 : 0.7}
          opacity={ratio === 1 ? 0.9 : 0.55}
        />
      ))}
      {items.map((item, index) => {
        const [x, y] = pointFor(index, 1);
        return <line key={item.label} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--line)" strokeWidth={0.7} opacity={0.5} />;
      })}
      <polygon points={dataPolygon} fill={color} fillOpacity={0.16} stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      {dataPoints.map(([x, y], index) => (
        <circle key={`dot-${items[index].label}`} cx={x} cy={y} r={2.4} fill={color} />
      ))}
      {items.map((item, index) => {
        const { lx, ly, anchor } = labelPoint(index);
        return (
          <text
            key={`label-${item.label}`}
            x={lx}
            y={ly}
            textAnchor={anchor}
            dominantBaseline="middle"
            fill="var(--faint)"
            fontSize={8.5}
            fontFamily="var(--mono)"
          >
            {item.label}
          </text>
        );
      })}
    </svg>
  );
}
