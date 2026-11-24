/** Unit tests for the security helpers. Run: npm run test:security */
import assert from "node:assert/strict";
import { safeRedirect } from "../src/components/auth/safe-redirect";
import {
  applyAttempt,
  REPEAT_XP_COOLDOWN_MS,
  REPEAT_XP_DAILY_CAP,
  repeatXpAllowed,
  XP_PER_CORRECT_SIGN,
  XP_SIGN_MASTERED_BONUS,
} from "../src/lib/gamification";
import { buildActivity, MAX_PINS, validatePins } from "../src/lib/profile";

const tests: [string, () => void][] = [];
const test = (name: string, fn: () => void) => tests.push([name, fn]);

test("safeRedirect keeps same-site paths, query and hash", () => {
  assert.equal(safeRedirect("/dashboard/progress"), "/dashboard/progress");
  assert.equal(safeRedirect("/dashboard?view=cards#top"), "/dashboard?view=cards#top");
  assert.equal(safeRedirect(["/dashboard/lessons", "/x"]), "/dashboard/lessons");
});

test("safeRedirect falls back for anything that could leave the site", () => {
  const bad = [
    undefined,
    "",
    "dashboard",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r//evil.example",
    "\t//evil.example",
    "javascript:alert(1)",
    "/" + "a".repeat(3000),
  ];
  for (const value of bad) assert.equal(safeRedirect(value), "/dashboard", JSON.stringify(value));
});

test("safeRedirect leaves encoded characters encoded (no decoding into //)", () => {
  assert.equal(safeRedirect("/%2F%2Fevil.example"), "/%2F%2Fevil.example");
});

const NOW = new Date("2026-11-24T12:00:00Z");

test("repeat XP pays when there is no recent repeat and the daily cap has room", () => {
  assert.equal(repeatXpAllowed({ lastRepeatAt: null, repeatXpToday: 0, now: NOW }), true);
  assert.equal(repeatXpAllowed({ lastRepeatAt: new Date(NOW.getTime() - REPEAT_XP_COOLDOWN_MS), repeatXpToday: 0, now: NOW }), true);
});

test("repeat XP waits out the per-sign cooldown", () => {
  assert.equal(repeatXpAllowed({ lastRepeatAt: new Date(NOW.getTime() - 5_000), repeatXpToday: 0, now: NOW }), false);
});

test("repeat XP stops at the daily cap", () => {
  assert.equal(repeatXpAllowed({ lastRepeatAt: null, repeatXpToday: REPEAT_XP_DAILY_CAP - XP_PER_CORRECT_SIGN, now: NOW }), true);
  assert.equal(repeatXpAllowed({ lastRepeatAt: null, repeatXpToday: REPEAT_XP_DAILY_CAP, now: NOW }), false);
});

test("first mastery always pays, even when repeats are capped", () => {
  const out = applyAttempt({ correct: true, confidence: 0.9, wasAlreadyCompleted: false, repeatAllowed: false });
  assert.deepEqual(out, { xpGained: XP_PER_CORRECT_SIGN + XP_SIGN_MASTERED_BONUS, newlyCompleted: true, capped: false });
});

test("a capped repeat pays nothing and says so; misses are never 'capped'", () => {
  assert.deepEqual(applyAttempt({ correct: true, confidence: 0.9, wasAlreadyCompleted: true, repeatAllowed: false }), { xpGained: 0, newlyCompleted: false, capped: true });
  assert.deepEqual(applyAttempt({ correct: true, confidence: 0.9, wasAlreadyCompleted: true, repeatAllowed: true }), { xpGained: XP_PER_CORRECT_SIGN, newlyCompleted: false, capped: false });
  assert.deepEqual(applyAttempt({ correct: false, confidence: 0.9, wasAlreadyCompleted: true, repeatAllowed: false }), { xpGained: 0, newlyCompleted: false, capped: false });
});

test("pins: earned achievements only, at most MAX_PINS, duplicates collapse", () => {
  const unlocked = ["first-step", "quick-learner", "lessons-10", "number-whiz", "alphabet-master"];
  assert.deepEqual(validatePins(["first-step", "first-step", "number-whiz"], unlocked), { ok: true, keys: ["first-step", "number-whiz"] });
  assert.deepEqual(validatePins([], unlocked), { ok: true, keys: [] });
  assert.equal(validatePins(unlocked, unlocked).ok, false);
  assert.equal(MAX_PINS, 4);
  assert.equal(validatePins(["week-warrior"], unlocked).ok, false);
  assert.equal(validatePins("first-step", unlocked).ok, false);
  assert.equal(validatePins([1, 2], unlocked).ok, false);
});

test("activity: newest first across kinds, limited, undated rows skipped", () => {
  const d = (s: string) => new Date(`2026-11-${s}T10:00:00Z`);
  const out = buildActivity(
    {
      mastered: [{ signLabel: "R", lessonType: "alphabet", completedAt: d("20") }, { signLabel: "3", lessonType: "number", completedAt: d("22") }, { signLabel: "Q", lessonType: "alphabet", completedAt: null }],
      achievements: [{ name: "First Step", unlockedAt: d("21") }],
      challenges: [{ name: "Daily Practice", completedAt: d("23") }],
    },
    3,
  );
  assert.deepEqual(out.map((a) => a.text), ["Completed Daily Practice", "Mastered number 3", "Earned First Step"]);
});

let failed = 0;
for (const [name, fn] of tests) {
  try {
    fn();
  } catch (err) {
    failed++;
    console.error(`✗ ${name}\n  ${(err as Error).message}`);
  }
}
console.log(`security: ${tests.length - failed}/${tests.length} passed`);
if (failed) process.exit(1);
