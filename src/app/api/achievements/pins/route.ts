import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getOrCreateUser } from '@/lib/user';
import { apiError, readJson, withErrorHandling } from '@/lib/api';
import { validatePins } from '@/lib/profile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Replace the learner's pinned achievements: `{ keys: string[] }`, at most 4, earned ones only. */
export const PUT = withErrorHandling('achievements/pins', async (request: Request) => {
  const user = await getOrCreateUser();
  if (!user) return apiError('Unauthorized', 401);

  const read = await readJson(request, 2_048);
  if (!read.ok) return read.response;
  const body = read.body as { keys?: unknown } | null;

  const unlocked = await prisma.userAchievement.findMany({
    where: { userId: user.id, unlockedAt: { not: null } },
    select: { id: true, achievement: { select: { key: true } } },
  });
  const checked = validatePins(body?.keys, unlocked.map((u) => u.achievement.key));
  if (!checked.ok) return apiError(checked.error, 400);

  const ids = unlocked.filter((u) => checked.keys.includes(u.achievement.key)).map((u) => u.id);
  const now = new Date();
  await prisma.$transaction([
    prisma.userAchievement.updateMany({ where: { userId: user.id, pinnedAt: { not: null }, id: { notIn: ids } }, data: { pinnedAt: null } }),
    prisma.userAchievement.updateMany({ where: { userId: user.id, id: { in: ids }, pinnedAt: null }, data: { pinnedAt: now } }),
  ]);

  return NextResponse.json({ error: null, pinned: checked.keys });
});
