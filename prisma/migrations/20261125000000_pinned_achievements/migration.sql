-- Achievements a learner pins to their profile (at most 4, unlocked only; enforced in the API).

-- AlterTable
ALTER TABLE "UserAchievement" ADD COLUMN "pinnedAt" TIMESTAMP(3);
