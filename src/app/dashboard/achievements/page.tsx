"use client";

import { Suspense, useState } from "react";
import { Award, Lock, SearchX } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { Progress as ProgressMeter } from "@/components/arc/progress/progress";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { ViewToggle } from "@/components/app/view-toggle";
import { ResponsiveFilters } from "@/components/app/responsive-filters";
import { Badge, EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

interface Achievement {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  color: string;
  xp: number;
  earned: boolean;
  unlockedAt: string | null;
  progress: number;
  [k: string]: unknown;
}

type State = "unlocked" | "progress" | "locked";
const stateOf = (a: Achievement): State => (a.earned ? "unlocked" : a.progress > 0 ? "progress" : "locked");
const STATE_LABEL: Record<State, string> = { unlocked: "Unlocked", progress: "In progress", locked: "Locked" };
const STATE_TONE: Record<State, "positive" | "brand" | "neutral"> = { unlocked: "positive", progress: "brand", locked: "neutral" };
const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function AchievementsPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[480px] w-full rounded-xl" /></PageBody>}>
      <Achievements />
    </Suspense>
  );
}

function Achievements() {
  const { data, error, loading, reload } = useApi<{ achievements: Achievement[] }>("/api/achievements");
  const [view, setView] = useUrlState<"grid" | "list">("view", "grid", { allowed: ["grid", "list"], persistKey: "achievements.view" });
  const [states, setStates] = useState<string[]>([]);

  if (error) {
    return (
      <PageBody>
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      </PageBody>
    );
  }

  const ready = !!data && !(loading && !data);
  const list = data?.achievements ?? [];
  const earned = list.filter((a) => a.earned).length;
  const visible = list.filter((a) => states.length === 0 || states.includes(stateOf(a)));

  return (
    <PageBody className="space-y-4">
      <Panel>
        <p className="text-[13px] text-fg-muted">
          {ready ? `${earned} of ${list.length} unlocked. Each one adds bonus XP the moment you earn it.` : "Loading achievements"}
        </p>
        <div className="mt-3 flex max-w-md items-center gap-3">
          <ProgressMeter value={earned} max={Math.max(1, list.length)} aria-label={`${earned} of ${list.length} achievements unlocked`} className="flex-1" />
          <span className="shrink-0 text-xs tabular-nums text-fg-subtle">{ready ? `${earned} / ${list.length}` : "…"}</span>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ResponsiveFilters active={states.length}>
          <ChipGroup
            label="Status"
            options={[
              { value: "unlocked", label: "Unlocked" },
              { value: "progress", label: "In progress" },
              { value: "locked", label: "Locked" },
            ]}
            value={states}
            onValueChange={setStates}
          />
        </ResponsiveFilters>
        <ViewToggle label="Achievements view" value={view} onChange={setView} options={[{ value: "grid", label: "Grid" }, { value: "list", label: "List" }]} />
      </div>

      {!ready ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-[148px] rounded-xl" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <Panel>
          <EmptyState icon={<Award />} title="No achievements yet" description="Milestones appear here as soon as they're available." />
        </Panel>
      ) : visible.length === 0 ? (
        <Panel>
          <EmptyState icon={<SearchX />} title="Nothing in this view" description="Pick another status to see more achievements." />
        </Panel>
      ) : view === "grid" ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((a) => {
            const st = stateOf(a);
            return (
              <li key={a.id} className={cn("flex flex-col rounded-xl border border-line bg-panel p-4", st === "locked" && "bg-canvas")}>
                <div className="flex items-start justify-between gap-2">
                  <span className={cn("text-2xl leading-none", st !== "unlocked" && "grayscale opacity-70")} aria-hidden>
                    {a.icon}
                  </span>
                  <Badge tone={STATE_TONE[st]}>{STATE_LABEL[st]}</Badge>
                </div>
                <p className={cn("mt-3 text-[13px] font-medium", st === "unlocked" ? "text-fg" : "text-fg-muted")}>{a.name}</p>
                <p className="mt-0.5 text-xs text-fg-subtle">{a.description}</p>
                <div className="mt-auto pt-3">
                  {st === "unlocked" ? (
                    <p className="flex justify-between text-xs text-fg-subtle">
                      <span>{a.unlockedAt ? `Unlocked ${date(a.unlockedAt)}` : "Unlocked"}</span>
                      <span className="tabular-nums">+{a.xp} XP</span>
                    </p>
                  ) : (
                    <div className="flex items-center gap-2">
                      {st === "locked" && <Lock className="size-3 shrink-0 text-fg-subtle" aria-hidden />}
                      <ProgressMeter value={a.progress} aria-label={`${a.name}: ${a.progress}%`} className="flex-1" />
                      <span className="shrink-0 text-[11px] tabular-nums text-fg-subtle">{a.progress}%</span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Panel bodyClassName="p-0">
          <div className="overflow-x-auto">
            <SortableDataTable
              caption="Achievements"
              rowKey="id"
              rows={visible}
              itemName={{ one: "achievement", other: "achievements" }}
              defaultSort={{ key: "progress", direction: "desc" }}
              columns={[
                {
                  key: "name",
                  label: "Achievement",
                  render: (_v, row) => {
                    const a = row as Achievement;
                    return (
                      <span className="flex items-center gap-2.5">
                        <span className={cn("text-lg", !a.earned && "grayscale opacity-70")} aria-hidden>
                          {a.icon}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-fg">{a.name}</span>
                          <span className="block truncate text-xs text-fg-subtle">{a.description}</span>
                        </span>
                      </span>
                    );
                  },
                },
                { key: "earned", label: "Status", render: (_v, row) => { const st = stateOf(row as Achievement); return <Badge tone={STATE_TONE[st]}>{STATE_LABEL[st]}</Badge>; } },
                { key: "progress", label: "Progress", numeric: true, sortable: true, render: (v) => `${v}%` },
                { key: "xp", label: "XP", numeric: true, sortable: true, render: (v) => `+${v}` },
                { key: "unlockedAt", label: "Unlocked", sortable: true, render: (v) => (v ? date(String(v)) : "Not yet") },
              ]}
            />
          </div>
        </Panel>
      )}
    </PageBody>
  );
}
