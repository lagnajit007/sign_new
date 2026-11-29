"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { motionTokens } from "@/components/arc/motion-tokens";
import { Avatar } from "@/components/app/avatar";
import { Badge } from "@/components/app/primitives";
import { Flame } from "@/components/art/flame";
import { cn } from "@/lib/utils";

export interface LeaderboardEntry {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  points: number;
  level: number;
  streakDays: number;
  avatarId: number;
  isCurrentUser: boolean;
}

type SortKey = "rank" | "level" | "streakDays" | "points";
type Sort = { key: SortKey; dir: "asc" | "desc" };

const PAGE_SIZE = 8;

/** Gold, silver and bronze for the top three; everyone else gets a plain number. */
const MEDALS: Record<number, string> = {
  1: "bg-[linear-gradient(160deg,#ffe48a,#f2b81d)] text-[#5c3d00] shadow-[inset_0_0_0_1px_rgb(180_120_0/0.35)]",
  2: "bg-[linear-gradient(160deg,#f1f2f5,#c9cdd5)] text-[#374151] shadow-[inset_0_0_0_1px_rgb(100_110_130/0.3)]",
  3: "bg-[linear-gradient(160deg,#f8c9a4,#d98a52)] text-[#5a2a0d] shadow-[inset_0_0_0_1px_rgb(150_80_30/0.35)]",
};

export function RankMedal({ rank, className }: { rank: number; className?: string }) {
  const medal = MEDALS[rank];
  return (
    <span
      className={cn(
        "inline-grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold tabular-nums",
        medal ?? "text-fg-subtle",
        className,
      )}
      aria-label={`Rank ${rank}`}
    >
      {rank}
    </span>
  );
}

/** XP relative to the leader, as a thin violet bar that grows in once. */
export function XpBar({ value, max, className }: { value: number; max: number; className?: string }) {
  const reduce = useReducedMotion();
  const ratio = max > 0 ? Math.max(0.03, Math.min(1, value / max)) : 0;
  return (
    <span aria-hidden className={cn("block h-1.5 w-full overflow-hidden rounded-full bg-subtle", className)}>
      <motion.span
        className="block h-full origin-left rounded-full bg-brand"
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={reduce ? { duration: 0 } : { ...motionTokens.spring.gentle, delay: 0.1 }}
      />
    </span>
  );
}

/** Where a learner's name links: your own profile page, or their public profile. */
export function learnerHref(e: Pick<LeaderboardEntry, "isCurrentUser" | "username">): string | null {
  if (e.isCurrentUser) return "/dashboard/profile";
  return e.username ? `/u/${e.username}` : null;
}

function compare(a: LeaderboardEntry, b: LeaderboardEntry, { key, dir }: Sort): number {
  const d = a[key] - b[key] || a.rank - b.rank;
  return dir === "asc" ? d : -d;
}

/** 1 … 4 5 6 … 9: first, last and the pages around the current one. */
function pageList(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/** A sortable column header. A component of its own so the button keeps focus across re-sorts. */
function SortHeader({ k, label, sort, onSort, className }: { k: SortKey; label: string; sort: Sort; onSort: (k: SortKey) => void; className?: string }) {
  const active = sort.key === k;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("px-2 py-1.5 font-normal", className)}>
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn(
          "-mx-1.5 inline-flex h-8 items-center gap-1 rounded-md px-1.5 transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand",
          active && "text-fg",
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-40")} aria-hidden />
      </button>
    </th>
  );
}

/**
 * The leaderboard as a sortable table: medals for the top three, a flame for live streaks, XP as a bar against
 * the leader, and a highlight that glides to the row under the pointer. Eight learners per page.
 */
