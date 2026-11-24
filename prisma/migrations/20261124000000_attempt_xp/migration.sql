-- XP actually awarded per attempt (weekly leaderboard) and repeat-of-mastered-sign flag (anti-farming cooldown and daily cap).

-- AlterTable
ALTER TABLE "RecognitionAttempt" ADD COLUMN "xpAwarded" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "RecognitionAttempt" ADD COLUMN "isRepeat" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: the weekly board used to score 10 per correct attempt; keep this week's standings.
UPDATE "RecognitionAttempt" SET "xpAwarded" = 10 WHERE "correct" = true;

-- CreateIndex
CREATE INDEX "RecognitionAttempt_userId_signLabel_createdAt_idx" ON "RecognitionAttempt"("userId", "signLabel", "createdAt");
