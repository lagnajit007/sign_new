"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import type { LandingPreview } from "@/lib/landing-preview";
import { Avatar } from "@/components/app/avatar";
import { Flame } from "@/components/art/flame";
import { BASE, BONES, POSES } from "@/components/art/hand-poses";
import { BlurSwap, EASE_OUT, RollingNumber, SPRING, useBeats, useInViewOnce } from "@/components/motion";
import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

/**
 * Bento: one hero tile (feedback, with a short loop) and four supporting tiles
 * of different kinds: an object (streak), a stat (36), a component
 * (leaderboard) and a diagram (privacy). One frame for all tiles; copy is a
 * run-in line outside the picture. Each supporting tile does one small thing
 * once, as it arrives.
 */

function Tile({
  lead,
  rest,
  className,
  pictureClassName,
  delay = 0,
  children,
}: {
  lead: string;
  rest: string;
  className?: string;
  pictureClassName?: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <Reveal delay={delay} className={cn("flex", className)}>
      <article className="flex w-full flex-col overflow-hidden rounded-[var(--mk-r-4)] bg-[var(--mk-tile)]">
        <div className={cn("relative flex-1", pictureClassName)}>{children}</div>
        <p className="px-7 pb-7 pt-5 text-[17px] leading-snug text-fg-subtle sm:px-8 sm:pb-8">
          <strong className="font-semibold text-fg">{lead}</strong> {rest}
        </p>
      </article>
    </Reveal>
  );
}

const MINI = [
  ["ready", 900],
  ["points", 1300],
  ["read", 1500],
  ["correct", 2200],
] as const;
const ORDER = [0, 1, 5, 9, 13, 17, 2, 6, 10, 14, 18, 3, 7, 11, 15, 19, 4, 8, 12, 16, 20];
const DELAY = Object.fromEntries(ORDER.map((p, k) => [p, k * 0.04]));

