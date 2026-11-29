"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Award, Check, Flag, Link2, Pencil, Pin, Share2, Target } from "lucide-react";
import { sendJson, useApi } from "@/hooks/use-api";
import { AVATAR_COLORS, Avatar } from "@/components/app/avatar";
import { CatalogIcon } from "@/components/app/catalog-icon";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";
import { Button } from "@/components/arc/button/button";
import { Checkbox } from "@/components/arc/checkbox/checkbox";
import { Input } from "@/components/arc/input/input";
import { Textarea } from "@/components/arc/textarea/textarea";
import { Alert } from "@/components/arc/alert/alert";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/arc/drawer/drawer";
import { writeClipboard } from "@/components/arc/lib/use-copy-feedback";
import { EmptyState, ErrorState, PageBody, Panel, Skeleton, timeAgo } from "@/components/app/primitives";
import { MAX_PINS, type ActivityItem } from "@/lib/profile";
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
  profileVisibility: "public" | "private";
  stats: { lessonsCompleted: number; totalAttempts: number; accuracy: number; challengesCompleted: number };
}

interface History {
  heatmap: { date: string; count: number }[];
  longestStreak: number;
}

interface Achievement {
  key: string;
  name: string;
  description: string;
  earned: boolean;
  pinned: boolean;
  unlockedAt: string | null;
}

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const daysLabel = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });

