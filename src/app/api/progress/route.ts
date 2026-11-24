import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOrCreateUser } from '@/lib/user';
import { ALPHABET_COUNT, NUMBER_COUNT, computeUserStats } from '@/lib/stats';
import { apiError, withErrorHandling } from '@/lib/api';
import { dailyActivity, longestStreak, masteryFunnel, periodComparison, type Range } from '@/lib/progress-analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAY = 86_400_000;

/** Analytics for the progress page. `?range=week|month|year` (UTC buckets). */
export const GET = withErrorHandling('progress', async (request: Request) => {
  const user = await getOrCreateUser();
  if (!user) return apiError('Unauthorized', 401);

  const param = new URL(request.url).searchParams.get('range') ?? 'week';
  if (param !== 'week' && param !== 'month' && param !== 'year') {
    return apiError('range must be week, month or year', 400);
  }
  const range: Range = param;
  const now = new Date();

  // One pass over up to two years of attempts: the 12-month view compares with the year before.
  const since = new Date(now.getTime() - (range === 'year' ? 760 : 366) * DAY);
  const [recentAttempts, history, signProgress, stats] = await Promise.all([
    prisma.recognitionAttempt.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
    prisma.recognitionAttempt.findMany({
      where: { userId: user.id, createdAt: { gte: since } },
      select: { createdAt: true, correct: true, signLabel: true, lessonType: true },
    }),
    prisma.signProgress.findMany({ where: { userId: user.id } }),
    computeUserStats(user.id),
  ]);

  const { series, totals } = periodComparison(history, range, now);
  const activityData = series.map((d) => ({ label: d.label, attempts: d.attempts, correct: d.correct }));
  const heatmap = dailyActivity(history, now, 365);

  const completionData = [
    { id: 'alphabet', name: 'Alphabet', total: ALPHABET_COUNT, completed: stats.alphabetCompleted },
    { id: 'number', name: 'Numbers', total: NUMBER_COUNT, completed: stats.numberCompleted },
  ];

  const recentActivity = recentAttempts.map((a) => ({
    id: a.id,
    signLabel: a.signLabel,
    lessonType: a.lessonType,
    predictedLabel: a.predictedLabel,
    correct: a.correct,
    confidence: Math.round(a.confidence * 100),
    createdAt: a.createdAt,
  }));

  const weakSigns = signProgress
    .filter((p) => p.attempts > 0 && !p.completed)
    .sort((a, b) => a.bestAccuracy - b.bestAccuracy)
    .slice(0, 5)
    .map((p) => ({
      signLabel: p.signLabel,
      lessonType: p.lessonType,
      bestAccuracy: Math.round(p.bestAccuracy * 100),
      attempts: p.attempts,
    }));

  const mastered = signProgress.filter((p) => p.completed).map((p) => p.signLabel);
  const funnel = masteryFunnel(history, mastered);

  return NextResponse.json({
    error: null,
    range,
    activityData,
    series,
    totals,
    heatmap,
    longestStreak: longestStreak(heatmap),
    funnel,
    signs: signProgress.map((p) => ({
      signLabel: p.signLabel,
      lessonType: p.lessonType,
      bestAccuracy: Math.round(p.bestAccuracy * 100),
      attempts: p.attempts,
      completed: p.completed,
    })),
    completionData,
    recentActivity,
    weakSigns,
    mastered,
    summary: {
      xp: user.xp,
      lessonsCompleted: stats.lessonsCompleted,
      accuracy: Math.round(stats.overallAccuracy * 100),
      streakDays: user.streakDays,
      totalAttempts: stats.totalAttempts,
    },
  });
});
