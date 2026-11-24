import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/app/avatar";
import { CatalogIcon } from "@/components/app/catalog-icon";
import { Panel } from "@/components/app/primitives";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { ActivityHeatmap } from "@/components/arc/activity-heatmap/activity-heatmap";
import { getPublicProfile } from "@/lib/public-profile";
import { pageMetadata } from "@/lib/seo";

type Params = { params: Promise<{ username: string }> };

const monthYear = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const profile = await getPublicProfile((await params).username);
  if (!profile) return { title: "Profile not found", robots: { index: false, follow: false } };
  return pageMetadata({
    title: `${profile.name} (@${profile.username})`,
    description: `${profile.name} practises sign language on Sanjog: level ${profile.level}, ${profile.stats.mastered} of 36 signs mastered.`,
    path: `/u/${profile.username}`,
  });
}

/** A learner's public profile: limited, read-only, only when they've set their profile to public. */
export default async function PublicProfilePage({ params }: Params) {
  const profile = await getPublicProfile((await params).username);
  if (!profile) notFound();

  return (
    <div data-surface="app" className="min-h-screen bg-canvas text-fg">
      <header className="mx-auto flex max-w-[960px] items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 rounded-lg" aria-label="Sanjog home">
          <Image src="/S-logo.svg" alt="" width={20} height={20} />
          <span className="text-[15px] font-medium">Sanjog</span>
        </Link>
        <Link href="/sign-up" className="h-9 rounded-lg bg-brand px-4 text-sm font-medium leading-9 text-brand-fg transition-colors hover:bg-brand-hover">
          Start practising free
        </Link>
      </header>

      <main className="mx-auto max-w-[960px] space-y-4 px-4 pb-16 sm:px-6">
        <Panel>
          <div className="flex flex-wrap items-center gap-5">
            <Avatar name={profile.name} avatarId={profile.avatarId} size={72} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-xl font-medium tracking-[-0.01em]">{profile.name}</h1>
              <p className="mt-0.5 text-[13px] text-fg-subtle">
                @{profile.username} · Level {profile.level} · joined {monthYear(profile.joinedAt)}
              </p>
              {profile.bio && <p className="mt-2 line-clamp-2 max-w-[60ch] text-sm text-fg-muted">{profile.bio}</p>}
            </div>
          </div>
        </Panel>

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key numbers">
          <MetricCard label="Total XP" value={profile.xp} context={`Level ${profile.level}`} />
          <MetricCard label="Signs mastered" value={profile.stats.mastered} suffix=" / 36" context="Letters and numbers" />
          <MetricCard label="Accuracy" value={profile.stats.attempts ? profile.stats.accuracy : 0} suffix="%" context={profile.stats.attempts ? "All-time" : "No attempts yet"} />
          <MetricCard label="Practice days" value={profile.stats.activeDays} context={`Longest streak ${profile.stats.longestStreak} ${profile.stats.longestStreak === 1 ? "day" : "days"}`} />
        </section>

        {profile.pinned.length > 0 && (
          <Panel title="Pinned achievements">
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {profile.pinned.map((a) => (
                <li key={a.key} className="flex items-start gap-3">
                  <CatalogIcon catalogKey={a.key} />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{a.name}</p>
                    <p className="text-xs text-fg-subtle">Earned {monthYear(a.unlockedAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel title="Practice days" description="Correct signs per day, last 12 months">
          <ActivityHeatmap days={profile.heatmap} label="Practice days" period="Last 12 months" unit={{ one: "correct sign", other: "correct signs" }} weekStartsOn={1} />
        </Panel>

        <p className="pt-4 text-center text-[13px] text-fg-subtle">
          Sanjog checks fingerspelling, A–Z and 0–9, through your webcam.{" "}
          <Link href="/" className="font-medium text-brand hover:underline">
            Practise sign language on Sanjog
          </Link>
        </p>
      </main>
    </div>
  );
}
