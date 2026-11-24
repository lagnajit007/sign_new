"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { BookOpen, SearchX } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { ChipGroup } from "@/components/arc/chip-group/chip-group";
import { SearchField } from "@/components/arc/search-field/search-field";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";
import { Progress as ProgressMeter } from "@/components/arc/progress/progress";
import { ResponsiveFilters } from "@/components/app/responsive-filters";
import { ViewToggle } from "@/components/app/view-toggle";
import { Badge, ButtonLink, EmptyState, ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

interface ProgressResponse {
  signs: { signLabel: string; lessonType: string; bestAccuracy: number; attempts: number; completed: boolean }[];
}

type SetId = "all" | "alphabet" | "number";
type Status = "mastered" | "practising" | "new";
interface SignRow {
  sign: string;
  set: "alphabet" | "number";
  status: Status;
  bestAccuracy: number;
  attempts: number;
  [k: string]: unknown;
}

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const NUMBERS = [..."0123456789"];
const STATUS_LABEL: Record<Status, string> = { mastered: "Mastered", practising: "Practising", new: "Not started" };
const STATUS_TONE: Record<Status, "positive" | "caution" | "neutral"> = { mastered: "positive", practising: "caution", new: "neutral" };

export default function LessonsPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[480px] w-full rounded-xl" /></PageBody>}>
      <Lessons />
    </Suspense>
  );
}

function Lessons() {
  const { data, error, loading, reload } = useApi<ProgressResponse>("/api/progress");
  const [set, setSet] = useUrlState<SetId>("set", "all", { allowed: ["all", "alphabet", "number"] });
  const [view, setView] = useUrlState<"grid" | "list">("view", "grid", { allowed: ["grid", "list"], persistKey: "lessons.view" });
  const [status, setStatus] = useState<string[]>([]);
  const [query, setQuery] = useState("");

  const rows: SignRow[] = useMemo(() => {
    const bySign = new Map((data?.signs ?? []).map((s) => [s.signLabel, s]));
    return [...LETTERS, ...NUMBERS].map((sign) => {
      const p = bySign.get(sign);
      const st: Status = p?.completed ? "mastered" : p && p.attempts > 0 ? "practising" : "new";
      return { sign, set: /\d/.test(sign) ? "number" : "alphabet", status: st, bestAccuracy: p?.bestAccuracy ?? 0, attempts: p?.attempts ?? 0 };
    });
  }, [data]);

  const visible = rows.filter(
    (r) =>
      (set === "all" || r.set === set) &&
      (status.length === 0 || status.includes(r.status)) &&
      (!query.trim() || r.sign.toLowerCase() === query.trim().toLowerCase().slice(0, 1)),
  );
  const masteredCount = rows.filter((r) => r.status === "mastered").length;
  const activeFilters = (set !== "all" ? 1 : 0) + status.length + (query ? 1 : 0);
  const ready = !!data && !(loading && !data);

  const filters = (
    <>
      <SegmentedControl
        label="Sign set"
        options={[
          { value: "all", label: "All" },
          { value: "alphabet", label: "Letters" },
          { value: "number", label: "Numbers" },
        ]}
        value={set}
        onValueChange={(v) => setSet(v as SetId)}
      />
      <ChipGroup
        label="Status"
        options={[
          { value: "mastered", label: "Mastered" },
          { value: "practising", label: "Practising" },
          { value: "new", label: "Not started" },
        ]}
        value={status}
        onValueChange={setStatus}
      />
      <div className="toolbar-search w-full sm:w-72">
        <SearchField label="Find a sign" placeholder="Letter or number" value={query} onValueChange={(v) => setQuery(v.slice(0, 1))} />
      </div>
    </>
  );

  return (
    <PageBody className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] text-fg-muted">
              Pick a sign to practise with your camera. A sign is mastered once it&apos;s recognised with at least 70% confidence.
            </p>
            <div className="mt-3 flex max-w-md items-center gap-3">
              <ProgressMeter value={masteredCount} max={36} aria-label={`Course: ${masteredCount} of 36 mastered`} className="flex-1" />
              <span className="shrink-0 text-xs tabular-nums text-fg-subtle">{ready ? `${masteredCount} of 36 mastered` : "…"}</span>
            </div>
          </div>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ResponsiveFilters active={activeFilters}>{filters}</ResponsiveFilters>
        <ViewToggle label="Lessons view" value={view} onChange={setView} options={[{ value: "grid", label: "Grid" }, { value: "list", label: "List" }]} />
      </div>

      {error ? (
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      ) : !ready ? (
        <Skeleton className="h-[420px] w-full rounded-xl" />
      ) : visible.length === 0 ? (
        <Panel>
          <EmptyState
            icon={activeFilters ? <SearchX /> : <BookOpen />}
            title="No signs match"
            description="Try another status or clear the search."
            action={
              <ButtonLink variant="secondary" href="/dashboard/lessons">
                Clear filters
              </ButtonLink>
            }
          />
        </Panel>
      ) : view === "grid" ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" aria-label="Signs">
          {visible.map((r) => (
            <li key={r.sign}>
              <Link
                href={`/dashboard/lessons/interactive?set=${r.set}&sign=${r.sign}`}
                className={cn(
                  "group flex h-full flex-col rounded-xl border bg-panel p-3 transition-colors hover:border-line-strong",
                  r.status === "mastered" ? "border-brand/25" : "border-line",
                )}
                aria-label={`${r.set === "number" ? "Number" : "Letter"} ${r.sign}, ${STATUS_LABEL[r.status]}`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-display text-2xl font-semibold leading-none text-fg">{r.sign}</span>
                  <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                </div>
                <div className="my-3 grid h-20 place-items-center rounded-lg bg-subtle">
                  {r.set === "alphabet" ? (
                    <Image src={`/signs/${r.sign}.svg`} alt="" width={64} height={64} className="h-16 w-auto dark:invert" />
                  ) : (
                    <span className="font-display text-4xl font-semibold text-fg-subtle">{r.sign}</span>
                  )}
                </div>
                <div className="mt-auto flex justify-between text-xs text-fg-subtle">
                  <span className="tabular-nums">{r.attempts ? `Best ${r.bestAccuracy}%` : "No attempts"}</span>
                  <span className="tabular-nums">{r.attempts ? `${r.attempts} tries` : ""}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Panel bodyClassName="p-0">
          <div className="overflow-x-auto">
            <SortableDataTable
              caption="Signs"
              rowKey="sign"
              rows={visible}
              itemName={{ one: "sign", other: "signs" }}
              columns={[
                { key: "sign", label: "Sign", render: (v) => <span className="font-medium text-fg">{String(v)}</span> },
                { key: "set", label: "Set", render: (v) => (v === "number" ? "Number" : "Letter") },
                { key: "status", label: "Status", render: (v) => <Badge tone={STATUS_TONE[v as Status]}>{STATUS_LABEL[v as Status]}</Badge> },
                { key: "bestAccuracy", label: "Best confidence", numeric: true, sortable: true, render: (v, row) => ((row as SignRow).attempts ? `${v}%` : "No attempts") },
                { key: "attempts", label: "Attempts", numeric: true, sortable: true },
                {
                  key: "go",
                  label: "",
                  render: (_v, row) => (
                    <Link className="text-xs font-medium text-brand hover:underline" href={`/dashboard/lessons/interactive?set=${(row as SignRow).set}&sign=${(row as SignRow).sign}`}>
                      Practise
                    </Link>
                  ),
                },
              ]}
            />
          </div>
        </Panel>
      )}
    </PageBody>
  );
}
