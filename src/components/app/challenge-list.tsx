"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Clock, ListChecks } from "lucide-react";
import { motionTokens } from "@/components/arc/motion-tokens";
import { CatalogIcon } from "@/components/app/catalog-icon";
import { Badge } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

export interface Challenge {
  id: string;
  key: string;
  name: string;
  description: string;
  difficulty: string;
  icon: string;
  color: string;
  rewardXp: number;
  goal: number;
  current: number;
  period: "daily" | "weekly" | "monthly" | "none";
  completed: boolean;
  progress: number;
  completedAt: string | null;
  timeLeftMs: number | null;
}

export function formatTimeLeft(ms: number): string {
  const h = Math.floor(ms / 3_600_000);
  if (h >= 48) return `${Math.floor(h / 24)} days left`;
  if (h >= 1) return `${h}h left`;
  return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
}

const OPEN_KEY = "sanjog.challenges.open";

function readOpen(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY) ?? "{}") as Record<string, boolean>;
  } catch {
    return {};
  }
}

const R = 9;
const CIRCUMFERENCE = 2 * Math.PI * R;

/**
 * A challenge's state at a glance: a dashed ring before you start, a ring that fills to your progress, and a
 * violet disc whose tick draws itself in once it's done.
 */
export function StatusRing({ c }: { c: Pick<Challenge, "name" | "current" | "goal" | "completed" | "progress"> }) {
  const reduce = useReducedMotion();
  const pct = c.completed ? 100 : Math.max(0, Math.min(100, c.progress));
  const instant = { duration: 0 };
  return (
    <span
      role="progressbar"
      aria-label={`${c.name}: ${c.current} of ${c.goal}${c.completed ? ", done" : ""}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="relative grid size-6 shrink-0 place-items-center"
    >
      <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden>
        {c.completed ? (
          <motion.circle
            cx="12"
            cy="12"
            r={R + 1.5}
            className="fill-brand"
            initial={reduce ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={reduce ? instant : motionTokens.spring.gentle}
            style={{ transformOrigin: "12px 12px" }}
          />
        ) : pct === 0 ? (
          <circle cx="12" cy="12" r={R} fill="none" strokeWidth="1.75" strokeDasharray="2.6 2.6" className="stroke-fg-subtle/60" />
        ) : (
          <>
            <circle cx="12" cy="12" r={R} fill="none" strokeWidth="2.25" className="stroke-line" />
            <motion.circle
              cx="12"
              cy="12"
              r={R}
              fill="none"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              className="stroke-brand"
              initial={reduce ? false : { strokeDashoffset: CIRCUMFERENCE }}
              animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - pct / 100) }}
              transition={reduce ? instant : { ...motionTokens.spring.gentle, delay: 0.15 }}
            />
          </>
        )}
      </svg>
      {c.completed && (
        <svg viewBox="0 0 24 24" className="absolute size-6" aria-hidden>
          <motion.path
            d="M7.5 12.4l3 3 6-6.4"
            fill="none"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={reduce ? instant : { duration: 0.35, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      )}
    </span>
  );
}

/** One challenge as a task row. Hover (or tap) opens the details; the row stays compact otherwise. */
function ChallengeTask({ c }: { c: Challenge }) {
  const reduce = useReducedMotion();
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const open = pinned || hovered;
  const detailsId = `challenge-${c.id}-details`;

  return (
    <li
      className="border-b border-line last:border-0"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setPinned((p) => !p)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-subtle/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
      >
        <StatusRing c={c} />
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-[13px] font-medium transition-colors",
            c.completed ? "text-fg-muted line-through decoration-fg-subtle/50" : "text-fg",
          )}
        >
          {c.name}
        </span>
        {c.completed ? (
          <motion.span
            initial={reduce ? false : { scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={reduce ? { duration: 0 } : { ...motionTokens.spring.responsive, delay: 0.35 }}
          >
            <Badge tone="positive">
              <Check className="size-3" aria-hidden />+{c.rewardXp} XP
            </Badge>
          </motion.span>
        ) : c.progress > 0 ? (
          <span className="text-xs font-medium tabular-nums text-fg">{c.progress}%</span>
        ) : (
          <span className="text-xs tabular-nums text-fg-subtle">
            0/{c.goal}
          </span>
        )}
        <ChevronDown
          className={cn("size-4 shrink-0 text-fg-subtle transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
          aria-hidden
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={detailsId}
            key="details"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : motionTokens.spring.smooth}
            className="overflow-hidden"
          >
            <div className="flex items-start gap-3 pb-3.5 pl-[52px] pr-4">
              <CatalogIcon catalogKey={c.key} className="size-8" />
              <div className="min-w-0 flex-1">
                <p className="text-xs leading-relaxed text-fg-muted">{c.description}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fg-subtle">
                  <span className="tabular-nums">
                    {c.current}/{c.goal}
                  </span>
                  {c.timeLeftMs !== null && !c.completed && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" aria-hidden />
                      {formatTimeLeft(c.timeLeftMs)}
                    </span>
                  )}
                  {!c.completed && <Badge tone="brand">+{c.rewardXp} XP</Badge>}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

/**
 * One period of challenges (Daily, Weekly…) as a collapsible task list. Whether it's open is remembered on this
 * device. Rendered only after the challenges load, so reading local storage here can't mismatch the server HTML.
 */
export function ChallengeGroup({ period, title, items }: { period: string; title: string; items: Challenge[] }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(() => readOpen()[period] ?? true);
  const done = items.filter((c) => c.completed).length;
  const bodyId = `challenges-${period}`;

  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify({ ...readOpen(), [period]: next }));
    } catch {
      /* private mode: just don't remember */
    }
  };

  return (
    <section className="min-w-0 animate-sj-enter rounded-xl border border-line bg-panel" aria-labelledby={`${bodyId}-title`}>
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          className={cn(
            "flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
            open && "border-b border-line",
          )}
        >
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
            <ListChecks className="size-4" aria-hidden />
          </span>
          <span id={`${bodyId}-title`} className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg">
            {title}
          </span>
          <span className="text-xs tabular-nums text-fg-subtle">
            {done}/{items.length} done
          </span>
          <ChevronDown
            className={cn("size-4 shrink-0 text-fg-subtle transition-transform duration-200 motion-reduce:transition-none", !open && "-rotate-90")}
            aria-hidden
          />
        </button>
      </h2>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={bodyId}
            key="body"
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : motionTokens.spring.gentle}
            className="overflow-hidden"
          >
            <ul>
              {items.map((c) => (
                <ChallengeTask key={c.id} c={c} />
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
