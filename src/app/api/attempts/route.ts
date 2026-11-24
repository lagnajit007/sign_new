import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOrCreateUser } from '@/lib/user';
import { computeUserStats } from '@/lib/stats';
import {
  applyAttempt,
  computeStreak,
  criteriaProgress,
  isCriteriaMet,
  levelForXp,
  RECOGNITION_CONFIDENCE_THRESHOLD,
  REPEAT_XP_COOLDOWN_MS,
  repeatXpAllowed,
} from '@/lib/gamification';
import { serverScoringEnabled } from '@/lib/scoring-policy';
import { isValidFeatures, recognize } from '@/lib/recognizer';
import { challengeCount, periodStart } from '@/lib/challenges';
import { apiError, readJson, securityLog } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const NUMBERS = '0123456789'.split('');

/** Per-user write budget: at most this many attempts per window. */
const RATE_LIMIT_COUNT = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;

interface AttemptBody {
  signLabel?: unknown;
  lessonType?: unknown;
  /** 42 hand-shape features (see landmarksToFeatures). */
  features?: unknown;
}

/**
 * Record a recognition attempt. The client sends the hand-shape features, not a
 * verdict: the server runs the recognizer itself, so the result (and any XP)
 * can't be forged. Attempts are always logged; rewards require scoring to be on.
 */
export async function POST(request: Request) {
  try {
    const user = await getOrCreateUser();
    if (!user) return apiError('Unauthorized', 401);

    const read = await readJson(request, 4_096);
    if (!read.ok) return read.response;
    if (!read.body || typeof read.body !== 'object' || Array.isArray(read.body)) {
      return apiError('Missing or invalid attempt fields', 400);
    }
    const { signLabel, lessonType, features } = read.body as AttemptBody;
    const allowed = lessonType === 'alphabet' ? ALPHABET : lessonType === 'number' ? NUMBERS : [];
    if (typeof signLabel !== 'string' || typeof lessonType !== 'string' || !allowed.includes(signLabel)) {
      return apiError('Missing or invalid attempt fields', 400);
    }
    if (!isValidFeatures(features)) {
      return apiError('features must be 42 hand-shape values between 0 and 1', 400);
    }
    const { prediction: predictedLabel, confidence } = recognize(features);

    const scoring = serverScoringEnabled();

    const correct = predictedLabel === signLabel && confidence >= RECOGNITION_CONFIDENCE_THRESHOLD;
    const now = new Date();

    const result = await prisma.$transaction(
      async (tx) => {
        // 0) One attempt at a time per user, so the rate limit and the repeat-XP
        //    cap below can't be raced by firing requests in parallel.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;

        // Per-user rate limit backed by the attempts table (works on serverless).
        const recent = await tx.recognitionAttempt.count({
          where: { userId: user.id, createdAt: { gte: new Date(now.getTime() - RATE_LIMIT_WINDOW_MS) } },
        });
        if (recent >= RATE_LIMIT_COUNT) return { limited: true as const };

        if (!scoring) {
          await tx.recognitionAttempt.create({
            data: { userId: user.id, signLabel, lessonType, predictedLabel, confidence, correct },
          });
          return null;
        }

        // 1) Per-sign progress, and whether a repeat of a mastered sign may still pay XP.
        const existing = await tx.signProgress.findUnique({
          where: { userId_signLabel: { userId: user.id, signLabel } },
        });
        const wasAlreadyCompleted = existing?.completed ?? false;
        const isRepeat = correct && wasAlreadyCompleted;
        let repeatAllowed = true;
        if (isRepeat) {
          const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
          const [lastRepeat, today] = await Promise.all([
            tx.recognitionAttempt.findFirst({
              where: { userId: user.id, signLabel, isRepeat: true, xpAwarded: { gt: 0 }, createdAt: { gte: new Date(now.getTime() - REPEAT_XP_COOLDOWN_MS) } },
              orderBy: { createdAt: 'desc' },
              select: { createdAt: true },
            }),
            tx.recognitionAttempt.aggregate({
              where: { userId: user.id, isRepeat: true, createdAt: { gte: dayStart } },
              _sum: { xpAwarded: true },
            }),
          ]);
          repeatAllowed = repeatXpAllowed({ lastRepeatAt: lastRepeat?.createdAt ?? null, repeatXpToday: today._sum.xpAwarded ?? 0, now });
        }
        const outcome = applyAttempt({ correct, confidence, wasAlreadyCompleted, repeatAllowed });
        const completesNow = correct && !wasAlreadyCompleted;
        if (outcome.capped) securityLog('repeat-xp capped', { userId: user.id, signLabel });

        // 2) Learning log, with the XP this attempt actually paid.
        await tx.recognitionAttempt.create({
          data: { userId: user.id, signLabel, lessonType, predictedLabel, confidence, correct, isRepeat, xpAwarded: outcome.xpGained },
        });

        await tx.signProgress.upsert({
          where: { userId_signLabel: { userId: user.id, signLabel } },
          update: {
            attempts: { increment: 1 },
            bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, confidence),
            ...(completesNow ? { completed: true, completedAt: now } : {}),
          },
          create: {
            userId: user.id,
            signLabel,
            lessonType,
            attempts: 1,
            bestAccuracy: confidence,
            completed: completesNow,
            completedAt: completesNow ? now : null,
          },
        });

        // 3) XP (atomic increment) and streak.
        const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
        const streakDays = computeStreak(fresh.streakDays, fresh.lastActiveDate, now);
        await tx.user.update({
          where: { id: user.id },
          data: { xp: { increment: outcome.xpGained }, streakDays, lastActiveDate: now },
        });

        // 4) Challenges: pay each reward once per period window.
        let bonusXp = 0;
        const completedChallenges: { key: string; name: string; rewardXp: number }[] = [];
        const challenges = await tx.challenge.findMany();
        for (const ch of challenges) {
          const count = await challengeCount(tx, user.id, ch.key, ch.period, streakDays, now);
          const progress = Math.min(count, ch.goal);
          await tx.userChallenge.upsert({
            where: { userId_challengeId: { userId: user.id, challengeId: ch.id } },
            update: {},
            create: { userId: user.id, challengeId: ch.id, progress },
          });
          if (count >= ch.goal) {
            const claimed = await tx.userChallenge.updateMany({
              where: {
                userId: user.id,
                challengeId: ch.id,
                OR: [{ completedAt: null }, { completedAt: { lt: periodStart(ch.period, now) } }],
              },
              data: { completed: true, completedAt: now, progress },
            });
            if (claimed.count === 1) {
              bonusXp += ch.rewardXp;
              completedChallenges.push({ key: ch.key, name: ch.name, rewardXp: ch.rewardXp });
            }
          } else {
            await tx.userChallenge.update({
              where: { userId_challengeId: { userId: user.id, challengeId: ch.id } },
              data: { progress },
            });
          }
        }

        // 5) Achievements: conditional update so each unlock is paid exactly once.
        const stats = await computeUserStats(user.id, tx);
        const unlockedAchievements: { key: string; name: string; xpReward: number }[] = [];
        const catalog = await tx.achievement.findMany();
        for (const ach of catalog) {
          const progress = criteriaProgress(ach.criteriaType, ach.criteriaValue, stats);
          await tx.userAchievement.upsert({
            where: { userId_achievementId: { userId: user.id, achievementId: ach.id } },
            update: {},
            create: { userId: user.id, achievementId: ach.id, progress },
          });
          if (isCriteriaMet(ach.criteriaType, ach.criteriaValue, stats)) {
            const claimed = await tx.userAchievement.updateMany({
              where: { userId: user.id, achievementId: ach.id, unlockedAt: null },
              data: { unlockedAt: now, progress: 100 },
            });
            if (claimed.count === 1) {
              bonusXp += ach.xpReward;
              unlockedAchievements.push({ key: ach.key, name: ach.name, xpReward: ach.xpReward });
            }
          } else {
            await tx.userAchievement.updateMany({
              where: { userId: user.id, achievementId: ach.id, unlockedAt: null },
              data: { progress },
            });
          }
        }

        // 6) Bonus XP and level.
        const afterXp = await tx.user.update({
          where: { id: user.id },
          data: { xp: { increment: bonusXp } },
          select: { xp: true },
        });
        const level = levelForXp(afterXp.xp);
        await tx.user.update({ where: { id: user.id }, data: { level } });

        return {
          xpGained: outcome.xpGained + bonusXp,
          totalXp: afterXp.xp,
          level,
          leveledUp: level > fresh.level,
          streakDays,
          newlyCompleted: outcome.newlyCompleted,
          xpCapped: outcome.capped,
          unlockedAchievements,
          completedChallenges,
        };
      },
      { timeout: 15_000, maxWait: 5_000 },
    );

    if (result && 'limited' in result) {
      securityLog('attempts rate-limited', { userId: user.id });
      return apiError('Too many attempts, slow down a little', 429);
    }
    if (!result) {
      return NextResponse.json({ error: null, scoringEnabled: false, correct, predictedLabel, confidence, xpGained: 0 });
    }

    return NextResponse.json({ error: null, scoringEnabled: true, correct, predictedLabel, confidence, ...result });
  } catch (err) {
    console.error('[api/attempts] failed', err);
    return apiError('Failed to record attempt', 500);
  }
}

