"use client";

import SegmentedControl from "@/components/arc/segmented-control/segmented-control";

/** Two views of the same collection (Table / Cards, Grid / List). Arc segmented control. */
export function ViewToggle<T extends string>({
  value,
  onChange,
  options,
  label = "View",
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label?: string;
}) {
  // Pinned right: when filters wrap at medium widths the toggle stays with its toolbar instead of dropping to the left.
  return (
    <div className="ml-auto shrink-0">
      <SegmentedControl label={label} options={options} value={value} onValueChange={(v) => onChange(v as T)} />
    </div>
  );
}
