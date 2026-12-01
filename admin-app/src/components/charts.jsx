import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

// Small SVG charts in the console's zinc palette (DESIGN.md: no colour except
// status pills). One series per chart, one axis, thin marks, hover tooltip.

const nice = (max) => {
  if (max <= 0) return 4;
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  const steps = [1, 2, 5, 10].map((m) => m * p);
  const step = steps.find((s) => max / s <= 4) || 10 * p;
  return Math.ceil(max / step) * step;
};

// Vertical bars over time. points: [{ label, value, sub }]
export function BarChart({ points, height = 220, format = (v) => String(v), unit = "", label = "", emptyText = "No data in this range." }) {
  const wrap = useRef(null);
  const [hover, setHover] = useState(null);
  const W = 1000, H = height, padL = 44, padB = 26, padT = 10, padR = 8;
  const max = nice(Math.max(0, ...points.map((p) => p.value)));
  const n = Math.max(1, points.length);
  const slot = (W - padL - padR) / n;
  const bw = Math.max(2, Math.min(40, slot - 2));
  const y = (v) => padT + (H - padT - padB) * (1 - v / (max || 1));
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max];
  const every = Math.ceil(n / 10);
  const total = points.reduce((s, p) => s + p.value, 0);
  return (
    <div ref={wrap} className="relative" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke="#E4E4E7" strokeWidth="1" />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" className="fill-zinc-400" style={{ font: "11px ui-monospace, monospace" }}>{format(t)}</text>
          </g>
        ))}
        {points.map((p, i) => {
          const x = padL + slot * i + (slot - bw) / 2;
          const h = Math.max(0, H - padB - y(p.value));
          return (
            <g key={p.label}>
              {h > 0 && <path d={`M${x},${H - padB} v${-(h - Math.min(4, h))} q0,${-Math.min(4, h)} ${Math.min(4, bw / 2)},${-Math.min(4, h)} h${bw - 2 * Math.min(4, bw / 2)} q${Math.min(4, bw / 2)},0 ${Math.min(4, bw / 2)},${Math.min(4, h)} v${h - Math.min(4, h)} z`}
                className={hover === i ? "fill-brand-700" : "fill-brand-500"} />}
              <rect x={padL + slot * i} y={padT} width={slot} height={H - padT - padB} fill="transparent"
                onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={-1} />
              {i % every === 0 && <text x={padL + slot * i + slot / 2} y={H - 8} textAnchor="middle" className="fill-zinc-500" style={{ font: "11px Inter, system-ui, sans-serif" }}>{p.short || p.label}</text>}
            </g>
          );
        })}
      </svg>
      {!total && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-zinc-500">{emptyText}</div>}
      {hover != null && points[hover] && (
        <div className="pointer-events-none absolute top-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs shadow-sm"
          style={{ left: `clamp(0px, calc(${((padL + slot * hover + slot / 2) / W) * 100}% - 60px), calc(100% - 140px))` }}>
          <div className="text-zinc-500">{points[hover].label}</div>
          <div className="num text-zinc-900">{format(points[hover].value)}{unit && <span className="ml-1 font-sans text-zinc-500">{unit}</span>}</div>
          {points[hover].sub && <div className="text-zinc-500">{points[hover].sub}</div>}
        </div>
      )}
    </div>
  );
}

// Horizontal bars with labels on the left; values in mono on the right.
export function BarList({ items, format = (v) => String(v), empty = "No data in this range." }) {
  const max = Math.max(0, ...items.map((i) => i.value));
  const total = items.reduce((s, i) => s + i.value, 0);
  if (!total) return <p className="py-6 text-center text-sm text-zinc-500">{empty}</p>;
  return (
    <ul className="space-y-2">
      {items.map((it) => (
        <li key={it.key} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm" title={`${typeof it.label === "string" ? it.label : it.key}: ${format(it.value)}`}>
          <span className="truncate text-zinc-700">{it.label}</span>
          <span className="h-2 rounded-sm bg-zinc-100">
            <span className={cn("block h-2 rounded-sm", it.dim ? "bg-zinc-300" : "bg-brand-500")} style={{ width: max ? `${(it.value / max) * 100}%` : 0 }} />
          </span>
          <span className="num w-20 text-right text-zinc-900">{format(it.value)}<span className="ml-1.5 text-zinc-400">{Math.round((it.value / total) * 100)}%</span></span>
        </li>
      ))}
    </ul>
  );
}
