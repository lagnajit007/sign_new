import { levelForXp } from "./gamification";

/**
 * Data for the landing page's product preview: the real dashboard components
 * rendered with fixed example numbers (labelled as an example on the page).
 * Static, so the marketing page needs no database and no sample accounts.
 */

export interface LandingPreview {
  learner: { name: string; avatarId: number; xp: number; level: number; streakDays: number };
  stats: { mastered: number; accuracy: number; attempts: number };
  week: { label: string; total: number; highlight: number }[];
  leaders: { id: string; name: string; avatarId: number; xp: number; level: number; streakDays: number }[];
}

const LEARNERS = [
  { id: "example-1", name: "Aarav Mehta", avatarId: 3, xp: 1840, streakDays: 12 },
  { id: "example-2", name: "Priya Nair", avatarId: 7, xp: 1610, streakDays: 9 },
  { id: "example-3", name: "Rohan Das", avatarId: 11, xp: 1275, streakDays: 5 },
  { id: "example-4", name: "Meera Iyer", avatarId: 14, xp: 990, streakDays: 4 },
  { id: "example-5", name: "Kabir Sen", avatarId: 5, xp: 720, streakDays: 2 },
];

// One plausible week for the first learner: attempts per day, and how many were correct.
const WEEK: [string, number, number][] = [
  ["Mon", 38, 29],
  ["Tue", 52, 43],
  ["Wed", 21, 17],
  ["Thu", 64, 55],
  ["Fri", 47, 38],
  ["Sat", 29, 24],
  ["Sun", 58, 49],
];

const PREVIEW: LandingPreview = {
  learner: { ...LEARNERS[0], level: levelForXp(LEARNERS[0].xp) },
  stats: { mastered: 24, accuracy: 81, attempts: 412 },
  week: WEEK.map(([label, total, highlight]) => ({ label, total, highlight })),
  leaders: LEARNERS.map((u) => ({ ...u, level: levelForXp(u.xp) })),
};

export function getLandingPreview(): LandingPreview {
  return PREVIEW;
}