/** Hero tile: the camera panel hung from the top-right corner, playing a short read. */
/** The live-feedback mini scene: a hand is read, then marked correct. Shared with the About page. */
export function FeedbackDemo() {
  const root = useRef<HTMLDivElement>(null);
  const active = useInView(root, { margin: "-15% 0px" });
  const { beat, reduce } = useBeats(MINI, active, "correct");
  const pts = [...BASE, ...POSES.L];
  const on = beat !== "ready";
  const read = beat === "read" || beat === "correct";
  const ok = beat === "correct";
  return (
    <div
      ref={root}
      aria-hidden
      className="absolute inset-x-7 bottom-0 top-7 overflow-hidden rounded-t-[var(--mk-r-3)] bg-[#121019] shadow-[var(--mk-shadow-window)] sm:inset-x-10 sm:top-10"
    >
      <div aria-hidden className="absolute inset-0" style={{ background: "var(--mk-camera)" }} />
      <svg viewBox="0 0 100 100" className="absolute inset-x-0 top-[6%] mx-auto h-[62%] w-auto">
        {BONES.map(([a, b], k) => (
          <motion.line
            key={k}
            x1={pts[a][0]}
            y1={pts[a][1]}
            x2={pts[b][0]}
            y2={pts[b][1]}
            initial={false}
            animate={{ pathLength: on || reduce ? 1 : 0, opacity: on || reduce ? 1 : 0 }}
            transition={{ pathLength: { duration: 0.5, delay: on ? 0.45 + k * 0.018 : 0, ease: EASE_OUT }, opacity: { duration: 0.25, delay: on ? 0.4 : 0 } }}
            stroke={ok ? "rgb(110 231 183 / 0.7)" : "rgb(196 181 253 / 0.6)"}
            style={{ transition: "stroke 400ms" }}
            strokeWidth={0.55}
            strokeLinecap="round"
          />
        ))}
        {pts.map(([x, y], k) => (
          <motion.circle
            key={k}
            cx={x}
            cy={y}
            r={k === 8 ? 1.7 : k === 0 ? 1.4 : 1.05}
            initial={false}
            animate={{ opacity: on || reduce ? 1 : 0, scale: on || reduce ? 1 : 0.4 }}
            transition={{ opacity: { duration: 0.25, delay: on ? DELAY[k] : 0 }, scale: { ...SPRING, delay: on ? DELAY[k] : 0 } }}
            fill={ok ? "#d1fae5" : k === 8 ? "#a78bfa" : "#e4dcff"}
            style={{ transition: "fill 400ms", transformBox: "fill-box", transformOrigin: "center" }}
          />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-[12%] flex justify-center">
      <motion.div
        layout={!reduce}
        transition={SPRING}
        className="flex h-10 items-center gap-3 rounded-full bg-white/92 px-4 text-[14px] shadow-[0_0_0_1px_rgb(255_255_255/0.5),0_12px_32px_-12px_rgb(10_6_30/0.7)] backdrop-blur-md"
      >
        <BlurSwap swapKey={read ? "read" : "wait"} className="gap-3">
          {read ? (
            <>
              <span className="font-semibold text-fg">L</span>
              <span className="flex items-baseline text-fg-muted">
                <RollingNumber value="94" play={read} />%
              </span>
            </>
          ) : (
            <span className="text-fg-muted">{on ? "Reading your hand…" : "Show your hand"}</span>
          )}
        </BlurSwap>
        {ok && (
          <motion.span
            className="inline-flex items-center gap-1 font-medium text-emerald-700"
            initial={{ opacity: 0, x: -6, filter: "blur(4px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <Check className="size-3.5" strokeWidth={2.6} /> Correct
          </motion.span>
        )}
      </motion.div>
      </div>
    </div>
  );
}

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

function StreakObject() {
  const [ref, inView] = useInViewOnce<HTMLDivElement>();
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className="flex w-full flex-col items-center gap-4 px-5" aria-hidden>
      <Flame size={52} animated={false} />
      {/* Seven equal columns: the dots shrink to fit a narrow tile and stop at 32px. */}
      <div className="grid w-full max-w-[260px] grid-cols-7 gap-1 sm:gap-1.5">
        {WEEK.map((d, i) => {
          const done = i < 4;
          const today = i === 4;
          const lit = done || today;
          return (
            <span key={i} className="relative mx-auto grid aspect-square w-full max-w-8 place-items-center">
              <span className="absolute inset-0 rounded-full bg-white shadow-[inset_0_0_0_1px_var(--sj-line)]" />
              {lit && (
                <motion.span
                  className={cn("absolute inset-0 rounded-full", today ? "bg-[#5b35f0] shadow-[0_6px_14px_-6px_rgb(91_53_240/0.6)]" : "bg-[#e9e3ff]")}
                  initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                  animate={inView || reduce ? { scale: 1, opacity: 1 } : { scale: 0.4, opacity: 0 }}
                  transition={{ ...SPRING, stiffness: 320, damping: 22, delay: 0.25 + i * 0.12 }}
                />
              )}
              <span className={cn("relative text-[11px] font-medium", today ? "text-white" : done ? "text-[#5b35f0]" : "text-fg-subtle")}>{d}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function PrivacyDiagram() {
  const [ref, inView] = useInViewOnce<HTMLOListElement>();
  const reduce = useReducedMotion();
  return (
    <ol ref={ref} className="flex w-full max-w-lg flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-0" aria-label="What leaves your device">
      <li className="rounded-[var(--mk-r-3)] bg-white px-5 py-4 shadow-[var(--mk-shadow-window)]">
        <span className="block text-[15px] font-medium text-fg">Your browser</span>
        <span className="text-[13px] text-fg-subtle">Camera and tracking</span>
      </li>
      <li className="flex flex-1 flex-row items-center gap-3 px-5 text-[12px] text-fg-subtle sm:flex-col sm:gap-0 sm:px-3">
        <span className="order-2 tabular-nums sm:order-none sm:mb-1.5">42 numbers</span>
        <span aria-hidden className="relative h-6 w-px border-l border-dashed border-[#c9bcff] sm:h-px sm:w-full sm:border-l-0 sm:border-t">
          {/* One dot travels once: the only thing that leaves the device. */}
          <motion.span
            className="absolute left-[-3px] top-[-3px] size-[7px] rounded-full bg-brand max-sm:left-[-3px] sm:top-[-3px]"
            initial={reduce ? false : { left: "0%", top: "-3px", opacity: 0 }}
            animate={inView || reduce ? { left: "calc(100% - 4px)", opacity: 1 } : {}}
            transition={{ duration: 1.4, delay: 0.4, ease: EASE_OUT }}
          />
        </span>
      </li>
      <li className="rounded-[var(--mk-r-3)] bg-white px-5 py-4 shadow-[var(--mk-shadow-window)]">
        <span className="block text-[15px] font-medium text-fg">Sanjog</span>
        <span className="text-[13px] text-fg-subtle">Checks and saves</span>
      </li>
    </ol>
  );
}

const CHIPS = ["A", "B", "C", "L", "Y", "1", "2", "9"];

function StatRoll() {
  const [ref, inView] = useInViewOnce<HTMLDivElement>();
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className="flex flex-col gap-4">
      <div className="flex items-baseline whitespace-nowrap text-[104px] font-semibold leading-none tracking-[-0.05em] text-fg">
        <RollingNumber value="36" play={inView} delay={0.2} />
        <span className="ml-3 text-[22px] font-medium tracking-[-0.01em] text-fg-subtle">signs</span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {CHIPS.map((c, i) => (
          <motion.span
            key={c}
            className="grid size-7 place-items-center rounded-[7px] bg-white text-[12px] font-medium text-fg-muted shadow-[0_0_0_1px_rgb(21_23_28/0.06)]"
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={inView || reduce ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.4, delay: 0.6 + i * 0.05, ease: EASE_OUT }}
          >
            {c}
          </motion.span>
        ))}
      </div>
    </div>
  );
}

export default function Features({ leaders }: { leaders: LandingPreview["leaders"] | null }) {
  return (
    <section id="features" className="mk-section scroll-mt-20" aria-labelledby="features-heading">
      <div className="px-4 sm:px-10 lg:px-14">
        <Reveal>
          <h2 id="features-heading" className="mk-runin max-w-[26ch]">
            <strong>What you practise with.</strong> 36 signs, checked live, with your progress saved.
          </h2>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-6">
          <Tile
            className="md:col-span-4 md:row-span-2"
            pictureClassName="min-h-[340px] md:min-h-[440px]"
            lead="Live feedback."
            rest="Hold a letter and see what Sanjog reads, with a confidence score."
          >
            <FeedbackDemo />
          </Tile>

          <Tile
            className="md:col-span-2"
            pictureClassName="flex min-h-[188px] items-center justify-center pt-6"
            delay={0.1}
            lead="Daily streak."
            rest="Practise on consecutive days and the count goes up."
          >
            <StreakObject />
          </Tile>

          <Tile
            className="md:col-span-2"
            pictureClassName="flex min-h-[188px] items-center px-7 pt-8 sm:px-8"
            delay={0.2}
            lead="36 signs."
            rest="All 26 letters and the numbers 0 to 9."
          >
            <StatRoll />
          </Tile>

          <Tile
            className="md:col-span-2"
            pictureClassName="flex min-h-[180px] items-center px-7 pt-7 sm:px-8"
            delay={0.1}
            lead="Weekly leaderboard."
            rest="See where you rank, or hide yourself in settings."
          >
            {leaders && leaders.length > 0 ? (
              <ol className="w-full rounded-[var(--mk-r-3)] bg-white px-4 py-2 shadow-[var(--mk-shadow-window)]" aria-hidden>
                {leaders.slice(0, 3).map((u, i, top) => (
                  <li key={u.id} className="py-2 text-[14px]">
                    <div className="flex items-center gap-3">
                      <span className="w-3 text-fg-subtle tabular-nums">{i + 1}</span>
                      <Avatar name={u.name} avatarId={u.avatarId} size={24} />
                      <span className="min-w-0 flex-1 truncate text-fg">{u.name.split(" ")[0]}</span>
                      <span className="text-fg-muted tabular-nums">{u.xp.toLocaleString("en-US")}</span>
                    </div>
                    {/* XP relative to first place: one thin bar per row, the leader in violet. */}
                    <div className="ml-[52px] mt-1.5 h-1 overflow-hidden rounded-full bg-[#f1eff6]">
                      <div className={i === 0 ? "h-full rounded-full bg-[#7c5cff]" : "h-full rounded-full bg-[#d6ccff]"} style={{ width: `${Math.round((u.xp / top[0].xp) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-[15px] text-fg-subtle">No one on the board yet this week.</p>
            )}
          </Tile>

          <Tile
            className="md:col-span-4"
            pictureClassName="flex min-h-[180px] items-center justify-center px-7 pt-7 sm:px-10"
            delay={0.2}
            lead="Video stays on your device."
            rest="Only 42 numbers describing your hand shape are sent, to check the sign."
          >
            <PrivacyDiagram />
          </Tile>
        </div>
      </div>
    </section>
  );
}
