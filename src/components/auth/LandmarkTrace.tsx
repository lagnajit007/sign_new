"use client";

import { motion, useReducedMotion } from "motion/react";
import { BASE, BONES, POSES } from "@/components/art/hand-poses";

// Wrist first, then knuckles, then out to the fingertips: how the tracker finds a hand.
const ORDER = [0, 1, 5, 9, 13, 17, 2, 6, 10, 14, 18, 3, 7, 11, 15, 19, 4, 8, 12, 16, 20];
const DELAY = Object.fromEntries(ORDER.map((p, k) => [p, 0.35 + k * 0.05]));

/**
 * Sanjog's 21-point hand skeleton drawn over the photographed hand: the points
 * are found one by one, the bones draw in, then it holds. Static for reduced motion.
 */
export function LandmarkTrace({
  sign = "L",
  points,
  viewBox = "0 0 100 100",
  scale = 1,
  className,
  style,
}: {
  sign?: string;
  /** 21 points in the coordinate space of `viewBox` (e.g. a photo's pixels). Defaults to the drawn pose for `sign`. */
  points?: [number, number][];
  viewBox?: string;
  /** Multiplies stroke and dot sizes, for viewBoxes larger than 100 units. */
  scale?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const reduce = useReducedMotion();
  const pts = points ?? [...BASE, ...(POSES[sign] ?? POSES.L)];
  return (
    <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden className={className} style={style}>
      {BONES.map(([a, b], k) => (
        <motion.line
          key={k}
          x1={pts[a][0]}
          y1={pts[a][1]}
          x2={pts[b][0]}
          y2={pts[b][1]}
          stroke="#c4b5fd"
          strokeOpacity={0.7}
          strokeWidth={0.45 * scale}
          strokeLinecap="round"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.4 + k * 0.025, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
      {pts.map(([x, y], k) => (
        <motion.circle
          key={k}
          cx={x}
          cy={y}
          r={(k === 0 ? 1.1 : 0.85) * scale}
          fill={k % 4 === 0 ? "#ffffff" : "#ddd6fe"}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={reduce ? false : { opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 22, delay: DELAY[k] }}
        />
      ))}
    </svg>
  );
}
