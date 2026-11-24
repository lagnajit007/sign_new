"use client";

import { Suspense } from "react";
import { Check, Clock, Target } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Progress as ProgressMeter } from "@/components/arc/progress/progress";
import { Badge, EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";

interface Challenge {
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

const PERIOD_TITLES: Record<Challenge["period"], string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  none: "Milestones",
};

function formatTimeLeft(ms: number): string {
  const h = Math.floor(ms / 3_600_000);
  if (h >= 48) return `${Math.floor(h / 24)} days left`;
  if (h >= 1) return `${h}h left`;
  return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
}

function ChallengeRow({ c }: { c: Challenge }) {
  return (
    <li className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
      <span
        className="grid size-9 shrink-0 place-items-center rounded-lg text-lg"
        style={{ background: `color-mix(in oklab, ${c.color} 14%, transparent)` }}
        aria-hidden
      >
        {c.icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[13px] font-medium text-fg">{c.name}</p>
          {c.completed && (
            <Badge tone="positive">
              <Check className="size-3" aria-hidden /> Done
            </Badge>
          )}
        </div>
        <p className="truncate text-xs text-fg-subtle">{c.description}</p>
        <div className="mt-2 flex items-center gap-2 sm:max-w-sm">
          <ProgressMeter value={c.progress} aria-label={`${c.name}: ${c.current} of ${c.goal}`} className="flex-1" />
          <span className="shrink-0 text-xs tabular-nums text-fg-subtle">
            {c.current}/{c.goal}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Badge tone="brand">+{c.rewardXp} XP</Badge>
        {c.timeLeftMs !== null && !c.completed && (
          <span className="flex items-center gap-1 text-[11px] text-fg-subtle">
            <Clock className="size-3" aria-hidden />
            {formatTimeLeft(c.timeLeftMs)}
          </span>
        )}
      </div>
    </li>
  );
}

export default function ChallengesPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[320px] w-full rounded-xl" /></PageBody>}>
      <Challenges />
    </Suspense>
  );
}

type PeriodFilter = "all" | Challenge["period"];

function Challenges() {
  const { data, error, loading, reload } = useApi<{ challenges: Challenge[] }>("/api/challenges");
  const [period, setPeriod] = useUrlState<PeriodFilter>("period", "all", { allowed: ["all", "daily", "weekly", "monthly", "none"] });

  if (error) {
    return (
      <PageBody>
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      </PageBody>
    );
  }

  const challenges = data?.challenges ?? [];
  const groups = (["daily", "weekly", "monthly", "none"] as const)
    .map((period) => ({ period, items: challenges.filter((c) => c.period === period) }))
    .filter((g) => g.items.length > 0);
  const shown = groups.filter((g) => period === "all" || g.period === period);

  return (
    <PageBody className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-[13px] text-fg-muted">
          Challenges track your real practice automatically. Daily ones reset at midnight UTC, weekly ones on Monday. Each reward is paid once per period.
        </p>
        {groups.length > 1 && (
          <SegmentedControl
            label="Period"
            options={[{ value: "all", label: "All" }, ...groups.map((g) => ({ value: g.period, label: PERIOD_TITLES[g.period] }))]}
            value={period}
            onValueChange={(v) => setPeriod(v as PeriodFilter)}
          />
        )}
      </div>
      {loading && !data ? (
        [0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-xl" />)
      ) : groups.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Target />}
            title="No challenges available"
            description="New practice challenges will appear here when they’re ready."
          />
        </Panel>
      ) : (
        shown.map((g) => (
            <Panel
              key={g.period}
              title={PERIOD_TITLES[g.period]}
              action={
                <span className="text-xs text-fg-subtle">
                  {g.items.filter((c) => c.completed).length}/{g.items.length} done
                </span>
              }
              bodyClassName="p-0"
            >
              <ul>
                {g.items.map((c) => (
                  <ChallengeRow key={c.id} c={c} />
                ))}
              </ul>
            </Panel>
        ))
      )}
    </PageBody>
  );
}
