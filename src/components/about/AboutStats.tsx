"use client";

import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";

/** Four numbers that describe how Sanjog works, each counted up once when it scrolls into view. */
const STATS = [
  { value: 36, suffix: "", label: "Signs", body: "All 26 letters and the numbers 0 to 9." },
  { value: 21, suffix: "", label: "Points on your hand", body: "Tracked in your browser, every frame." },
  { value: 42, suffix: "", label: "Numbers per sign", body: "All that's sent to check a sign. Never video." },
  { value: 70, suffix: "%", label: "Confidence to count", body: "A sign is correct at 70% or higher." },
];

export function AboutStats() {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
      {STATS.map((s) => (
        <li key={s.label} className="border-t border-[var(--mk-rule)] pt-5">
          <p className="text-[clamp(2.5rem,5vw,3.5rem)] font-medium leading-none tracking-[-0.03em] text-fg tabular-nums">
            <AnimatedCounter value={s.value} suffix={s.suffix} animateOnView />
          </p>
          <p className="mt-4 text-[15px] font-medium text-fg">{s.label}</p>
          <p className="mt-1 max-w-[22ch] text-[14px] leading-relaxed text-fg-subtle">{s.body}</p>
        </li>
      ))}
    </ul>
  );
}
