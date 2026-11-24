/**
 * Pure aggregations for the progress page (UTC days). No database access, so
 * they are unit-tested in scripts/test-progress-analytics.ts.
 */

export type Range = "week" | "month" | "year";
export interface AttemptLite {
  createdAt: Date;
  correct: boolean;
  signLabel: string;
  lessonType: string;
}

const DAY = 86_400_000;
const dayStart = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
export const isoDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export interface Bucket {
  key: string;
  label: string;
  start: number;
  end: number;
}

/** Buckets for a range ending today, and the same-length window before it. */
export function rangeBuckets(range: Range, now: Date): { current: Bucket[]; previous: Bucket[] } {
  if (range === "year") {
    const month = (offset: number): Bucket => {
      const s = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1);
      const e = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset + 1, 1);
      return { key: isoDay(s).slice(0, 7), label: new Date(s).toLocaleString("en-US", { month: "short", timeZone: "UTC" }), start: s, end: e };
    };
    return {
      current: Array.from({ length: 12 }, (_, i) => month(i - 11)),
      previous: Array.from({ length: 12 }, (_, i) => month(i - 23)),
    };
  }
  const days = range === "month" ? 30 : 7;
  const today = dayStart(now);
  const day = (offset: number): Bucket => {
    const s = today + offset * DAY;
    const label =
      range === "week"
        ? new Date(s).toLocaleString("en-US", { weekday: "short", timeZone: "UTC" })
        : new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    return { key: isoDay(s), label, start: s, end: s + DAY };
  };
  return {
    current: Array.from({ length: days }, (_, i) => day(i - (days - 1))),
    previous: Array.from({ length: days }, (_, i) => day(i - (2 * days - 1))),
  };
}

function count(attempts: AttemptLite[], b: Bucket) {
  let total = 0, correct = 0;
  for (const a of attempts) {
    const t = a.createdAt.getTime();
    if (t >= b.start && t < b.end) {
      total++;
      if (a.correct) correct++;
    }
  }
  return { total, correct };
}

/** This period vs the one before, bucket by bucket, plus period totals and changes. */
export function periodComparison(attempts: AttemptLite[], range: Range, now: Date) {
  const { current, previous } = rangeBuckets(range, now);
  const series = current.map((b, i) => {
    const c = count(attempts, b);
    const p = count(attempts, previous[i]);
    return { key: b.key, label: b.label, correct: c.correct, attempts: c.total, previousCorrect: p.correct };
  });
  const sum = (bs: Bucket[]) => bs.reduce((acc, b) => { const c = count(attempts, b); return { total: acc.total + c.total, correct: acc.correct + c.correct }; }, { total: 0, correct: 0 });
  const cur = sum(current), prev = sum(previous);
  const acc = (x: { total: number; correct: number }) => (x.total ? Math.round((x.correct / x.total) * 100) : null);
  const curAcc = acc(cur), prevAcc = acc(prev);
  return {
    series,
    totals: {
      correct: cur.correct,
      attempts: cur.total,
      accuracy: curAcc,
      previousCorrect: prev.correct,
      previousAccuracy: prevAcc,
      /** Percent change in correct signs; null when there is no previous activity to compare. */
      correctChange: prev.correct ? Math.round(((cur.correct - prev.correct) / prev.correct) * 100) : null,
      /** Accuracy change in percentage points. */
      accuracyChange: curAcc !== null && prevAcc !== null ? curAcc - prevAcc : null,
    },
  };
}

/** One entry per UTC day for the last `days` days (oldest first): correct signs that day. */
export function dailyActivity(attempts: AttemptLite[], now: Date, days = 365) {
  const today = dayStart(now);
  const first = today - (days - 1) * DAY;
  const counts = new Array<number>(days).fill(0);
  for (const a of attempts) {
    if (!a.correct) continue;
    const i = Math.floor((dayStart(a.createdAt) - first) / DAY);
    if (i >= 0 && i < days) counts[i]++;
  }
  return counts.map((c, i) => ({ date: isoDay(first + i * DAY), count: c }));
}

/** Longest run of consecutive active days in a daily series. */
export function longestStreak(days: { count: number }[]) {
  let best = 0, run = 0;
  for (const d of days) {
    run = d.count > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Attempted → recognised → mastered, as distinct signs, per lesson type. */
export function masteryFunnel(attempts: AttemptLite[], masteredLabels: string[]) {
  const mastered = new Set(masteredLabels);
  const build = (type: "alphabet" | "number") => {
    const attempted = new Set<string>(), recognised = new Set<string>();
    for (const a of attempts) {
      if (a.lessonType !== type) continue;
      attempted.add(a.signLabel);
      if (a.correct) recognised.add(a.signLabel);
    }
    const isType = (s: string) => (type === "number" ? /^\d$/.test(s) : /^[A-Z]$/.test(s));
    return { attempted: attempted.size, recognised: recognised.size, mastered: [...mastered].filter(isType).length };
  };
  return { alphabet: build("alphabet"), number: build("number") };
}
