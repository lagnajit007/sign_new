"use client";

import { Suspense } from "react";
import { Users } from "lucide-react";
import { useApi } from "@/hooks/use-api";
import { useUrlState } from "@/hooks/use-url-state";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { Avatar } from "@/components/app/avatar";
import { ViewToggle } from "@/components/app/view-toggle";
import { ResponsiveFilters } from "@/components/app/responsive-filters";
import { Badge, ButtonLink, DemoBadge, EmptyState, ErrorState, PageBody, Panel, Skeleton, timeAgo } from "@/components/app/primitives";
import { cn } from "@/lib/utils";

interface FeedItem {
  id: string;
  isMe: boolean;
  signLabel: string;
  lessonType: string;
  confidence: number;
  createdAt: string;
  user: { name: string; username: string | null; avatarId: number; level: number; isDemo: boolean };
}

type Who = "everyone" | "me";
type Kind = "all" | "letter" | "number";

export default function CommunityPage() {
  return (
    <Suspense fallback={<PageBody><Skeleton className="h-[480px] w-full rounded-xl" /></PageBody>}>
      <Community />
    </Suspense>
  );
}

function Community() {
  const [who, setWho] = useUrlState<Who>("who", "everyone", { allowed: ["everyone", "me"] });
  const [kind, setKind] = useUrlState<Kind>("type", "all", { allowed: ["all", "letter", "number"] });
  const [view, setView] = useUrlState<"list" | "cards">("view", "list", { allowed: ["list", "cards"], persistKey: "community.view", mobileFallback: "cards" });
  const qs = new URLSearchParams({ limit: "50", ...(who === "me" ? { who } : {}), ...(kind !== "all" ? { type: kind } : {}) });
  const { data, error, loading, reload } = useApi<{ feed: FeedItem[] }>(`/api/community/feed?${qs}`);
  const feed = data?.feed ?? [];
  const ready = !!data && !(loading && !data);

  return (
    <PageBody className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Whose activity"
            options={[
              { value: "everyone", label: "Everyone" },
              { value: "me", label: "Me" },
            ]}
            value={who}
            onValueChange={(v) => setWho(v as Who)}
          />
          <ResponsiveFilters active={kind !== "all" ? 1 : 0}>
            <SegmentedControl
              label="Sign set"
              options={[
                { value: "all", label: "All signs" },
                { value: "letter", label: "Letters" },
                { value: "number", label: "Numbers" },
              ]}
              value={kind}
              onValueChange={(v) => setKind(v as Kind)}
            />
          </ResponsiveFilters>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ButtonLink href="/dashboard/settings" variant="ghost">
            Privacy settings
          </ButtonLink>
          <ViewToggle label="Activity view" value={view} onChange={setView} options={[{ value: "list", label: "List" }, { value: "cards", label: "Cards" }]} />
        </div>
      </div>

      {error ? (
        <Panel>
          <ErrorState message={error} onRetry={reload} />
        </Panel>
      ) : !ready ? (
        <Skeleton className="h-[420px] w-full rounded-xl" />
      ) : feed.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Users />}
            title={who === "me" ? "Nothing from you yet" : "No activity yet"}
            description={who === "me" ? "Signs you get right show up here." : "When learners sign letters and numbers correctly, it shows up here."}
            action={who === "me" ? <ButtonLink variant="primary" href="/dashboard/lessons">Practise a sign</ButtonLink> : undefined}
          />
        </Panel>
      ) : view === "list" ? (
        <Panel bodyClassName="p-0">
          <ul>
            {feed.map((a) => (
              <li key={a.id} className={cn("flex items-center gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-0", a.isMe && "bg-brand-tint")}>
                <Avatar name={a.user.name} avatarId={a.user.avatarId} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-fg-muted">
                    <span className="font-medium text-fg">{a.isMe ? "You" : a.user.name}</span> signed {a.lessonType === "number" ? "number" : "letter"}{" "}
                    <span className="font-medium text-fg">“{a.signLabel}”</span>
                  </p>
                  <p className="text-xs text-fg-subtle">
                    Level {a.user.level} · {a.confidence}% confidence
                  </p>
                </div>
                {a.user.isDemo && <DemoBadge />}
                <time className="shrink-0 text-xs text-fg-subtle" dateTime={a.createdAt}>
                  {timeAgo(a.createdAt)}
                </time>
              </li>
            ))}
          </ul>
        </Panel>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {feed.map((a) => (
            <li key={a.id} className={cn("flex flex-col gap-3 rounded-xl border bg-panel p-4", a.isMe ? "border-brand/40" : "border-line")}>
              <div className="flex items-center gap-2.5">
                <Avatar name={a.user.name} avatarId={a.user.avatarId} size={30} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-fg">{a.isMe ? "You" : a.user.name}</p>
                  <p className="text-xs text-fg-subtle">Level {a.user.level}</p>
                </div>
                {a.user.isDemo && <DemoBadge />}
              </div>
              <div className="flex items-end justify-between">
                <span className="font-display text-4xl font-semibold leading-none text-fg">{a.signLabel}</span>
                <div className="text-right">
                  <Badge tone="positive">{a.confidence}%</Badge>
                  <p className="mt-1 text-xs text-fg-subtle">{timeAgo(a.createdAt)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageBody>
  );
}
