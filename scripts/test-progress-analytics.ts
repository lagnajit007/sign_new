/** Unit tests for src/lib/progress-analytics.ts. Run: npm run test:analytics */
import assert from "node:assert/strict";
import { dailyActivity, longestStreak, masteryFunnel, periodComparison, rangeBuckets, type AttemptLite } from "../src/lib/progress-analytics";

const NOW = new Date("2026-11-24T15:00:00Z");
const at = (iso: string, correct = true, signLabel = "A", lessonType = "alphabet"): AttemptLite => ({ createdAt: new Date(iso), correct, signLabel, lessonType });
const tests: [string, () => void][] = [];
const test = (name: string, fn: () => void) => tests.push([name, fn]);

test("week buckets end today and the previous window sits right before", () => {
  const { current, previous } = rangeBuckets("week", NOW);
  assert.equal(current.length, 7);
  assert.equal(current[6].key, "2026-11-24");
  assert.equal(current[0].key, "2026-11-18");
  assert.equal(previous[6].key, "2026-11-17");
  assert.equal(previous[0].end, previous[1].start);
});

test("year buckets are 12 months ending this month, previous year aligned", () => {
  const { current, previous } = rangeBuckets("year", NOW);
  assert.equal(current.length, 12);
  assert.equal(current[11].key, "2026-11");
  assert.equal(previous[11].key, "2025-11");
});

test("period comparison counts correct per bucket and computes changes", () => {
  const attempts = [
    at("2026-11-24T08:00:00Z"), at("2026-11-24T09:00:00Z", false), at("2026-11-20T09:00:00Z"),
    at("2026-11-15T09:00:00Z"), at("2026-11-12T09:00:00Z", false),
  ];
  const { series, totals } = periodComparison(attempts, "week", NOW);
  assert.equal(series[6].correct, 1);
  assert.equal(series[6].attempts, 2);
  assert.equal(totals.correct, 2);
  assert.equal(totals.attempts, 3);
  assert.equal(totals.accuracy, 67);
  assert.equal(totals.previousCorrect, 1);
  assert.equal(totals.correctChange, 100);
  assert.equal(totals.accuracyChange, 67 - 50);
});

test("no previous activity gives null changes, not infinity", () => {
  const { totals } = periodComparison([at("2026-11-24T08:00:00Z")], "week", NOW);
  assert.equal(totals.correctChange, null);
  assert.equal(totals.accuracyChange, null);
});

test("daily activity covers 365 days oldest first and counts correct only", () => {
  const days = dailyActivity([at("2026-11-24T23:59:00Z"), at("2026-11-24T00:00:00Z"), at("2026-11-24T01:00:00Z", false), at("2024-01-01T00:00:00Z")], NOW);
  assert.equal(days.length, 365);
  assert.equal(days[364].date, "2026-11-24");
  assert.equal(days[364].count, 2);
  assert.equal(days.reduce((s, d) => s + d.count, 0), 2);
});

test("longest streak finds the longest run", () => {
  assert.equal(longestStreak([1, 1, 0, 1, 1, 1, 0].map((count) => ({ count }))), 3);
  assert.equal(longestStreak([]), 0);
});

test("funnel counts distinct signs per type", () => {
  const f = masteryFunnel([at("2026-11-01T00:00:00Z", true, "A"), at("2026-11-02T00:00:00Z", false, "A"), at("2026-11-02T00:00:00Z", false, "B"), at("2026-11-02T00:00:00Z", true, "3", "number")], ["A", "3"]);
  assert.deepEqual(f.alphabet, { attempted: 2, recognised: 1, mastered: 1 });
  assert.deepEqual(f.number, { attempted: 1, recognised: 1, mastered: 1 });
});

let failed = 0;
for (const [name, fn] of tests) {
  try { fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${(e as Error).message}`); }
}
console.log(`progress analytics: ${tests.length - failed}/${tests.length} passed`);
process.exit(failed ? 1 : 0);
