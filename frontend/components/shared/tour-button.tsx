"use client";

import { Compass } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { START_TOUR_EVENT } from "@/components/shared/shortcuts/keyboard-shortcuts";
import { cn } from "@/lib/utils";

/** Preference row that replays the guided tour — the touch-friendly way in, since phones have no "?" key. */
export function TourButton({ isCollapsed = false }: { isCollapsed?: boolean }) {
  const { t } = useLanguage();
  const { closeMobile } = useSidebar();
  const label = t("showMeAround", "Show me around");

  return (
    <button
      type="button"
      onClick={() => {
        closeMobile();
        // Let the drawer close before the spotlight measures its target.
        window.setTimeout(() => window.dispatchEvent(new Event(START_TOUR_EVENT)), 250);
      }}
      title={isCollapsed ? label : undefined}
      className="w-full h-10 flex items-center rounded-2xl text-xs font-semibold text-muted-foreground px-2.5 hover:bg-accent/60 hover:text-foreground cursor-pointer"
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        <Compass className="h-4 w-4" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "ml-3 text-left font-semibold text-foreground/90 whitespace-nowrap overflow-hidden transition-all duration-300",
          isCollapsed ? "w-0 opacity-0 pointer-events-none" : "w-auto opacity-100",
        )}
      >
        {label}
      </span>
    </button>
  );
}
