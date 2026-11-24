import { cache } from "react";
import { prisma } from "./prisma";
import { computeUserStats } from "./stats";
import { levelForXp } from "./gamification";
import { dailyActivity, longestStreak } from "./progress-analytics";
import { displayName } from "./community";

/**
 * Data for a learner's public profile (/u/[username]). Returns null unless the
 * username exists and the learner's profile visibility is public. Never
 * includes email, Clerk id or individual attempts.
 */
export interface PublicProfile {
  name: string;
  username: string;
  avatarId: number;
  bio: string | null;
  level: number;
  xp: number;
  joinedAt: string;
  streakDays: number;
  stats: { mastered: number; accuracy: number; attempts: number; activeDays: number; longestStreak: number };
  heatmap: { date: string; count: number }[];
  pinned: { key: string; name: string; description: string; unlockedAt: string }[];
}

export const USERNAME_RE = /^[a-z0-9_]{3,30}$/;

export const getPublicProfile = cache(async (raw: string): Promise<PublicProfile | null> => {
  const username = raw.toLowerCase();
  if (!USERNAME_RE.test(username)) return null;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      username: true,
      avatarId: true,
      bio: true,
      xp: true,
      streakDays: true,
      createdAt: true,
      settings: { select: { profileVisibility: true } },
    },
  });
  if (!user || !user.username || (user.settings?.profileVisibility ?? "public") !== "public") return null;

  const now = new Date();
  const since = new Date(now.getTime() - 366 * 86_400_000);
  const [stats, history, pins] = await Promise.all([
    computeUserStats(user.id),
    prisma.recognitionAttempt.findMany({
      where: { userId: user.id, correct: true, createdAt: { gte: since } },
      select: { createdAt: true, correct: true, signLabel: true, lessonType: true },
    }),
    prisma.userAchievement.findMany({
      where: { userId: user.id, pinnedAt: { not: null }, unlockedAt: { not: null } },
      orderBy: { pinnedAt: "asc" },
      take: 4,
      select: { unlockedAt: true, achievement: { select: { key: true, name: true, description: true } } },
    }),
  ]);
  const heatmap = dailyActivity(history, now, 365);

  return {
    name: displayName(user),
    username: user.username,
    avatarId: user.avatarId,
    bio: user.bio,
    level: levelForXp(user.xp),
    xp: user.xp,
    joinedAt: user.createdAt.toISOString(),
    streakDays: user.streakDays,
    stats: {
      mastered: stats.lessonsCompleted,
      accuracy: Math.round(stats.overallAccuracy * 100),
      attempts: stats.totalAttempts,
      activeDays: heatmap.filter((d) => d.count > 0).length,
      longestStreak: longestStreak(heatmap),
    },
    heatmap,
    pinned: pins.map((p) => ({ ...p.achievement, unlockedAt: p.unlockedAt!.toISOString() })),
  };
});

/** Usernames of learners with a public profile, for the sitemap. */
export async function publicProfileUsernames(): Promise<string[]> {
  const users = await prisma.user.findMany({
    where: {
      username: { not: null },
      OR: [{ settings: { is: null } }, { settings: { is: { profileVisibility: "public" } } }],
    },
    select: { username: true },
    take: 5000,
  });
  return users.map((u) => u.username!).filter(Boolean);
}
