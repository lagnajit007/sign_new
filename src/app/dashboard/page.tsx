import { Award, Hand, Target, Trophy, Users } from "lucide-react";
import { CatalogIcon } from "@/components/app/catalog-icon";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { GoalChart } from "@/components/app/goal-chart";
import { redirect } from "next/navigation";
import { getOrCreateUser } from "@/lib/user";
import { computeUserStats, ALPHABET_COUNT, NUMBER_COUNT } from "@/lib/stats";
import { prisma } from "@/lib/prisma";
import { levelForXp, nextLevelXp, totalXpForLevel } from "@/lib/gamification";
import { activityUserWhere, displayName, leaderboardUserWhere, publicUserSelect } from "@/lib/community";
import { challengeCount, completedThisPeriod } from "@/lib/challenges";
import { Avatar } from "@/components/app/avatar";
import { RankMedal } from "@/components/app/leaderboard-table";
import { StatusRing } from "@/components/app/challenge-list";
import { Flame } from "@/components/art/flame";
import {
  Badge,
  ButtonLink,
  EmptyState,
  PageBody,
  Panel,
  ProgressBar,
  timeAgo,
} from "@/components/app/primitives";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview" };

const DAY = 86_400_000;
const DAILY_GOAL = 15;
const ORDER = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", ..."0123456789"];

