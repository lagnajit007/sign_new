"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { animate, useReducedMotion } from "motion/react";

/**
 * Practice history as an isometric skyline: the last 26 weeks, one bar per
 * day, height = correct signs. Plain SVG with the iso-figure projection
 * (flat faces placed on 3D planes with one matrix each). Same data and the
 * same selection as the 2D heatmap.
 */

const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
const STEP = 17, CELL = 13, MAX_H = 92, WEEKS = 26;
const OX = 129, OY = 108; // framed numerically: content spans 507 × 377, 16 units of margin
const VB_W = 540, VB_H = 409;
const P = (x: number, y: number, z: number) => [(x - y) * C + OX, (x + y) * S - z + OY];
const D = (x: number, y: number, z: number) => [(x - y) * C, (x + y) * S - z];
const plane = (o: number[], u: number[], v: number[]) => {
  const O = P(o[0], o[1], o[2]), U = D(u[0], u[1], u[2]), V = D(v[0], v[1], v[2]);
  return `matrix(${U[0]} ${U[1]} ${V[0]} ${V[1]} ${O[0]} ${O[1]})`;
};
const TOP = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 1, 0]);
const FRONT = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 0, -1]);
const SIDE = (x: number, y: number, z: number) => plane([x, y, z], [0, -1, 0], [0, 0, -1]);

export interface SkylineDay { date: string; count: number }

function levels(counts: number[]): [number, number, number] {
  const nz = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (!nz.length) return [1, 2, 3];
  const q = (p: number) => nz[Math.min(nz.length - 1, Math.floor(p * nz.length))];
  return [q(0.25), q(0.5), q(0.75)];
}

export function Skyline({
  days,
  selectedDate,
  onSelectDate,
  label = "Practice history",
}: {
  days: SkylineDay[];
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
  label?: string;
}) {
  const reduce = useReducedMotion();
  // Last 26 full weeks, Monday first, aligned so the final column ends today.
  const cells = useMemo(() => {
    const last = days.slice(-WEEKS * 7);
    const lastDow = (new Date(`${last[last.length - 1]?.date ?? "2026-01-01"}T00:00:00Z`).getUTCDay() + 6) % 7;
    const pad = 6 - lastDow;
    const span = last.slice(Math.max(0, last.length - (WEEKS * 7 - pad)));
    return span.map((d, i) => {
      const slot = i + (WEEKS * 7 - pad - span.length);
      return { ...d, week: Math.floor(slot / 7), dow: slot % 7 };
    });
  }, [days]);
  const max = Math.max(1, ...cells.map((c) => c.count));
  const th = useMemo(() => levels(cells.map((c) => c.count)), [cells]);
  const level = (n: number) => (n === 0 ? 0 : n <= th[0] ? 1 : n <= th[1] ? 2 : n <= th[2] ? 3 : 4);

  // Bars grow once on mount (reduced motion: full height at once).
  const [grow, setGrow] = useState(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) { setGrow(1); return; }
    const c = animate(0, 1, { duration: 0.9, ease: [0.22, 1, 0.36, 1], onUpdate: setGrow });
    return () => c.stop();
  }, [reduce]);

  const [focus, setFocus] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const active = focus !== null ? cells[focus] : selectedDate ? cells.find((c) => c.date === selectedDate) ?? null : null;

  // Painter's order: farther (smaller x+y) first.
  const order = useMemo(() => cells.map((_, i) => i).sort((a, b) => cells[a].week + cells[a].dow - (cells[b].week + cells[b].dow)), [cells]);

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const i = focus ?? cells.length - 1;
    const moves: Record<string, number> = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 };
    if (e.key in moves) {
      e.preventDefault();
      setFocus(Math.min(cells.length - 1, Math.max(0, i + moves[e.key])));
    } else if ((e.key === "Enter" || e.key === " ") && cells[i]) {
      e.preventDefault();
      onSelectDate?.(cells[i].date);
    }
  };

  const tipPos = active ? P(active.week * STEP + CELL / 2, active.dow * STEP + CELL / 2, (active.count / max) * MAX_H * grow + 6) : null;

  return (
    <div className="skyline relative">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        role="img"
        tabIndex={0}
        aria-label={`${label}: 3D view of the last 26 weeks. Arrow keys move between days, Enter selects a day.`}
        className="mx-auto block h-auto w-full max-w-[760px] rounded-lg"
        onKeyDown={onKey}
        onBlur={() => setFocus(null)}
        onPointerLeave={() => setFocus(null)}
      >
        {/* Ground plate */}
        <g transform={TOP(-8, -8, 0)}>
          <rect className="sky-plate" width={WEEKS * STEP + 12} height={7 * STEP + 12} rx="6" />
        </g>
        {order.map((i) => {
          const c = cells[i];
          const x = c.week * STEP, y = c.dow * STEP;
          const h = c.count ? Math.max(3, (c.count / max) * MAX_H * grow) : 1.5;
          const lv = level(c.count);
          const sel = c.date === selectedDate;
          return (
            <g
              key={c.date}
              data-level={lv}
              className={`sky-bar${sel ? " sel" : ""}${focus === i ? " focus" : ""}`}
              onPointerEnter={() => setFocus(i)}
              onClick={() => onSelectDate?.(c.date)}
            >
              <g transform={SIDE(x + CELL, y + CELL, h)}><rect className="sky-side" width={CELL} height={h} /></g>
              <g transform={FRONT(x, y + CELL, h)}><rect className="sky-front" width={CELL} height={h} /></g>
              <g transform={TOP(x, y, h)}><rect className="sky-top" width={CELL} height={CELL} rx="1.5" /></g>
            </g>
          );
        })}
      </svg>
      {active && tipPos && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-xs shadow-sm"
          style={{ left: `${(tipPos[0] / VB_W) * 100}%`, top: `${(tipPos[1] / VB_H) * 100}%` }}
          role="status"
        >
          <span className="font-medium text-fg tabular-nums">{active.count} correct</span>
          <span className="text-fg-subtle"> · {new Date(`${active.date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })}</span>
        </div>
      )}
    </div>
  );
}
