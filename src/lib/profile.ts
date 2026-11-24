/** Pure rules for the profile page: pinned achievements and the recent-activity list. */

export const MAX_PINS = 4;

/** Validates a requested set of pinned achievement keys against the ones the learner has unlocked. */
export function validatePins(input: unknown, unlockedKeys: Iterable<string>): { ok: true; keys: string[] } | { ok: false; error: string } {
  if (!Array.isArray(input) || !input.every((k) => typeof k === "string")) return { ok: false, error: "keys must be a list of achievement keys" };
  const keys = [...new Set(input as string[])];
  if (keys.length > MAX_PINS) return { ok: false, error: `Pin at most ${MAX_PINS} achievements` };
  const unlocked = new Set(unlockedKeys);
  if (keys.some((k) => !unlocked.has(k))) return { ok: false, error: "Only achievements you've earned can be pinned" };
  return { ok: true, keys };
}

export type ActivityKind = "mastered" | "achievement" | "challenge";

export interface ActivityItem {
  kind: ActivityKind;
  text: string;
  at: string;
}

/** Merges mastered signs, earned achievements and completed challenges into one newest-first list. */
export function buildActivity(
  input: {
    mastered: { signLabel: string; lessonType: string; completedAt: Date | null }[];
    achievements: { name: string; unlockedAt: Date | null }[];
    challenges: { name: string; completedAt: Date | null }[];
  },
  limit = 6,
): ActivityItem[] {
  const items: (ActivityItem & { t: number })[] = [];
  for (const m of input.mastered) {
    if (!m.completedAt) continue;
    items.push({ kind: "mastered", text: `Mastered ${m.lessonType === "number" ? "number" : "letter"} ${m.signLabel}`, at: m.completedAt.toISOString(), t: m.completedAt.getTime() });
  }
  for (const a of input.achievements) {
    if (!a.unlockedAt) continue;
    items.push({ kind: "achievement", text: `Earned ${a.name}`, at: a.unlockedAt.toISOString(), t: a.unlockedAt.getTime() });
  }
  for (const c of input.challenges) {
    if (!c.completedAt) continue;
    items.push({ kind: "challenge", text: `Completed ${c.name}`, at: c.completedAt.toISOString(), t: c.completedAt.getTime() });
  }
  return items
    .sort((a, b) => b.t - a.t)
    .slice(0, limit)
    .map(({ kind, text, at }) => ({ kind, text, at }));
}