export default async function OverviewPage() {
  const user = await getOrCreateUser();
  if (!user) redirect("/sign-in");

  const now = new Date();
  const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const weekStart = new Date(todayStart.getTime() - 6 * DAY);
  const prevWeekStart = new Date(weekStart.getTime() - 7 * DAY);

  const [stats, weekAttempts, mastered, leaders, feed, challenges, userChallenges, recentUnlocks] = await Promise.all([
    computeUserStats(user.id),
    prisma.recognitionAttempt.findMany({
      where: { userId: user.id, createdAt: { gte: prevWeekStart } },
      select: { createdAt: true, correct: true },
    }),
    prisma.signProgress.findMany({ where: { userId: user.id, completed: true }, select: { signLabel: true } }),
    prisma.user.findMany({
      where: leaderboardUserWhere(),
      orderBy: [{ xp: "desc" }, { createdAt: "asc" }],
      take: 5,
      select: publicUserSelect,
    }),
    prisma.recognitionAttempt.findMany({
      where: { correct: true, userId: { not: user.id }, user: activityUserWhere() },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { user: { select: publicUserSelect } },
    }),
    prisma.challenge.findMany({ orderBy: { rewardXp: "asc" } }),
    prisma.userChallenge.findMany({ where: { userId: user.id } }),
    prisma.userAchievement.findMany({
      where: { userId: user.id, unlockedAt: { not: null } },
      orderBy: { unlockedAt: "desc" },
      take: 3,
      include: { achievement: true },
    }),
  ]);

  const rank =
    (await prisma.user.count({ where: { AND: [leaderboardUserWhere(), { xp: { gt: user.xp } }] } })) + 1;

  // Week buckets (UTC days), plus last week for the accuracy comparison.
  const week = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(weekStart.getTime() + i * DAY);
    const inDay = weekAttempts.filter((a) => a.createdAt >= start && a.createdAt.getTime() < start.getTime() + DAY);
    return {
      key: start.toISOString().slice(0, 10),
      label: start.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      attempts: inDay.length,
      correct: inDay.filter((a) => a.correct).length,
    };
  });
  const todayCorrect = week[6].correct;
  const weekCorrect = week.reduce((s, d) => s + d.correct, 0);
  const weekTotal = week.reduce((s, d) => s + d.attempts, 0);
  const prev = weekAttempts.filter((a) => a.createdAt < weekStart);
  const weekAcc = weekTotal ? Math.round((weekCorrect / weekTotal) * 100) : null;
  const prevAcc = prev.length ? Math.round((prev.filter((a) => a.correct).length / prev.length) * 100) : null;
  const accDelta = weekAcc !== null && prevAcc !== null ? weekAcc - prevAcc : null;

  const masteredSet = new Set(mastered.map((m) => m.signLabel));
  const nextSign = ORDER.find((s) => !masteredSet.has(s)) ?? null;
  const nextSet = nextSign && /\d/.test(nextSign) ? "number" : "alphabet";

  const level = levelForXp(user.xp);
  const floor = totalXpForLevel(level);
  const next = nextLevelXp(user.xp);

  const openChallenges = await Promise.all(
    challenges
      .filter((c) => !completedThisPeriod(userChallenges.find((u) => u.challengeId === c.id)?.completedAt, c.period, now))
      .slice(0, 3)
      .map(async (c) => ({
        ...c,
        current: Math.min(c.goal, await challengeCount(prisma, user.id, c.key, c.period, user.streakDays, now)),
      })),
  );

  const nowMs = now.getTime();

  return (
    <PageBody className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[15px] font-medium text-fg">{now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</p>
          <p className="text-[13px] text-fg-subtle">
            {stats.totalAttempts === 0
              ? "Practise your first sign and your progress starts here"
              : `${weekCorrect} correct sign${weekCorrect === 1 ? "" : "s"} this week`}
          </p>
        </div>
        {nextSign && (
          <ButtonLink variant="primary" href={`/dashboard/lessons/interactive?set=${nextSet}&sign=${nextSign}`}>
            <Hand aria-hidden /> Practise “{nextSign}”
          </ButtonLink>
        )}
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
        <MetricCard
          label="Total XP"
          value={user.xp}
          context={`Level ${level} · ${Math.max(0, next - user.xp).toLocaleString()} XP to level ${level + 1}`}
        />
        <MetricCard
          label="Streak"
          value={user.streakDays}
          suffix={user.streakDays === 1 ? " day" : " days"}
          context={todayCorrect > 0 ? "Practised today" : "Practise today to keep it going"}
        />
        <MetricCard
          label="Signs mastered"
          value={stats.lessonsCompleted}
          suffix={" / " + (ALPHABET_COUNT + NUMBER_COUNT)}
          context={`${stats.alphabetCompleted} letters · ${stats.numberCompleted} numbers`}
        />
        <MetricCard
          label="Accuracy"
          value={weekAcc ?? 0}
          suffix="%"
          context={weekTotal ? `${weekCorrect} of ${weekTotal} attempts this week` : "No attempts this week"}
          change={accDelta === null ? undefined : `${accDelta >= 0 ? "+" : "−"}${Math.abs(accDelta)} pts`}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="This week"
          description={`Correct signs per day against your goal of ${DAILY_GOAL} (UTC)`}
          action={<ButtonLink variant="ghost" href="/dashboard/progress">View progress</ButtonLink>}
        >
          {stats.totalAttempts === 0 ? (
            <EmptyState
              icon={<Hand />}
              title="No practice yet"
              description="Each sign you try with the camera shows up here."
              action={<ButtonLink variant="primary" href="/dashboard/lessons">Browse lessons</ButtonLink>}
            />
          ) : (
            <GoalChart days={week} goal={DAILY_GOAL} height={190} />
          )}
        </Panel>

        <Panel title="Up next">
          {nextSign ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <div className="grid size-16 place-items-center rounded-xl bg-brand-tint font-display text-3xl font-semibold text-brand">
                  {nextSign}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg">
                    {nextSet === "number" ? "Number" : "Letter"} {nextSign}
                  </p>
                  <p className="text-xs text-fg-subtle">
                    {ORDER.indexOf(nextSign) + 1} of {ORDER.length} in the course
                  </p>
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-fg-muted">Daily goal</span>
                  <span className="tabular-nums text-fg-subtle">
                    {Math.min(todayCorrect, DAILY_GOAL)} / {DAILY_GOAL} correct
                  </span>
                </div>
                <ProgressBar value={(todayCorrect / DAILY_GOAL) * 100} label="Daily goal" />
              </div>
              <ButtonLink variant="secondary" href={`/dashboard/lessons/interactive?set=${nextSet}&sign=${nextSign}`}>
                Start practice
              </ButtonLink>
            </div>
          ) : (
            <EmptyState
              icon={<Award />}
              title="Course complete"
              description="You've mastered every sign. Keep practising to hold your streak."
            />
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Leaderboard"
          description={`You're #${rank} by lifetime XP`}
          action={<ButtonLink variant="ghost" href="/dashboard/leaderboard">See all</ButtonLink>}
          bodyClassName="p-0"
        >
          {leaders.length === 0 ? (
            <EmptyState
              icon={<Trophy />}
              title="No learners yet"
              description="Be the first on the board."
            />
          ) : (
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-line text-left text-xs text-fg-subtle">
                  <th className="w-10 px-4 py-2 font-normal">#</th>
                  <th className="px-2 py-2 font-normal">Learner</th>
                  <th className="hidden px-2 py-2 font-normal sm:table-cell">Level</th>
                  <th className="hidden px-2 py-2 font-normal sm:table-cell">Streak</th>
                  <th className="px-4 py-2 text-right font-normal">XP</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((u, i) => (
                  <tr key={u.id} className={u.id === user.id ? "border-b border-line bg-brand/[0.06] last:border-0" : "border-b border-line last:border-0"}>
                    <td className="px-4 py-2">
                      <RankMedal rank={i + 1} className="size-6 text-[11px]" />
                    </td>
                    <td className="px-2 py-2.5">
                      <span className="flex min-w-0 items-center gap-2">
                        <Avatar name={displayName(u)} avatarId={u.avatarId} />
                        <span className="truncate text-fg">{displayName(u)}</span>
                        {u.id === user.id && <Badge tone="brand">You</Badge>}
                      </span>
                    </td>
                    <td className="hidden px-2 py-2.5 tabular-nums text-fg-muted sm:table-cell">{levelForXp(u.xp)}</td>
                    <td className="hidden px-2 py-2.5 tabular-nums text-fg-muted sm:table-cell">
                      <span className="inline-flex items-center gap-1.5">
                        <Flame size={11} animated={false} dim={u.streakDays === 0} />
                        {u.streakDays}d
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-fg">{u.xp.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel
          title="Challenges"
          action={<ButtonLink variant="ghost" href="/dashboard/challenges">All</ButtonLink>}
        >
          {openChallenges.length === 0 ? (
            <EmptyState
              icon={<Target />}
              title="Today's challenges are done"
              description="New daily challenges start at midnight UTC."
            />
          ) : (
            <ul className="-my-1 divide-y divide-line">
              {openChallenges.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <StatusRing
                    c={{ name: c.name, current: c.current, goal: c.goal, completed: false, progress: Math.min(100, Math.round((c.current / c.goal) * 100)) }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{c.name}</p>
                    <p className="truncate text-xs text-fg-subtle">{c.description}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge tone="brand">+{c.rewardXp} XP</Badge>
                    <span className="text-[11px] tabular-nums text-fg-subtle">
                      {c.current}/{c.goal}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Community activity"
          action={<ButtonLink variant="ghost" href="/dashboard/community">View all</ButtonLink>}
          bodyClassName="p-0"
        >
          {feed.length === 0 ? (
            <EmptyState
              icon={<Users />}
              title="No activity from other learners yet"
              description="When someone signs a letter or number correctly, it shows up here."
            />
          ) : (
            <ul>
              {feed.map((a) => (
                <li key={a.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-0">
                  <Avatar name={displayName(a.user)} avatarId={a.user.avatarId} />
                  <span className="min-w-0 flex-1 truncate text-fg-muted">
                    <span className="text-fg">{displayName(a.user)}</span> signed{" "}
                    <span className="font-medium text-fg">“{a.signLabel}”</span> at {Math.round(a.confidence * 100)}%
                  </span>
                  <span className="shrink-0 text-xs text-fg-subtle">{timeAgo(a.createdAt, nowMs)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent achievements" action={<ButtonLink variant="ghost" href="/dashboard/achievements">All</ButtonLink>}>
          {recentUnlocks.length === 0 ? (
            <EmptyState
              icon={<Award />}
              title="No achievements yet"
              description="Master your first sign to earn “First Step”."
            />
          ) : (
            <ul className="space-y-3">
              {recentUnlocks.map((u) => (
                <li key={u.id} className="flex items-center gap-3">
                  <CatalogIcon catalogKey={u.achievement.key} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-fg">{u.achievement.name}</p>
                    <p className="truncate text-xs text-fg-subtle">{u.unlockedAt ? timeAgo(u.unlockedAt, nowMs) : ""}</p>
                  </div>
                  <span className="text-xs tabular-nums text-fg-subtle">+{u.achievement.xpReward}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </PageBody>
  );
}
