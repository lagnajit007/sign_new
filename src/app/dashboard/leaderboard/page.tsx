"use client";

import { Suspense, useMemo, useState } from "react";
import { SearchX, Trophy } from "lucide-react";
import { Flame } from "@/components/art/flame";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { SearchField } from "@/components/arc/search-field/search-field";
import { AvatarGroup } from "@/components/arc/avatar-group/avatar-group";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import Link from "next/link";
import { Avatar } from "@/components/app/avatar";
import { LeaderboardTable, RankMedal, XpBar, learnerHref } from "@/components/app/leaderboard-table";
import { ResponsiveFilters } from "@/components/app/responsive-filters";
import { ViewToggle } from "@/components/app/view-toggle";
import { Badge, EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

interface Entry {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  points: number;
  level: number;
  streakDays: number;
  avatarId: number;
  isCurrentUser: boolean;
  [k: string]: unknown;
}

type Scope = "global" | "weekly";

export default function LeaderboardPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[480px] w-full rounded-xl" /></PageBody>}>
      <Leaderboard />
    </Suspense>
  );
}

function Leaderboard() {
  const [scope, setScope] = useUrlState<Scope>("period", "weekly", { allowed: ["weekly", "global"] });
  const [view, setView] = useUrlState<"table" | "cards">("view", "table", { allowed: ["table", "cards"], persistKey: "leaderboard.view", mobileFallback: "cards" });
  const [show, setShow] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const { data, error, loading, reload } = useApi<{ entries: Entry[]; me?: Entry | null }>(`/api/leaderboard?scope=${scope}`);

  const me = data?.entries.find((e) => e.isCurrentUser) ?? data?.me ?? null;
  const all = useMemo(() => {
    const list = [...(data?.entries ?? [])];
    if (me && !list.some((e) => e.id === me.id)) list.push(me);
    return list;
  }, [data, me]);

  const mode = show[0];
  const rows = all.filter((e) => {
    if (query.trim() && !`${e.name} ${e.username ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())) return false;
    if (mode === "top10") return e.rank <= 10;
    if (mode === "around" && me) return Math.abs(e.rank - me.rank) <= 3;
    return true;
  });
  const ready = !!data && !(loading && !data);
  const leader = Math.max(0, ...all.map((e) => e.points));
  const filtersActive = (query ? 1 : 0) + show.length;

  return (
    <PageBody className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(160deg,#ffe48a,#f2b81d)] text-[#5c3d00] shadow-[inset_0_0_0_1px_rgb(180_120_0/0.3)]">
              <Trophy className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-[13px] font-medium text-fg">
                {ready ? (
                  <>
                    <span className="sj-inline-counter"><AnimatedCounter value={all.length} /></span> learner{all.length === 1 ? "" : "s"} on the board
                  </>
                ) : (
                  "Loading the board"
                )}
              </p>
              <p className="text-xs text-fg-subtle">
                {scope === "weekly" ? "XP from correct signs in the last 7 days (10 XP each)." : "Lifetime XP, including mastery and achievement bonuses."}
              </p>
            </div>
          </div>
          {ready && all.length > 0 && (
            <AvatarGroup label="Learners on the board" size="sm" max={5} members={all.slice(0, 8).map((e) => ({ name: e.name }))} />
          )}
          {me && (
            <div className="text-right">
              <p className="text-xs text-fg-subtle">Your rank</p>
              <p className="text-2xl font-medium tabular-nums text-fg">
                #<AnimatedCounter value={me.rank} />
              </p>
            </div>
          )}
        </div>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Period"
            options={[
              { value: "weekly", label: "This week" },
              { value: "global", label: "All time" },
            ]}
            value={scope}
            onValueChange={(v) => setScope(v as Scope)}
          />
          <ResponsiveFilters active={filtersActive}>
            <ChipGroup
              label="Show"
              multiple={false}
              options={[
                { value: "top10", label: "Top 10" },
                { value: "around", label: "Around me" },
              ]}
              value={show}
              onValueChange={setShow}
            />
            <div className="toolbar-search w-full sm:w-72">
              <SearchField label="Search learners" placeholder="Search learners" value={query} onValueChange={setQuery} />
            </div>
          </ResponsiveFilters>
        </div>
        <ViewToggle label="Leaderboard view" value={view} onChange={setView} options={[{ value: "table", label: "Table" }, { value: "cards", label: "Cards" }]} />
      </div>

      {error ? (
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      ) : !ready ? (
        <Skeleton className="h-[420px] w-full rounded-xl" />
      ) : all.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Trophy />}
            title={scope === "weekly" ? "No one has practised this week" : "No learners yet"}
            description="Correct signs earn XP and put you on the board."
          />
        </Panel>
      ) : rows.length === 0 ? (
        <Panel>
          <EmptyState icon={<SearchX />} title="No learners match" description="Try another name, or show everyone." />
        </Panel>
      ) : view === "table" ? (
        <Panel bodyClassName="p-0 pt-1">
          <LeaderboardTable
            key={`${scope}-${mode ?? "all"}-${query}`}
            rows={rows}
            caption={scope === "weekly" ? "Leaderboard this week" : "All-time leaderboard"}
            xpLabel={scope === "weekly" ? "XP this week" : "XP"}
          />
        </Panel>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((e) => {
            const href = learnerHref(e);
            return (
              <li
                key={e.id}
                className={cn(
                  "flex flex-col gap-3 rounded-xl border bg-panel p-4 transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-14px_rgb(20_20_40/0.35)] motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  e.isCurrentUser ? "border-brand/40 bg-brand/[0.04]" : "border-line",
                )}
              >
                <div className="flex items-center gap-3">
                  <RankMedal rank={e.rank} />
                  <Avatar name={e.name} avatarId={e.avatarId} size={36} />
                  <div className="min-w-0 flex-1">
                    {href ? (
                      <Link href={href} className="block truncate rounded text-sm font-medium text-fg underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                        {e.name}
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-medium text-fg">{e.name}</p>
                    )}
                    <p className="truncate text-xs text-fg-subtle">{e.username ? `@${e.username}` : `Level ${e.level}`}</p>
                  </div>
                  {e.isCurrentUser ? <Badge tone="brand">You</Badge> : null}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-fg-subtle">{scope === "weekly" ? "XP this week" : "XP"}</span>
                    <span className="sj-inline-counter text-sm font-medium tabular-nums text-fg">
                      <AnimatedCounter value={e.points} />
                    </span>
                  </div>
                  <XpBar value={e.points} max={leader} />
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-fg-muted">
                  <Badge>Lv {e.level}</Badge>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Flame size={12} animated={false} dim={e.streakDays === 0} />
                    {e.streakDays} day{e.streakDays === 1 ? "" : "s"}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-fg-subtle">You can hide yourself from the leaderboard in Settings.</p>
    </PageBody>
  );
}
