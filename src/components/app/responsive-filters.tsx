"use client";

import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/arc/button/button";
import { Drawer, DrawerContent, DrawerTrigger } from "@/components/arc/drawer/drawer";

/**
 * Filters inline on wider screens; on phones one Filters button opens a bottom
 * drawer with the same controls stacked, so the collection keeps the screen.
 */
export function ResponsiveFilters({ children, active = 0, title = "Filters" }: { children: ReactNode; active?: number; title?: string }) {
  return (
    <>
      <div className="hidden flex-wrap items-center gap-2 sm:flex">{children}</div>
      <div className="sm:hidden">
        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="secondary" size="sm">
              <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden="true" />
              {active ? `Filters · ${active}` : "Filters"}
            </Button>
          </DrawerTrigger>
          <DrawerContent title={title} side="bottom">
            <div className="flex flex-col items-start gap-4 pb-2">{children}</div>
          </DrawerContent>
        </Drawer>
      </div>
    </>
  );
}
