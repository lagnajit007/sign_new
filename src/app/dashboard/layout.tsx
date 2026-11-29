"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AppUserMenu } from "@/components/app/user-menu";
import { MotionConfig } from "motion/react";
import { useTheme } from "next-themes";
import {
  Award,
  BookOpen,
  Hand,
  LayoutDashboard,
  LineChart,
  Moon,
  Settings,
  Sun,
  Target,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import {
  DashboardButton,
  DashboardShell,
  type DashboardShellNavItem,
  type DashboardShellNavSection,
} from "@/components/block/dashboard-shell";
import { useApi } from "@/hooks/use-api";
import { Flame } from "@/components/art/flame";
import { cn } from "@/lib/utils";

const NAVIGATION: DashboardShellNavSection[] = [
  {
    id: "learn",
    title: "Learn",
    items: [
      { id: "/dashboard", label: "Overview", icon: LayoutDashboard, href: "/dashboard" },
      { id: "/dashboard/lessons", label: "Lessons", icon: BookOpen, href: "/dashboard/lessons" },
      { id: "/dashboard/lessons/interactive", label: "Practice", icon: Hand, href: "/dashboard/lessons/interactive" },
    ],
  },
  {
    id: "progress",
    title: "Progress",
    items: [
      { id: "/dashboard/progress", label: "Progress", icon: LineChart, href: "/dashboard/progress" },
      { id: "/dashboard/challenges", label: "Challenges", icon: Target, href: "/dashboard/challenges" },
      { id: "/dashboard/achievements", label: "Achievements", icon: Award, href: "/dashboard/achievements" },
    ],
  },
  {
    id: "community",
    title: "Community",
    items: [
      { id: "/dashboard/leaderboard", label: "Leaderboard", icon: Trophy, href: "/dashboard/leaderboard" },
      { id: "/dashboard/community", label: "Activity", icon: Users, href: "/dashboard/community" },
    ],
  },
];

const SECONDARY: DashboardShellNavItem[] = [
  { id: "/dashboard/profile", label: "Profile", icon: UserRound, href: "/dashboard/profile" },
  { id: "/dashboard/settings", label: "Settings", icon: Settings, href: "/dashboard/settings" },
];

const ALL_ITEMS = [...NAVIGATION.flatMap((s) => s.items), ...SECONDARY];

/** Longest href prefix wins, so /dashboard/lessons/interactive → Practice. */
function activeItemFor(pathname: string): DashboardShellNavItem | undefined {
  return ALL_ITEMS.filter((i) => i.href && (pathname === i.href || pathname.startsWith(`${i.href}/`))).sort(
    (a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0),
  )[0];
}

interface Me {
  name: string | null;
  xp: number;
  level: number;
  levelFloorXp: number;
  nextLevelXp: number;
  streakDays: number;
}

interface Prefs {
  reducedMotion: boolean;
  fontScale: number;
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <DashboardButton
      variant="ghost"
      size="icon"
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </DashboardButton>
  );
}

/**
 * Level and streak, in the sidebar footer: a warm yellow card (streak is the one warm accent in the app) with
 * a red-to-orange XP bar. Hovering or focusing it sweeps a band of light across and stokes the flame
 * (globals.css, .sj-streak-card). A zero-day streak gets a paler card and a grey flame.
 */
function LevelCard({ me, failed }: { me: Me | null; failed: boolean }) {
  if (failed && !me) return null;
  if (!me) return <div className="h-[86px] animate-pulse rounded-xl bg-(--obsidian-dashboard-shell-muted)" />;
  const span = Math.max(1, me.nextLevelXp - me.levelFloorXp);
  const pct = Math.min(100, Math.max(0, ((me.xp - me.levelFloorXp) / span) * 100));
  const cold = me.streakDays === 0;
  const days = `${me.streakDays} day${me.streakDays === 1 ? "" : "s"}`;
  return (
    <Link
      href="/dashboard/progress"
      aria-label={`Level ${me.level}, ${days} streak, ${me.xp.toLocaleString()} of ${me.nextLevelXp.toLocaleString()} XP. Open progress`}
      className={cn("sj-streak-card relative block overflow-hidden rounded-xl p-3.5 text-[12px]", cold && "sj-streak-card--cold")}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#1c1a12]">Level {me.level}</span>
        <span className="flex items-center gap-1 text-[13px] text-[#4a4330]">
          <span className="sj-streak-flame">
            <Flame size={13} animated={!cold} dim={cold} />
          </span>
          {days}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Progress to next level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/75 shadow-[inset_0_0_0_1px_rgb(180_130_0/0.15)]"
      >
        <div className="sj-streak-fill h-full rounded-full" style={{ width: `${Math.max(pct, 4)}%` }} />
      </div>
      <div className="mt-2 font-medium tabular-nums text-[#9c330a]">
        {me.xp.toLocaleString()} / {me.nextLevelXp.toLocaleString()} XP
      </div>
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const active = activeItemFor(pathname);
  const me = useApi<Me>("/api/me");
  const prefs = useApi<Prefs>("/api/settings");

  // Settings page broadcasts saves so preferences apply without a reload.
  const reloadPrefs = prefs.reload;
  useEffect(() => {
    window.addEventListener("sanjog:settings", reloadPrefs);
    return () => window.removeEventListener("sanjog:settings", reloadPrefs);
  }, [reloadPrefs]);

  // Apply saved accessibility preferences.
  useEffect(() => {
    const root = document.documentElement;
    const scale = prefs.data?.fontScale ?? 100;
    if (scale !== 100) {
      root.dataset.fontScale = String(scale);
      root.style.setProperty("--sj-font-scale", String(scale / 100));
    } else {
      delete root.dataset.fontScale;
      root.style.removeProperty("--sj-font-scale");
    }
  }, [prefs.data?.fontScale]);

  // Persist sidebar width between visits.
  const [sidebarWidth, setSidebarWidth] = useState(220);
  useEffect(() => {
    const saved = Number(localStorage.getItem("sanjog:sidebar-width"));
    if (saved >= 180 && saved <= 400) setSidebarWidth(saved);
  }, []);

  const brand = useMemo(
    () => ({
      name: "Sanjog",
      logo: <Image src="/S-logo.svg" alt="" width={20} height={20} className="size-5 dark:invert" />,
      wordmark: (
        <>
          <Image src="/brand/sanjog-logo-lightmode.svg" alt="" width={318} height={115} priority className="h-[22px] w-auto dark:hidden" />
          <Image src="/brand/sanjog-logo-darkmode.svg" alt="" width={318} height={115} priority className="hidden h-[22px] w-auto dark:block" />
        </>
      ),
    }),
    [],
  );

  return (
    <MotionConfig reducedMotion={prefs.data?.reducedMotion ? "always" : "user"}>
      <div data-surface="app" data-reduced-motion={prefs.data?.reducedMotion ? "" : undefined} className="h-dvh bg-canvas">
        <DashboardShell
          brand={brand}
          navigation={NAVIGATION}
          secondaryNavigation={SECONDARY}
          activeItemId={active?.id}
          linkComponent={Link}
          title={active?.label ?? "Dashboard"}
          headerActions={
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <div className="ml-1 flex items-center">
                <AppUserMenu />
              </div>
            </div>
          }
          sidebarFooter={<LevelCard me={me.data} failed={Boolean(me.error)} />}
          sidebarWidth={sidebarWidth}
          onSidebarWidthChange={(w) => {
            setSidebarWidth(w);
            localStorage.setItem("sanjog:sidebar-width", String(w));
          }}
          navigationLabel="Main"
        >
          {children}
        </DashboardShell>
      </div>
    </MotionConfig>
  );
}
