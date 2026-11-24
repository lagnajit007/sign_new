import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ── Catalogs ────────────────────────────────────────────────────────────────
// `color` is a single hex accent rendered with inline styles (no Tailwind
// class strings in the database). Every criteriaType here is evaluated
// automatically in src/lib/gamification.ts; every challenge key is evaluated
// in src/lib/challenges.ts.

const achievements = [
  { key: 'first-step', name: 'First Step', description: 'Master your first sign', category: 'beginner', icon: '🚀', color: '#F97316', xpReward: 50, criteriaType: 'lessons_completed', criteriaValue: 1 },
  { key: 'quick-learner', name: 'Quick Learner', description: 'Master 5 signs', category: 'beginner', icon: '⚡', color: '#7C3AED', xpReward: 100, criteriaType: 'lessons_completed', criteriaValue: 5 },
  { key: 'lessons-10', name: 'Dedicated Learner', description: 'Master 10 signs', category: 'commitment', icon: '📚', color: '#6366F1', xpReward: 150, criteriaType: 'lessons_completed', criteriaValue: 10 },
  { key: 'number-whiz', name: 'Number Whiz', description: 'Master all 10 number signs', category: 'intermediate', icon: '🔢', color: '#0EA5E9', xpReward: 200, criteriaType: 'number_completed', criteriaValue: 10 },
  { key: 'alphabet-master', name: 'Alphabet Master', description: 'Master all 26 letter signs', category: 'intermediate', icon: '🔤', color: '#2563EB', xpReward: 300, criteriaType: 'alphabet_completed', criteriaValue: 26 },
  { key: 'three-day-streak', name: 'On a Roll', description: 'Practice 3 days in a row', category: 'commitment', icon: '🌱', color: '#16A34A', xpReward: 75, criteriaType: 'streak_days', criteriaValue: 3 },
  { key: 'week-warrior', name: 'Week Warrior', description: 'Practice 7 days in a row', category: 'commitment', icon: '🔥', color: '#EA580C', xpReward: 150, criteriaType: 'streak_days', criteriaValue: 7 },
  { key: 'challenge-champion', name: 'Challenge Champion', description: 'Complete 10 challenges', category: 'advanced', icon: '🏆', color: '#CA8A04', xpReward: 300, criteriaType: 'challenges_completed', criteriaValue: 10 },
];

const challenges = [
  { key: 'daily-practice', name: 'Daily Practice', description: 'Sign 15 letters or numbers correctly today', category: 'daily', difficulty: 'easy', icon: '✋', color: '#7C3AED', rewardXp: 50, goal: 15, period: 'daily' },
  { key: 'alphabet-rush', name: 'Alphabet Rush', description: 'Master 3 new letter signs today', category: 'daily', difficulty: 'medium', icon: '🔤', color: '#2563EB', rewardXp: 100, goal: 3, period: 'daily' },
  { key: 'weekly-variety', name: 'Variety Week', description: 'Sign 12 different signs correctly this week', category: 'weekly', difficulty: 'medium', icon: '🎯', color: '#DB2777', rewardXp: 150, goal: 12, period: 'weekly' },
  { key: 'seven-day-streak', name: '7-Day Streak', description: 'Practice 7 days in a row', category: 'monthly', difficulty: 'medium', icon: '🔥', color: '#EA580C', rewardXp: 250, goal: 7, period: 'monthly' },
  { key: 'number-master', name: 'Number Master', description: 'Master all number signs (0–9)', category: 'milestone', difficulty: 'hard', icon: '🔢', color: '#0EA5E9', rewardXp: 300, goal: 10, period: 'none' },
  { key: 'alphabet-complete', name: 'Full Alphabet', description: 'Master all 26 letter signs', category: 'milestone', difficulty: 'hard', icon: '🏅', color: '#CA8A04', rewardXp: 500, goal: 26, period: 'none' },
];

async function seedCatalog() {
  // Remove catalog entries that no longer exist (e.g. old unearnable ones).
  await prisma.achievement.deleteMany({ where: { key: { notIn: achievements.map((a) => a.key) } } });
  await prisma.challenge.deleteMany({ where: { key: { notIn: challenges.map((c) => c.key) } } });
  for (const a of achievements) {
    await prisma.achievement.upsert({ where: { key: a.key }, update: a, create: a });
  }
  for (const c of challenges) {
    await prisma.challenge.upsert({ where: { key: c.key }, update: c, create: c });
  }
}

async function main() {
  await seedCatalog();
  console.log(`Seeded ${achievements.length} achievements and ${challenges.length} challenges.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
