"use client";

import { motion, useReducedMotion } from "motion/react";
import { BASE, BONES, POSES } from "@/components/art/hand-poses";

// Wrist first, then out to the fingertips: how the tracker finds a hand.
const ORDER = [0, 1, 5, 9, 13, 17, 2, 6, 10, 14, 18, 3, 7, 11, 15, 19, 4, 8, 12, 16, 20];
const DELAY = Object.fromEntries(ORDER.map((p, k) => [p, 0.2 + k * 0.04]));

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
          stroke="#d4d4d8"
          strokeWidth={0.35}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={view}
          transition={{ duration: 0.5, delay: 1 + k * 0.02, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
      {pts.map(([x, y], k) => (
        <motion.circle
          key={k}
          cx={x}
          cy={y}
          r={k === 12 ? 1.3 : 0.9}
          fill={k === 12 ? "#7c5cff" : "#a1a1aa"}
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
