import type { CirculationReport, ReportLoanState, ReportPeriod } from "@/hooks/api/useReports";

const TZ = "Asia/Tashkent";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const PERIOD_LABELS: Record<ReportPeriod, string> = { day: "Day", week: "Week", month: "Month", year: "Year" };

export const LOAN_STATE_LABELS: Record<ReportLoanState, string> = {
  ON_LOAN: "On loan",
  OVERDUE: "Overdue",
  RETURNED: "Returned",
};

/** Today's local date (YYYY-MM-DD) in the library's time zone. */
export function libraryToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "3 Dec 2026" from a local YYYY-MM-DD. */
export function formatDay(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** Short date + time in library time, for tables and exports. */
export function formatStamp(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }).format(new Date(iso));
}

/** Human label for the covered range, e.g. "December 2026" or "30 Nov – 6 Dec 2026". */
export function periodTitle(report: Pick<CirculationReport, "period" | "firstDay" | "lastDay">): string {
  const [y, m] = report.firstDay.split("-").map(Number);
  switch (report.period) {
    case "day":
      return formatDay(report.firstDay);
    case "week":
      return `${formatDay(report.firstDay)} – ${formatDay(report.lastDay)}`;
    case "month":
      return `${new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)))} ${y}`;
    case "year":
      return String(y);
  }
}

/** Shift a local anchor date by one period (for previous / next navigation). */
export function shiftAnchor(day: string, period: ReportPeriod, direction: 1 | -1): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (period === "day") date.setUTCDate(date.getUTCDate() + direction);
  if (period === "week") date.setUTCDate(date.getUTCDate() + 7 * direction);
  if (period === "month") date.setUTCMonth(date.getUTCMonth() + direction, 1);
  if (period === "year") date.setUTCFullYear(date.getUTCFullYear() + direction, 0, 1);
  return date.toISOString().slice(0, 10);
}

export interface TrendPoint {
  key: string;
  label: string;
  checkouts: number;
  returns: number;
}

/** Every bucket in the period (empty ones included) so the chart has a steady time axis. */
export function fillTrend(report: CirculationReport): TrendPoint[] {
  const byKey = new Map(report.trend.map((point) => [point.bucket, point]));
  const keys: { key: string; label: string }[] = [];
  const [y, m, d] = report.firstDay.split("-").map(Number);

  if (report.bucket === "hour") {
    for (let h = 0; h < 24; h += 1) {
      keys.push({ key: `${report.firstDay}T${String(h).padStart(2, "0")}`, label: `${String(h).padStart(2, "0")}:00` });
    }
  } else if (report.bucket === "day") {
    const cursor = new Date(Date.UTC(y, m - 1, d));
    const last = report.lastDay;
    while (cursor.toISOString().slice(0, 10) <= last) {
      const key = cursor.toISOString().slice(0, 10);
      keys.push({ key, label: report.period === "week" ? `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][cursor.getUTCDay()]} ${cursor.getUTCDate()}` : String(cursor.getUTCDate()) });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  } else {
    for (let month = 0; month < 12; month += 1) keys.push({ key: `${y}-${String(month + 1).padStart(2, "0")}`, label: MONTHS[month] });
  }

  return keys.map(({ key, label }) => ({ key, label, checkouts: byKey.get(key)?.checkouts ?? 0, returns: byKey.get(key)?.returns ?? 0 }));
}