/**
 * The signed-in learner's attempts, newest first, for the Recent attempts list.
 * `?result=correct|missed&type=letter|number&date=YYYY-MM-DD&limit=1..100`
 */
export async function GET(request: Request) {
  const user = await getOrCreateUser();
  if (!user) return apiError('Unauthorized', 401);

  const url = new URL(request.url);
  const result = url.searchParams.get('result');
  const type = url.searchParams.get('type');
  const date = url.searchParams.get('date');
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 50, 1), 100);
  if (result && result !== 'correct' && result !== 'missed') return apiError('result must be correct or missed', 400);
  if (type && type !== 'letter' && type !== 'number') return apiError('type must be letter or number', 400);
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return apiError('date must be YYYY-MM-DD', 400);

  const start = date ? new Date(`${date}T00:00:00Z`) : null;
  const attempts = await prisma.recognitionAttempt.findMany({
    where: {
      userId: user.id,
      ...(result ? { correct: result === 'correct' } : {}),
      ...(type ? { lessonType: type === 'letter' ? 'alphabet' : 'number' } : {}),
      ...(start ? { createdAt: { gte: start, lt: new Date(start.getTime() + 86_400_000) } } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, signLabel: true, lessonType: true, predictedLabel: true, confidence: true, correct: true, createdAt: true },
  });

  return NextResponse.json({
    error: null,
    attempts: attempts.map((a) => ({ ...a, confidence: Math.round(a.confidence * 100) })),
  });
}
