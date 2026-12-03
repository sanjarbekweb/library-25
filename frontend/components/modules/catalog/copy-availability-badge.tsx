"use client";

import { format } from "date-fns";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/providers/language-provider";

interface CopyAvailabilityBadgeProps {
  availableCount: number;
  totalCount: number;
  nextAvailableDate?: Date | string | null;
  className?: string;
}

export function CopyAvailabilityBadge({
  availableCount,
  totalCount,
  nextAvailableDate,
  className,
}: CopyAvailabilityBadgeProps) {
  const { t } = useLanguage();
  const isAvailable = availableCount > 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap tracking-tight transition-colors shadow-2xs border",
        isAvailable
          ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400"
          : "bg-muted text-muted-foreground border-border",
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full shrink-0",
          isAvailable ? "bg-emerald-500" : "bg-muted-foreground/60"
        )}
      />
      {/* Always a full sentence: a bare "6/6" was ambiguous, and when nothing was on the
          shelf the phone layout showed "total/total", which read as fully available. */}
      {isAvailable ? (
        <span className="truncate">
          {t("copiesOnShelf", "{available} of {total} on shelf")
            .replace("{available}", String(availableCount))
            .replace("{total}", String(totalCount))}
        </span>
      ) : nextAvailableDate ? (
        <span className="truncate flex items-center gap-1 text-xs">
          <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>
            {t("expectedReturn", "Expected return")} {format(new Date(nextAvailableDate), "MMM d")}
          </span>
        </span>
      ) : (
        <span className="truncate">{t("allCopiesOut", "All copies are out")}</span>
      )}
    </span>
  );
}
