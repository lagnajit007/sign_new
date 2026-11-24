import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOrCreateUser } from '@/lib/user';
import { apiError, withErrorHandling } from '@/lib/api';
import { buildActivity } from '@/lib/profile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** The learner's last few milestones: mastered signs, earned achievements, completed challenges. */
export const GET = withErrorHandling('me/activity', async () => {
  const user = await getOrCreateUser();
  if (!user) return apiError('Unauthorized', 401);

  const take = 6;
  const [mastered, achievements, challenges] = await Promise.all([
    prisma.signProgress.findMany({
      where: { userId: user.id, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      take,
      select: { signLabel: true, lessonType: true, completedAt: true },
    }),
    prisma.userAchievement.findMany({
      where: { userId: user.id, unlockedAt: { not: null } },
      orderBy: { unlockedAt: 'desc' },
      take,
      select: { unlockedAt: true, achievement: { select: { name: true } } },
    }),
    prisma.userChallenge.findMany({
      where: { userId: user.id, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      take,
      select: { completedAt: true, challenge: { select: { name: true } } },
    }),
  ]);

  const activity = buildActivity(
    {
      mastered,
      achievements: achievements.map((a) => ({ name: a.achievement.name, unlockedAt: a.unlockedAt })),
      challenges: challenges.map((c) => ({ name: c.challenge.name, completedAt: c.completedAt })),
    },
    take,
  );
  return NextResponse.json({ error: null, activity });
});
