import { CalendarDays, CalendarRange, Flag, Hash, Layers, Repeat, Shapes, Target, Trophy, Type, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Line icons for achievements and challenges, chosen by key so they don't
 * depend on the emoji stored in the catalog. One set, one size, text colour.
 */
const ICONS: Record<string, LucideIcon> = {
  // Achievements
  "first-step": Flag,
  "quick-learner": Layers,
  "lessons-10": Layers,
  "number-whiz": Hash,
  "alphabet-master": Type,
  "three-day-streak": CalendarDays,
  "week-warrior": CalendarRange,
  "challenge-champion": Trophy,
  // Challenges
  "daily-practice": Target,
  "alphabet-rush": Type,
  "weekly-variety": Shapes,
  "seven-day-streak": CalendarRange,
  "number-master": Hash,
  "alphabet-complete": Type,
};

export function CatalogIcon({ catalogKey, muted = false, className }: { catalogKey: string; muted?: boolean; className?: string }) {
  const Icon = ICONS[catalogKey] ?? Repeat;
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-lg border border-line",
        muted ? "bg-canvas text-fg-subtle" : "border-brand/15 bg-brand-tint text-brand",
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.5} />
    </span>
  );
}
