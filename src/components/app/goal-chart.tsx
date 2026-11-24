"use client";

import { LineChart, type LineChartDatum } from "@/components/arc/line-chart/line-chart";

/**
 * Correct signs per day against the daily goal (dashed). Arc's bar chart has
 * no target line, so the goal is a constant series on a line chart: hover or
 * arrow keys scrub both values for a day.
 */
export function GoalChart({
  days,
  goal,
  height = 200,
}: {
  days: { key: string; label: string; correct: number; attempts: number }[];
  goal: number;
  height?: number;
}) {
  const data: LineChartDatum[] = days.map((d) => ({
    key: d.key,
    label: d.label,
    values: { correct: d.correct, attempts: d.attempts, goal },
  }));
  return (
    <LineChart
      label="Correct signs per day"
      data={data}
      series={[
        { key: "correct", label: "Correct", area: true },
        { key: "attempts", label: "Attempts" },
        { key: "goal", label: "Daily goal", dashed: true },
      ]}
      defaultHiddenSeries={["attempts"]}
      categoryLabel="Day"
      unit="signs"
      height={height}
      formatValue={(v) => `${Math.round(v)}`}
    />
  );
}