export function LeaderboardTable({ rows, caption, xpLabel }: { rows: LeaderboardEntry[]; caption: string; xpLabel: string }) {
  const reduce = useReducedMotion();
  const [sort, setSort] = useState<Sort>({ key: "rank", dir: "asc" });
  const [page, setPage] = useState(1);
  const [glow, setGlow] = useState<{ top: number; height: number } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const leader = useMemo(() => Math.max(0, ...rows.map((r) => r.points)), [rows]);
  const sorted = useMemo(() => [...rows].sort((a, b) => compare(a, b, sort)), [rows, sort]);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const toggle = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "rank" ? "asc" : "desc" }));

  const track = useCallback((row: HTMLTableRowElement | null) => {
    const frame = frameRef.current;
    if (!row || !frame) return setGlow(null);
    const f = frame.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    setGlow({ top: r.top - f.top + frame.scrollTop, height: r.height });
  }, []);

  return (
    <div>
      <div ref={frameRef} className="relative overflow-x-auto overflow-y-hidden" onMouseLeave={() => setGlow(null)}>
        {/* One highlight that glides between rows instead of each row lighting up on its own. */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-x-2 z-0 rounded-lg bg-subtle"
          initial={false}
          animate={glow ? { opacity: 1, y: glow.top, height: glow.height } : { opacity: 0 }}
          transition={reduce ? { duration: 0 } : motionTokens.spring.responsive}
          style={{ top: 0 }}
        />
        <table className="relative z-10 w-full min-w-[600px] border-separate border-spacing-0 text-[13px]">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-left text-xs text-fg-subtle">
              <SortHeader k="rank" label="#" sort={sort} onSort={toggle} className="w-16 pl-5" />
              <th scope="col" className="px-2 py-1.5 font-normal">
                Learner
              </th>
              <SortHeader k="level" label="Level" sort={sort} onSort={toggle} className="w-24" />
              <SortHeader k="streakDays" label="Streak" sort={sort} onSort={toggle} className="w-24" />
              <SortHeader k="points" label={xpLabel} sort={sort} onSort={toggle} className="w-[30%] pr-5" />
            </tr>
          </thead>
          <tbody>
            {shown.map((e, i) => {
              const href = learnerHref(e);
              return (
                <motion.tr
                  key={e.id}
                  layout={reduce ? false : "position"}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={reduce ? { duration: 0 } : { ...motionTokens.spring.gentle, delay: Math.min(i, 8) * 0.035 }}
                  onMouseEnter={(ev) => track(ev.currentTarget)}
                  onFocusCapture={(ev) => track(ev.currentTarget)}
                  className={cn(e.isCurrentUser && "[&>td]:bg-brand/[0.06] [&>td:first-child]:rounded-l-lg [&>td:last-child]:rounded-r-lg")}
                >
                  <td className="border-t border-line py-2.5 pl-4 pr-2 [tr:first-child>&]:border-t-0">
                    <RankMedal rank={e.rank} />
                  </td>
                  <td className="border-t border-line px-2 py-2.5 [tr:first-child>&]:border-t-0">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={e.name} avatarId={e.avatarId} size={30} />
                      <span className="min-w-0">
                        {href ? (
                          <Link
                            href={href}
                            className="block truncate rounded font-medium text-fg underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                          >
                            {e.name}
                          </Link>
                        ) : (
                          <span className="block truncate font-medium text-fg">{e.name}</span>
                        )}
                        {e.username && <span className="block truncate text-xs text-fg-subtle">@{e.username}</span>}
                      </span>
                      {e.isCurrentUser && <Badge tone="brand">You</Badge>}
                    </span>
                  </td>
                  <td className="border-t border-line px-2 py-2.5 [tr:first-child>&]:border-t-0">
                    <Badge>Lv {e.level}</Badge>
                  </td>
                  <td className="border-t border-line px-2 py-2.5 tabular-nums text-fg-muted [tr:first-child>&]:border-t-0">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame size={12} animated={false} dim={e.streakDays === 0} />
                      {e.streakDays}d
                    </span>
                  </td>
                  <td className="border-t border-line py-2.5 pl-2 pr-5 [tr:first-child>&]:border-t-0">
                    <span className="flex items-center gap-3">
                      <span className="sj-inline-counter w-14 shrink-0 text-right font-medium tabular-nums text-fg">
                        <AnimatedCounter value={e.points} />
                      </span>
                      <XpBar value={e.points} max={leader} className="min-w-16 flex-1" />
                    </span>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Leaderboard pages" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-xs text-fg-subtle">
          <span>
            Page {current} of {pages}
          </span>
          <div className="flex items-center gap-1">
            <PageButton label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)}>
              <ChevronLeft className="size-4" aria-hidden />
            </PageButton>
            {pageList(current, pages).map((p, i) =>
              p === "gap" ? (
                <span key={`gap-${i}`} className="px-1" aria-hidden>
                  …
                </span>
              ) : (
                <PageButton key={p} label={`Page ${p}`} current={p === current} onClick={() => setPage(p)}>
                  {p}
                </PageButton>
              ),
            )}
            <PageButton label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)}>
              <ChevronRight className="size-4" aria-hidden />
            </PageButton>
          </div>
        </nav>
      )}
    </div>
  );
}

function PageButton({
  label,
  current,
  disabled,
  onClick,
  children,
}: {
  label: string;
  current?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={current ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-lg text-[13px] tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-40",
        current ? "bg-brand font-medium text-brand-fg" : "text-fg-muted hover:bg-subtle hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
