"use client";

import { Suspense, useMemo, useState } from "react";
import { SearchX, Trophy } from "lucide-react";
import { Flame } from "@/components/art/flame";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { SearchField } from "@/components/arc/search-field/search-field";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { AvatarGroup } from "@/components/arc/avatar-group/avatar-group";
import { AnimatedCounter } from "@/components/arc/animated-counter/animated-counter";
import { Avatar } from "@/components/app/avatar";
import { ResponsiveFilters } from "@/components/app/responsive-filters";
import { ViewToggle } from "@/components/app/view-toggle";
import { Badge, DemoBadge, EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";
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
  isDemo: boolean;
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
  const filtersActive = (query ? 1 : 0) + show.length;

  return (
    <PageBody className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {ready && all.length > 0 && (
              <AvatarGroup label="Learners on the board" size="sm" max={5} members={all.slice(0, 8).map((e) => ({ name: e.name }))} />
            )}
            <div>
              <p className="text-[13px] font-medium text-fg">
                {ready ? `${all.length} learner${all.length === 1 ? "" : "s"} on the board` : "Loading the board"}
              </p>
              <p className="text-xs text-fg-subtle">
                {scope === "weekly" ? "XP from correct signs in the last 7 days (10 XP each)." : "Lifetime XP, including mastery and achievement bonuses."}
              </p>
            </div>
          </div>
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
        <Panel bodyClassName="p-0">
          <div className="overflow-x-auto">
            <SortableDataTable
              caption={scope === "weekly" ? "Leaderboard this week" : "All-time leaderboard"}
              rowKey="id"
              rows={rows}
              itemName={{ one: "learner", other: "learners" }}
              defaultSort={{ key: "rank", direction: "asc" }}
              columns={[
                { key: "rank", label: "#", numeric: true, sortable: true, width: 56 },
                {
                  key: "name",
                  label: "Learner",
                  render: (_v, row) => {
                    const e = row as Entry;
                    return (
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={e.name} avatarId={e.avatarId} size={26} />
                        <span className="min-w-0">
                          <span className="block truncate text-fg">{e.name}</span>
                          {e.username && <span className="block truncate text-xs text-fg-subtle">@{e.username}</span>}
                        </span>
                        {e.isCurrentUser && <Badge tone="brand">You</Badge>}
                        {e.isDemo && <DemoBadge />}
                      </span>
                    );
                  },
                },
                { key: "level", label: "Level", numeric: true, sortable: true },
                {
                  key: "streakDays",
                  label: "Streak",
                  numeric: true,
                  sortable: true,
                  render: (v) => (
                    <span className="inline-flex items-center gap-1">
                      {Number(v) > 0 && <Flame size={10} animated={false} />}
                      {String(v)}d
                    </span>
                  ),
                },
                { key: "points", label: scope === "weekly" ? "XP this week" : "XP", numeric: true, sortable: true, render: (v) => Number(v).toLocaleString() },
              ]}
            />
          </div>
        </Panel>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((e) => (
            <li key={e.id} className={cn("flex flex-col gap-3 rounded-xl border bg-panel p-4", e.isCurrentUser ? "border-brand/40" : "border-line")}>
              <div className="flex items-center gap-3">
                <span className="w-7 text-sm tabular-nums text-fg-subtle">#{e.rank}</span>
                <Avatar name={e.name} avatarId={e.avatarId} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{e.name}</p>
                  <p className="truncate text-xs text-fg-subtle">{e.username ? `@${e.username}` : `Level ${e.level}`}</p>
                </div>
                {e.isCurrentUser ? <Badge tone="brand">You</Badge> : e.isDemo ? <DemoBadge /> : null}
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
                <div>
                  <p className="text-sm font-medium tabular-nums text-fg">
                    <AnimatedCounter value={e.points} />
                  </p>
                  <p className="text-[11px] text-fg-subtle">{scope === "weekly" ? "XP this week" : "XP"}</p>
                </div>
                <div>
                  <p className="text-sm font-medium tabular-nums text-fg">{e.level}</p>
                  <p className="text-[11px] text-fg-subtle">Level</p>
                </div>
                <div>
                  <p className="text-sm font-medium tabular-nums text-fg">{e.streakDays}d</p>
                  <p className="text-[11px] text-fg-subtle">Streak</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-fg-subtle">
        Learners marked <span className="font-medium text-fg-muted">Demo</span> are sample accounts that show how the board works until more people join. You can hide yourself from
        the leaderboard in Settings.
      </p>
    </PageBody>
  );
}
