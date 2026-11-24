"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { BookOpen, CalendarDays, Hand, ListChecks } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { LineChart } from "@/components/arc/line-chart/line-chart";
import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";
import { Progress as ProgressMeter } from "@/components/arc/progress/progress";
import { DonutChart } from "@/components/arc/donut-chart/donut-chart";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { Skyline } from "@/components/app/skyline";
import { ViewToggle } from "@/components/app/view-toggle";
import { Badge, ButtonLink, EmptyState, ErrorState, PageBody, Panel, Skeleton, timeAgo } from "@/components/app/primitives";

type Range = "week" | "month" | "year";

interface ProgressResponse {
  range: Range;
  series: { key: string; label: string; correct: number; attempts: number; previousCorrect: number }[];
  totals: {
    correct: number;
    attempts: number;
    accuracy: number | null;
    previousCorrect: number;
    previousAccuracy: number | null;
    correctChange: number | null;
    accuracyChange: number | null;
  };
  heatmap: { date: string; count: number }[];
  longestStreak: number;
  funnel: Record<"alphabet" | "number", { attempted: number; recognised: number; mastered: number }>;
  completionData: { id: string; name: string; total: number; completed: number }[];
  weakSigns: { signLabel: string; lessonType: string; bestAccuracy: number; attempts: number }[];
  summary: { xp: number; lessonsCompleted: number; accuracy: number; streakDays: number; totalAttempts: number };
}

interface Attempt {
  id: string;
  signLabel: string;
  lessonType: string;
  predictedLabel: string;
  confidence: number;
  correct: boolean;
  createdAt: string;
}

const RANGES = [
  { value: "week", label: "7 days" },
  { value: "month", label: "30 days" },
  { value: "year", label: "12 months" },
];
const PERIOD: Record<Range, string> = { week: "this week", month: "the last 30 days", year: "the last 12 months" };
const IN_PERIOD: Record<Range, string> = { week: "this week", month: "in the last 30 days", year: "in the last 12 months" };
const PREV: Record<Range, string> = { week: "last week", month: "the 30 days before", year: "the year before" };
const signed = (n: number, unit = "") => `${n >= 0 ? "+" : "−"}${Math.abs(n)}${unit}`;
const dayLabel = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[480px] w-full rounded-xl" /></PageBody>}>
      <Progress />
    </Suspense>
  );
}

