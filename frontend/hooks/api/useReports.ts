import { apiRequest } from "@/lib/api/request";

export const REPORT_PERIODS = ["day", "week", "month", "year"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

export type ReportLoanState = "ON_LOAN" | "OVERDUE" | "RETURNED";

export interface ReportLoan {
  id: string;
  readerId: string;
  readerName: string;
  readerEmail: string;
  bookId: string;
  title: string;
  author: string;
  category: string;
  barcode: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  renewals: number;
  state: ReportLoanState;
  issuedBy: string;
}

export interface CirculationReport {
  period: ReportPeriod;
  firstDay: string;
  lastDay: string;
  bucket: "hour" | "day" | "month";
  generatedAt: string;
  summary: {
    checkouts: number;
    returns: number;
    renewals: number;
    overdueNow: number;
    activeReaders: number;
    uniqueTitles: number;
  };
  trend: { bucket: string; checkouts: number; returns: number }[];
  topTitles: { bookId: string; title: string; author: string; checkouts: number }[];
  topReaders: { readerId: string; readerName: string; readerEmail: string; checkouts: number }[];
  loans: ReportLoan[];
  truncated: boolean;
}

export interface HoldReady {
  id: string;
  readerName: string;
  readerEmail: string;
  bookId: string;
  title: string;
  author: string;
  barcode: string | null;
  expiresAt: string;
}

export interface TodayOverview {
  generatedAt: string;
  counts: {
    checkoutsToday: number;
    returnsToday: number;
    dueToday: number;
    overdue: number;
    holdsReady: number;
    waitlist: number;
    pendingRequests: number;
  };
  dueToday: ReportLoan[];
  overdue: ReportLoan[];
  holdsReady: HoldReady[];
}

/** Circulation report for a period; `date` (YYYY-MM-DD) anchors it, defaulting to today. */
export async function fetchCirculationReportApi(
  query: { period: ReportPeriod; date?: string },
  token: string | null,
): Promise<CirculationReport> {
  const params = new URLSearchParams({ period: query.period });
  if (query.date) params.set("date", query.date);
  return apiRequest<CirculationReport>(`/reports/circulation?${params.toString()}`, {
    token,
    fallbackMessage: "We couldn't build this circulation report. Try again in a moment.",
  });
}

/** Front-desk overview: due today, overdue, holds to pull, today's activity. */
export async function fetchTodayOverviewApi(token: string | null): Promise<TodayOverview> {
  return apiRequest<TodayOverview>("/reports/today", {
    token,
    fallbackMessage: "We couldn't load today's desk overview.",
  });
}
