import type { ReportPeriod } from "../schemas/report.schema";

/**
 * The library's local time zone. Uzbekistan is UTC+5 all year (no daylight saving),
 * so "today", "this week" and "this month" follow the school's clock, not the server's.
 */
export const LIBRARY_TIME_ZONE = "Asia/Tashkent";
const LIBRARY_UTC_OFFSET_MINUTES = 5 * 60;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export interface PeriodRange {
  period: ReportPeriod;
  /** Inclusive start, as a UTC instant. */
  start: Date;
  /** Exclusive end, as a UTC instant. */
  end: Date;
  /** Local calendar date (YYYY-MM-DD) of the first and last day covered. */
  firstDay: string;
  lastDay: string;
  /** Postgres date_trunc unit used for the trend chart. */
  bucket: "hour" | "day" | "month";
}

/** Local calendar parts of an instant, in the library's time zone. */
function localParts(instant: Date) {
  const local = new Date(instant.getTime() + LIBRARY_UTC_OFFSET_MINUTES * MINUTE_MS);
  return { year: local.getUTCFullYear(), month: local.getUTCMonth(), day: local.getUTCDate(), weekday: local.getUTCDay() };
}

/** UTC instant of local midnight on the given local calendar date. */
function localMidnight(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day) - LIBRARY_UTC_OFFSET_MINUTES * MINUTE_MS);
}

function isoDay(instant: Date): string {
  const { year, month, day } = localParts(instant);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Resolve a period around an anchor date ("YYYY-MM-DD", local) — weeks start on Monday. */
export function resolvePeriod(period: ReportPeriod, anchor?: string, now: Date = new Date()): PeriodRange {
  const base = anchor
    ? (() => {
        const [y, m, d] = anchor.split("-").map(Number);
        return { year: y, month: m - 1, day: d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
      })()
    : localParts(now);

  let start: Date;
  let end: Date;
  let bucket: PeriodRange["bucket"];
  switch (period) {
    case "day":
      start = localMidnight(base.year, base.month, base.day);
      end = new Date(start.getTime() + DAY_MS);
      bucket = "hour";
      break;
    case "week": {
      const sinceMonday = (base.weekday + 6) % 7;
      start = localMidnight(base.year, base.month, base.day - sinceMonday);
      end = new Date(start.getTime() + 7 * DAY_MS);
      bucket = "day";
      break;
    }
    case "month":
      start = localMidnight(base.year, base.month, 1);
      end = localMidnight(base.year, base.month + 1, 1);
      bucket = "day";
      break;
    case "year":
      start = localMidnight(base.year, 0, 1);
      end = localMidnight(base.year + 1, 0, 1);
      bucket = "month";
      break;
  }

  return { period, start, end, firstDay: isoDay(start), lastDay: isoDay(new Date(end.getTime() - 1)), bucket };
}

/** Today's range in the library's time zone. */
export function todayRange(now: Date = new Date()): { start: Date; end: Date } {
  const { start, end } = resolvePeriod("day", undefined, now);
  return { start, end };
}
