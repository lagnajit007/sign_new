"use client";

import { Suspense } from "react";
import { Target } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { ChallengeGroup, type Challenge } from "@/components/app/challenge-list";
import { EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";

const PERIOD_TITLES: Record<Challenge["period"], string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  none: "Milestones",
};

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
            title="No challenges to show"
            description="The challenge list is empty right now. Reload the page or check back later."
          />
        </Panel>
      ) : (
        shown.map((g) => <ChallengeGroup key={g.period} period={g.period} title={PERIOD_TITLES[g.period]} items={g.items} />)
      )}
    </PageBody>
  );
}