export default function ProfilePage() {
  const { data: me, error, loading, reload } = useApi<Me>("/api/me");
  const { data: history } = useApi<History>("/api/progress?range=week");
  const achievementsApi = useApi<{ achievements: Achievement[] }>("/api/achievements");
  const { data: activityData } = useApi<{ activity: ActivityItem[] }>("/api/me/activity");
  const [editing, setEditing] = useState(false);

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
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </PageBody>
    );
  }
  if (!me) return null;

  const days = history?.heatmap ?? [];
  const active = days.filter((d) => d.count > 0);
  const best = active.reduce<{ date: string; count: number } | null>((b, d) => (!b || d.count > b.count ? d : b), null);
  const perDay = active.length ? Math.round(active.reduce((s, d) => s + d.count, 0) / active.length) : 0;
  const achievements = achievementsApi.data?.achievements ?? [];
  const earned = achievements.filter((a) => a.earned);
  const pinned = earned.filter((a) => a.pinned);
  const activity = activityData?.activity;

  return (
    <PageBody className="space-y-4">
      <Panel>
        <div className="flex flex-wrap items-center gap-5">
          <Avatar name={me.name || me.username || me.email} avatarId={me.avatarId} size={72} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-medium tracking-[-0.01em] text-fg">{me.name || "Unnamed learner"}</h2>
            <p className="mt-0.5 truncate text-[13px] text-fg-subtle">
              {me.username ? `@${me.username} · ` : ""}Level {me.level} · joined {monthYear(me.createdAt)}
            </p>
            {me.bio ? (
              <p className="mt-2 line-clamp-2 max-w-[60ch] text-sm text-fg-muted">{me.bio}</p>
            ) : (
              <button type="button" onClick={() => setEditing(true)} className="relative mt-2 rounded text-sm after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] text-fg-subtle underline-offset-2 hover:text-fg hover:underline">
                Add a short bio
              </button>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ShareProfile me={me} onNeedUsername={() => setEditing(true)} />
            <EditProfile me={me} onSaved={reload} open={editing} setOpen={setEditing} />
          </div>
        </div>
      </Panel>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
        <MetricCard label="Total XP" value={me.xp} context={`Level ${me.level}`} />
        <MetricCard label="Signs mastered" value={me.stats.lessonsCompleted} suffix={" / 36"} context={`${me.stats.totalAttempts.toLocaleString()} attempts`} />
        <MetricCard label="Accuracy" value={me.stats.totalAttempts ? me.stats.accuracy : 0} suffix="%" context={me.stats.totalAttempts ? "All-time" : "No attempts yet"} />
        <MetricCard label="Challenges done" value={me.stats.challengesCompleted} context="Rewards paid once per period" />
      </section>

      <Panel
        title="Pinned achievements"
        description={`Up to ${MAX_PINS}, shown on your public profile`}
        action={earned.length > 0 ? <ChoosePins earned={earned} onSaved={achievementsApi.reload} /> : undefined}
      >
        {!achievementsApi.data ? (
          <Skeleton className="h-12 w-full" />
        ) : earned.length === 0 ? (
          <EmptyState icon={<Award />} title="No achievements yet" description="Achievements you earn can be pinned here." className="py-2" />
        ) : pinned.length === 0 ? (
          <p className="text-[13px] text-fg-subtle">
            Nothing pinned yet. Choose up to {MAX_PINS} of your {earned.length} achievements.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {pinned.map((a) => (
              <li key={a.key} className="flex items-start gap-3">
                <CatalogIcon catalogKey={a.key} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-fg">{a.name}</p>
                  <p className="text-xs text-fg-subtle">{a.unlockedAt ? `Earned ${monthYear(a.unlockedAt)}` : a.description}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Practice summary" description="The last 12 months">
          {!history ? (
            <Skeleton className="h-[160px] w-full" />
          ) : (
            <dl className="divide-y divide-line text-[13px]">
              {[
                ["Active days", `${active.length}`],
                ["Longest streak", daysLabel(history.longestStreak)],
                ["Current streak", daysLabel(me.streakDays)],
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
        <Panel title="Recent activity" description="Mastered signs, achievements and challenges">
          {!activity ? (
            <Skeleton className="h-[160px] w-full" />
          ) : activity.length === 0 ? (
            <EmptyState icon={<Flag />} title="Nothing here yet" description="Your mastered signs and achievements will appear here." className="py-2" />
          ) : (
            <ul className="divide-y divide-line text-[13px]">
              {activity.map((a) => (
                <li key={`${a.kind}-${a.at}-${a.text}`} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-subtle text-fg-muted">
                    {a.kind === "mastered" ? <Check className="size-3.5" /> : a.kind === "achievement" ? <Award className="size-3.5" /> : <Target className="size-3.5" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-fg">{a.text}</span>
                  <time className="shrink-0 text-xs text-fg-subtle" dateTime={a.at}>
                    {timeAgo(a.at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Practice days" description="Correct signs per day">
        {!history ? (
          <Skeleton className="h-[160px] w-full" />
        ) : (
          <ActivityHeatmap days={days} label="Practice days" period="Last 12 months" unit={{ one: "correct sign", other: "correct signs" }} weekStartsOn={1} />
        )}
      </Panel>
    </PageBody>
  );
}

/** Shares the public profile link: the system share sheet where there is one, otherwise a copy. */
function ShareProfile({ me, onNeedUsername }: { me: Me; onNeedUsername: () => void }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(t);
  }, [state]);

  if (me.profileVisibility === "private") {
    return (
      <Link href="/dashboard/settings" className="rounded text-[13px] text-fg-subtle underline-offset-2 hover:text-fg hover:underline">
        Profile is private
      </Link>
    );
  }
  if (!me.username) {
    return (
      <Button variant="secondary" size="sm" onClick={onNeedUsername}>
        <Link2 size={16} strokeWidth={1.75} aria-hidden="true" />
        Add a username to share
      </Button>
    );
  }

  const username = me.username;
  async function share() {
    const url = `${window.location.origin}/u/${username}`;
    const shareData = { title: `${me.name || username} on Sanjog`, url };
    if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(shareData))) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await writeClipboard(url);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <Button variant="secondary" size="sm" onClick={() => void share()}>
      {state === "copied" ? <Check size={16} strokeWidth={1.75} aria-hidden="true" /> : <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />}
      <span aria-live="polite">{state === "copied" ? "Link copied" : state === "failed" ? "Couldn't copy" : "Share"}</span>
    </Button>
  );
}

/** Pick up to MAX_PINS earned achievements to show on the profile. */
function ChoosePins({ earned, onSaved }: { earned: Achievement[]; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Reset the picks each time the drawer opens. Keyed on the saved pins (a string), not the
  // `earned` array, which is a new object every render and would wipe ticks as you make them.
  const savedPins = earned.filter((a) => a.pinned).map((a) => a.key).join(",");
  useEffect(() => {
    if (open) {
      setPicked(savedPins ? savedPins.split(",") : []);
      setProblem(null);
    }
  }, [open, savedPins]);

  const toggle = (key: string, on: boolean) =>
    setPicked((p) => (on ? (p.length < MAX_PINS && !p.includes(key) ? [...p, key] : p) : p.filter((k) => k !== key)));

  async function save() {
    setSaving(true);
    setProblem(null);
    try {
      await sendJson("/api/achievements/pins", "PUT", { keys: picked });
      onSaved();
      setOpen(false);
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="ghost" size="sm">
          <Pin size={16} strokeWidth={1.75} aria-hidden="true" />
          Choose
        </Button>
      </DrawerTrigger>
      <DrawerContent title="Pinned achievements" description={`Pick up to ${MAX_PINS}. They show on your profile and your public page.`} side="right">
        <div className="flex flex-col gap-4">
          {problem && (
            <Alert tone="danger" title="Couldn't save">
              {problem}
            </Alert>
          )}
          <p className="text-xs tabular-nums text-fg-subtle">
            {picked.length} of {MAX_PINS} picked
          </p>
          <ul className="flex flex-col gap-1">
            {earned.map((a) => {
              const on = picked.includes(a.key);
              const full = !on && picked.length >= MAX_PINS;
              return (
                <li key={a.key} className={cn("flex items-center gap-3 rounded-lg px-1 py-1", full && "opacity-60")}>
                  <CatalogIcon catalogKey={a.key} />
                  <Checkbox label={a.name} description={a.description} checked={on} disabled={full} onCheckedChange={(v) => toggle(a.key, v === true)} />
                </li>
              );
            })}
          </ul>
          <Button onClick={() => void save()} loading={saving}>
            Save pins
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

/** Profile details in a drawer beside the page; saving confirms on its own button. */
function EditProfile({ me, onSaved, open, setOpen }: { me: Me; onSaved: () => void; open: boolean; setOpen: React.Dispatch<React.SetStateAction<boolean>> }) {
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
          <Textarea label="Bio" description="Up to 160 characters, shown under your name" maxLength={160} rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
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
          <p className="text-xs text-fg-subtle">Email and password: Account, in the menu at the top right.</p>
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
