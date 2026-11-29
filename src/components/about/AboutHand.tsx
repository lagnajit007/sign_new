"use client";

import { motion, useReducedMotion } from "motion/react";
import { BASE, BONES, POSES } from "@/components/art/hand-poses";

// Wrist first, then out to the fingertips: how the tracker finds a hand.
const ORDER = [0, 1, 5, 9, 13, 17, 2, 6, 10, 14, 18, 3, 7, 11, 15, 19, 4, 8, 12, 16, 20];
const DELAY = Object.fromEntries(ORDER.map((p, k) => [p, 0.2 + k * 0.04]));
// Outer finger joints and tips: these segments carry the soft violet, the palm stays grey.
const OUTER = new Set([3, 4, 7, 8, 11, 12, 15, 16, 19, 20]);
const TIP = 12;

/**
 * The home page's landmark field (hairline grey, one violet fingertip), drawn
 * in once as it scrolls into view and then held still. Static for reduced motion.
 */
export function AboutHand({ sign = "B", className }: { sign?: keyof typeof POSES; className?: string }) {
  const reduce = useReducedMotion();
  const pts = [...BASE, ...POSES[sign]];
  const view = { once: true, margin: "0px 0px -10% 0px" } as const;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      {BONES.map(([a, b], k) => (
        <motion.line
          key={k}
          x1={pts[a][0]}
          y1={pts[a][1]}
          x2={pts[b][0]}
          y2={pts[b][1]}
          stroke={OUTER.has(b) ? "#cdbfff" : "#dcd9e4"}
          strokeWidth={0.4}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={view}
          transition={{ duration: 0.5, delay: 1 + k * 0.02, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
      {/* A faint halo marks the one violet fingertip. */}
      <motion.circle
        cx={pts[TIP][0]}
        cy={pts[TIP][1]}
        r={3.2}
        fill="#7c5cff"
        fillOpacity={0.12}
        initial={reduce ? false : { opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={view}
        transition={{ duration: 0.6, delay: DELAY[TIP] + 0.2 }}
      />
      {pts.map(([x, y], k) => (
        <motion.circle
          key={k}
          cx={x}
          cy={y}
          r={k === TIP ? 1.35 : k === 0 ? 1 : 0.85}
          fill={k === TIP ? "#7c5cff" : OUTER.has(k) ? "#b8a8f5" : "#b4b1c0"}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={reduce ? false : { opacity: 0, scale: 0.4 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={view}
          transition={{ type: "spring", stiffness: 260, damping: 24, delay: DELAY[k] }}
        />
      ))}
    </svg>
  );
}
