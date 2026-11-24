"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil } from "lucide-react";
import { sendJson, useApi } from "@/hooks/use-api";
import { AVATAR_COLORS, Avatar } from "@/components/app/avatar";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";
import { Button } from "@/components/arc/button/button";
import { Input } from "@/components/arc/input/input";
import { Textarea } from "@/components/arc/textarea/textarea";
import { Alert } from "@/components/arc/alert/alert";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/arc/drawer/drawer";
import { ErrorState, PageBody, Panel, Skeleton } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

interface Me {
  name: string | null;
  username: string | null;
  email: string | null;
  bio: string | null;
  learningGoal: string | null;
  avatarId: number;
  xp: number;
  level: number;
  streakDays: number;
  createdAt: string;
  stats: { lessonsCompleted: number; totalAttempts: number; accuracy: number; challengesCompleted: number };
}

interface History {
  heatmap: { date: string; count: number }[];
  longestStreak: number;
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function ProfilePage() {
  const { data: me, error, loading, reload } = useApi<Me>("/api/me");
  const { data: history } = useApi<History>("/api/progress?range=week");

  if (error) {
    return (
      <PageBody>
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      </PageBody>
    );
  }

  if (loading && !me) {
    return (
      <PageBody className="space-y-4">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </PageBody>
    );
  }
  if (!me) return null;

  const days = history?.heatmap ?? [];
  const active = days.filter((d) => d.count > 0);
  const best = active.reduce<{ date: string; count: number } | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  const perDay = active.length ? Math.round(active.reduce((s, d) => s + d.count, 0) / active.length) : 0;

  return (
    <PageBody className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={me.name || me.username || me.email} avatarId={me.avatarId} size={56} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-medium text-fg">{me.name || "Unnamed learner"}</p>
            <p className="truncate text-[13px] text-fg-subtle">
              {me.username ? `@${me.username} · ` : ""}Level {me.level} · joined {new Date(me.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
            </p>
            {me.learningGoal && <p className="mt-1 truncate text-[13px] text-fg-muted">Goal: {me.learningGoal}</p>}
          </div>
          <EditProfile me={me} onSaved={reload} />
        </div>
      </Panel>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
        <MetricCard label="Total XP" value={me.xp} context={`Level ${me.level}`} />
        <MetricCard label="Signs mastered" value={me.stats.lessonsCompleted} suffix={" / 36"} context={`${me.stats.totalAttempts.toLocaleString()} attempts`} />
        <MetricCard label="Accuracy" value={me.stats.totalAttempts ? me.stats.accuracy : 0} suffix="%" context={me.stats.totalAttempts ? "All-time" : "No attempts yet"} />
        <MetricCard label="Challenges done" value={me.stats.challengesCompleted} context="Rewards paid once per period" />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Practice summary" description="The last 12 months">
          {!history ? (
            <Skeleton className="h-[160px] w-full" />
          ) : (
            <dl className="divide-y divide-line text-[13px]">
              {[
                ["Active days", `${active.length}`],
                ["Longest streak", `${history.longestStreak} days`],
                ["Current streak", `${me.streakDays} days`],
                ["Correct signs per active day", `${perDay}`],
                ["Best day", best ? `${best.count} on ${day(best.date)}` : "None yet"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <dt className="text-fg-muted">{k}</dt>
                  <dd className="font-medium tabular-nums text-fg">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </Panel>
        <Panel className="lg:col-span-2" title="Practice days" description="Correct signs per day">
          {!history ? (
            <Skeleton className="h-[160px] w-full" />
          ) : (
            <ActivityHeatmap days={days} label="Practice days" period="Last 12 months" unit={{ one: "correct sign", other: "correct signs" }} weekStartsOn={1} />
          )}
        </Panel>
      </div>
    </PageBody>
  );
}

/** Profile details in a drawer beside the page; saving confirms on its own button. */
function EditProfile({ me, onSaved }: { me: Me; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", username: "", bio: "", learningGoal: "", avatarId: 1 });
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm({ name: me.name ?? "", username: me.username ?? "", bio: me.bio ?? "", learningGoal: me.learningGoal ?? "", avatarId: me.avatarId });
      setState("idle");
      setProblem(null);
    }
  }, [open, me]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const patch: Record<string, unknown> = {};
    if (form.name.trim() !== (me.name ?? "")) patch.name = form.name.trim() || null;
    if (form.bio.trim() !== (me.bio ?? "")) patch.bio = form.bio.trim() || null;
    if (form.learningGoal.trim() !== (me.learningGoal ?? "")) patch.learningGoal = form.learningGoal.trim() || null;
    if (form.avatarId !== me.avatarId) patch.avatarId = form.avatarId;
    if (form.username.trim() && form.username.trim().toLowerCase() !== (me.username ?? "")) patch.username = form.username.trim();
    if (Object.keys(patch).length === 0) {
      setState("saved");
      return;
    }
    setState("saving");
    setProblem(null);
    try {
      await sendJson("/api/me", "PATCH", patch);
      setState("saved");
      onSaved();
    } catch (err) {
      setState("idle");
      setProblem((err as Error).message);
    }
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="secondary" size="sm">
          <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
          Edit profile
        </Button>
      </DrawerTrigger>
      <DrawerContent title="Edit profile" description="Your name, username and colour appear on the leaderboard and activity feed." side="right">
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {problem && <Alert tone="danger" title="Couldn't save">{problem}</Alert>}
          <Input label="Display name" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input
            label="Username"
            description="3 to 30 letters, numbers or underscores"
            pattern="[a-zA-Z0-9_]{3,30}"
            placeholder="your_name"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
          />
          <Input label="Learning goal" maxLength={200} placeholder="Sign with my family" value={form.learningGoal} onChange={(e) => setForm({ ...form, learningGoal: e.target.value })} />
          <Textarea label="Bio" maxLength={500} rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
          <fieldset className="space-y-2">
            <legend className="text-[13px] font-medium text-fg">Avatar colour</legend>
            <div className="flex flex-wrap gap-2">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.name}
                  aria-pressed={form.avatarId === c.id}
                  onClick={() => setForm({ ...form, avatarId: c.id })}
                  className={cn("grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-panel", form.avatarId === c.id && "ring-2 ring-fg")}
                  style={{ background: c.bg }}
                >
                  {form.avatarId === c.id && <Check className="size-4 text-white" aria-hidden />}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-fg-subtle">Email and password are managed in your account menu (top right).</p>
          <Button type="submit" loading={state === "saving"}>
            {state === "saved" ? (
              <>
                <Check size={16} strokeWidth={1.75} aria-hidden="true" /> Saved
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
