"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { REPORT_PERIODS, type ReportPeriod } from "@/hooks/api/useReports";
import { PERIOD_LABELS, libraryToday, shiftAnchor } from "@/lib/reports/report-format";
import { cn } from "@/lib/utils";

interface ReportPeriodPickerProps {
  period: ReportPeriod;
  /** Local anchor date the report is built around (YYYY-MM-DD). */
  anchor: string;
  title: string;
}

function hrefFor(period: ReportPeriod, date: string) {
  return `/staff/reports?period=${period}&date=${date}`;
}

/** Day / Week / Month / Year switch with previous / next and a date jump. */
export function ReportPeriodPicker({ period, anchor, title }: ReportPeriodPickerProps) {
  const router = useRouter();
  const today = libraryToday();
  const next = shiftAnchor(anchor, period, 1);
  const nextIsFuture = next > today;

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Report period" className="grid grid-cols-4 rounded-full border border-border bg-muted/50 p-1 sm:inline-grid sm:w-auto">
        {REPORT_PERIODS.map((option) => (
          <Link
            key={option}
            href={hrefFor(option, anchor)}
            aria-current={option === period ? "page" : undefined}
            className={cn(
              "min-h-10 rounded-full px-4 inline-flex items-center justify-center text-sm font-semibold transition-colors",
              option === period ? "bg-foreground text-background shadow-2xs" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {PERIOD_LABELS[option]}
          </Link>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <Link
          href={hrefFor(period, shiftAnchor(anchor, period, -1))}
          aria-label={`Previous ${PERIOD_LABELS[period].toLowerCase()}`}
          className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <p className="min-w-0 flex-1 text-center text-sm font-semibold text-foreground sm:min-w-44 truncate" aria-live="polite">
          {title}
        </p>
        {nextIsFuture ? (
          <span aria-hidden="true" className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full border border-border text-muted-foreground/40">
            <ChevronRight className="h-4 w-4" />
          </span>
        ) : (
          <Link
            href={hrefFor(period, next)}
            aria-label={`Next ${PERIOD_LABELS[period].toLowerCase()}`}
            className="h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
        <label className="sr-only" htmlFor="report-date">Jump to date</label>
        <input
          id="report-date"
          type="date"
          value={anchor}
          max={today}
          onChange={(event) => event.target.value && router.push(hrefFor(period, event.target.value))}
          className="h-11 shrink-0 rounded-full border border-border bg-card px-3 text-sm text-foreground"
        />
        {anchor !== today && (
          <Link href={hrefFor(period, today)} className="hidden sm:inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-brand-blue hover:underline">
            Today
          </Link>
        )}
      </div>
    </div>
  );
}