function Progress() {
  const [range, setRange] = useUrlState<Range>("range", "week", { allowed: ["week", "month", "year"] });
  const [mode, setMode] = useUrlState<"2d" | "3d">("history", "2d", { allowed: ["2d", "3d"], persistKey: "progress.history" });
  const [funnelSet, setFunnelSet] = useState<"alphabet" | "number">("alphabet");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const { data, error, loading, reload } = useApi<ProgressResponse>(`/api/progress?range=${range}`);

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
  const t = data?.totals;
  const s = data?.summary;
  const neverPractised = ready && s?.totalAttempts === 0;

  return (
    <PageBody className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-fg-subtle">
          {ready && t ? `${t.correct} correct of ${t.attempts} attempts ${IN_PERIOD[range]} (UTC)` : "Loading your progress"}
        </p>
        <SegmentedControl label="Time range" options={RANGES} value={range} onValueChange={(v) => setRange(v as Range)} />
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers" aria-busy={!ready}>
        {!ready || !t || !s ? (
          [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px] rounded-xl" />)
        ) : (
          <>
            <MetricCard
              label="Correct signs"
              value={t.correct}
              context={`vs ${t.previousCorrect} in ${PREV[range]}`}
              change={t.correctChange === null ? undefined : signed(t.correctChange, "%")}
            />
            <MetricCard
              label="Accuracy"
              value={t.accuracy ?? 0}
              suffix="%"
              context={t.attempts ? `${t.correct} of ${t.attempts} attempts` : "No attempts in this period"}
              change={t.accuracyChange === null ? undefined : signed(t.accuracyChange, " pts")}
            />
            <MetricCard label="Signs mastered" value={s.lessonsCompleted} suffix={" / 36"} context={`${s.totalAttempts.toLocaleString()} attempts all-time`} />
            <MetricCard
              label="Streak"
              value={s.streakDays}
              suffix={s.streakDays === 1 ? " day" : " days"}
              context={`Longest this year: ${data.longestStreak} ${data.longestStreak === 1 ? "day" : "days"}`}
            />
          </>
        )}
      </section>

      <Panel title="Correct signs" description={`${PERIOD[range][0].toUpperCase()}${PERIOD[range].slice(1)} compared with ${PREV[range]}`}>
        {!ready ? (
          <Skeleton className="h-[240px] w-full" />
        ) : neverPractised ? (
          <EmptyState
            icon={<Hand />}
            title="No practice yet"
            description="Your correct signs will chart here, next to the period before."
            action={<ButtonLink variant="primary" href="/dashboard/lessons">Practise a sign</ButtonLink>}
          />
        ) : (
          <LineChart
            label="Correct signs"
            data={data.series.map((d) => ({ key: d.key, label: d.label, values: { correct: d.correct, previous: d.previousCorrect, attempts: d.attempts } }))}
            series={[
              { key: "correct", label: "This period", area: true },
              { key: "previous", label: "Previous period", dashed: true },
              { key: "attempts", label: "Attempts" },
            ]}
            defaultHiddenSeries={["attempts"]}
            categoryLabel={range === "year" ? "Month" : "Day"}
            unit="signs"
            height={240}
            formatValue={(v) => `${Math.round(v)}`}
          />
        )}
      </Panel>

      <Panel
        title="Practice history"
        description={mode === "3d" ? "Last 26 weeks, one bar per day. Select a day to see its attempts." : "Correct signs per day over the last year. Select a day to see its attempts."}
        action={
          <span className="hidden sm:block">
            <ViewToggle
              label="History view"
              value={mode}
              onChange={setMode}
              options={[
                { value: "2d", label: "2D" },
                { value: "3d", label: "3D" },
              ]}
            />
          </span>
        }
      >
        {!ready ? (
          <Skeleton className="h-[180px] w-full" />
        ) : neverPractised ? (
          <EmptyState icon={<CalendarDays />} title="No practice days yet" description="Each day you sign correctly fills in a square here." />
        ) : mode === "3d" ? (
          <>
            <div className="hidden sm:block">
              <Skyline days={data.heatmap} selectedDate={selectedDate} onSelectDate={(d) => setSelectedDate((cur) => (cur === d ? null : d))} />
            </div>
            <div className="sm:hidden">
              <ActivityHeatmap days={data.heatmap} label="Practice history" period="Last 12 months" unit={{ one: "correct sign", other: "correct signs" }} weekStartsOn={1} selectedDate={selectedDate} onSelectDate={(d) => setSelectedDate((cur) => (cur === d ? null : d))} />
            </div>
          </>
        ) : (
          <ActivityHeatmap
            days={data.heatmap}
            label="Practice history"
            period="Last 12 months"
            unit={{ one: "correct sign", other: "correct signs" }}
            weekStartsOn={1}
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate((cur) => (cur === d ? null : d))}
          />
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-5">
        <Panel
          className="lg:col-span-3"
          title="From first try to mastered"
          description="Distinct signs attempted, recognised at least once, and mastered"
          action={
            <SegmentedControl
              label="Sign set"
              options={[
                { value: "alphabet", label: "Letters" },
                { value: "number", label: "Numbers" },
              ]}
              value={funnelSet}
              onValueChange={(v) => setFunnelSet(v as "alphabet" | "number")}
            />
          }
        >
          {!ready ? (
            <Skeleton className="h-[200px] w-full" />
          ) : (
            <ul className="space-y-5 py-2">
              {(
                [
                  ["attempted", "Attempted", "Tried at least once"],
                  ["recognised", "Recognised", "Read correctly at least once"],
                  ["mastered", "Mastered", "Held steady to completion"],
                ] as const
              ).map(([key, title, hint]) => {
                const total = funnelSet === "alphabet" ? 26 : 10;
                const value = data.funnel[funnelSet][key];
                return (
                  <li key={key}>
                    <div className="mb-2 flex items-baseline justify-between gap-3 text-[13px]">
                      <span>
                        <span className="font-medium text-fg">{title}</span> <span className="text-fg-subtle">{hint}</span>
                      </span>
                      <span className="tabular-nums text-fg-muted">
                        {value} / {total}
                      </span>
                    </div>
                    <ProgressMeter value={value} max={total} aria-label={`${title}: ${value} of ${total}`} />
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-2" title="Course completion" description="Mastered signs across both sets">
          {!ready ? (
            <Skeleton className="h-[200px] w-full" />
          ) : (
            (s?.lessonsCompleted ?? 0) === 0 ? (
              <EmptyState icon={<BookOpen />} title="No signs mastered yet" description="Mastered letters and numbers fill this in." />
            ) : (
              <DonutChart
                label="Mastered signs"
                unit="signs"
                totalLabel="mastered of 36"
                size={168}
                data={[
                  { key: "letters", label: "Letters", value: data.completionData.find((c) => c.id === "alphabet")?.completed ?? 0 },
                  { key: "numbers", label: "Numbers", value: data.completionData.find((c) => c.id === "number")?.completed ?? 0 },
                ]}
              />
            )
          )}
        </Panel>
      </div>

      <Panel title="Needs practice" description="Attempted but not yet mastered, lowest confidence first" bodyClassName="p-0">
        {!ready ? (
          <Skeleton className="m-4 h-[200px]" />
        ) : data.weakSigns.length === 0 ? (
          <EmptyState icon={<ListChecks />} title="Nothing to work on" description="Signs you try but haven't mastered yet will show up here." />
        ) : (
          <div className="overflow-x-auto">
            <SortableDataTable
              caption="Signs that need practice"
              rowKey="signLabel"
              rows={data.weakSigns as unknown as Record<string, unknown>[]}
              defaultSort={{ key: "bestAccuracy", direction: "asc" }}
              itemName={{ one: "sign", other: "signs" }}
              columns={[
                { key: "signLabel", label: "Sign", render: (v) => <span className="font-medium text-fg">{String(v)}</span> },
                { key: "bestAccuracy", label: "Best confidence", numeric: true, sortable: true, render: (v) => `${v}%` },
                { key: "attempts", label: "Attempts", numeric: true, sortable: true },
                {
                  key: "practise",
                  label: "",
                  render: (_v, row) => (
                    <Link className="text-xs font-medium text-brand hover:underline" href={`/dashboard/lessons/interactive?set=${row.lessonType}&sign=${row.signLabel}`}>
                      Practise
                    </Link>
                  ),
                },
              ]}
            />
          </div>
        )}
      </Panel>

      <RecentAttempts selectedDate={selectedDate} onClearDate={() => setSelectedDate(null)} disabled={neverPractised} />
    </PageBody>
  );
}

const FIELDS: FilterField[] = [
  { id: "result", label: "Result", options: [{ value: "correct", label: "Correct" }, { value: "missed", label: "Missed" }] },
  { id: "type", label: "Set", options: [{ value: "letter", label: "Letters" }, { value: "number", label: "Numbers" }] },
];

function RecentAttempts({ selectedDate, onClearDate, disabled }: { selectedDate: string | null; onClearDate: () => void; disabled: boolean }) {
  const [view, setView] = useUrlState<"table" | "cards">("attempts", "table", { allowed: ["table", "cards"], persistKey: "progress.attempts.view", mobileFallback: "cards" });
  const [filters, setFilters] = useState<FilterChip[]>([]);
  const result = filters.find((f) => f.id === "result")?.value;
  const type = filters.find((f) => f.id === "type")?.value;
  const qs = new URLSearchParams({ limit: "30", ...(result ? { result } : {}), ...(type ? { type } : {}), ...(selectedDate ? { date: selectedDate } : {}) });
  const { data, loading, error, reload } = useApi<{ attempts: Attempt[] }>(`/api/attempts?${qs}`);
  const chips: FilterChip[] = [...filters, ...(selectedDate ? [{ id: "date", label: "Day", value: dayLabel(selectedDate) }] : [])];
  const rows = data?.attempts ?? [];

  return (
    <Panel
      title="Recent attempts"
      description={selectedDate ? `Attempts on ${dayLabel(selectedDate)}` : "Your latest 30 attempts"}
      action={<ViewToggle label="Attempts view" value={view} onChange={setView} options={[{ value: "table", label: "Table" }, { value: "cards", label: "Cards" }]} />}
      bodyClassName="p-0"
    >
      {!disabled && (
        <div className="border-b border-line px-4 py-3">
          <FilterToolbar
            label="Attempt filters"
            filters={chips}
            onRemove={(id) => (id === "date" ? onClearDate() : setFilters((f) => f.filter((x) => x.id !== id)))}
            onClearAll={() => {
              setFilters([]);
              onClearDate();
            }}
            addFilter={{
              fields: FIELDS,
              onAdd: (chip) => setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]),
            }}
          />
        </div>
      )}
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <Skeleton className="m-4 h-[200px]" />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Hand />}
          title={disabled ? "No attempts yet" : "No attempts match"}
          description={disabled ? "Every sign you try with the camera is listed here." : "Try removing a filter or picking another day."}
          action={disabled ? <ButtonLink variant="primary" href="/dashboard/lessons">Practise a sign</ButtonLink> : undefined}
        />
      ) : view === "table" ? (
        <div className="overflow-x-auto">
          <SortableDataTable
            caption="Recent attempts"
            rowKey="id"
            rows={rows as unknown as Record<string, unknown>[]}
            itemName={{ one: "attempt", other: "attempts" }}
            columns={[
              { key: "signLabel", label: "Target", render: (v) => <span className="font-medium text-fg">{String(v)}</span> },
              { key: "predictedLabel", label: "Recognised as" },
              { key: "confidence", label: "Confidence", numeric: true, sortable: true, render: (v) => `${v}%` },
              { key: "correct", label: "Result", render: (v) => (v ? <Badge tone="positive">Correct</Badge> : <Badge tone="neutral">Missed</Badge>) },
              { key: "createdAt", label: "When", sortable: true, render: (v) => <span className="text-xs text-fg-subtle">{timeAgo(String(v))}</span> },
            ]}
            defaultSort={{ key: "createdAt", direction: "desc" }}
          />
        </div>
      ) : (
        <ul className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line bg-panel p-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-subtle text-lg font-semibold text-fg">{a.signLabel}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {a.correct ? <Badge tone="positive">Correct</Badge> : <Badge tone="neutral">Missed</Badge>}
                  <span className="text-xs tabular-nums text-fg-subtle">{a.confidence}%</span>
                </div>
                <p className="mt-1 truncate text-xs text-fg-subtle">
                  Read as {a.predictedLabel} · {timeAgo(a.createdAt)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
