import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { BarChart3 } from "lucide-react";
import { REPORT_PERIODS, fetchCirculationReportApi, type ReportPeriod } from "@/hooks/api/useReports";
import { describeError } from "@/lib/api/request";
import { libraryToday, periodTitle } from "@/lib/reports/report-format";
import { ReportPeriodPicker } from "@/components/modules/reports/report-period-picker";
import { CirculationReportView } from "@/components/modules/reports/circulation-report-view";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Circulation reports",
  description: "Daily, weekly, monthly and yearly circulation with Excel, Word and CSV export.",
};

interface PageProps {
  searchParams: Promise<{ period?: string; date?: string }>;
}

export default async function CirculationReportsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const period: ReportPeriod = REPORT_PERIODS.find((p) => p === params.period) ?? "month";
  const today = libraryToday();
  const anchor = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date <= today ? params.date : today;

  const { getToken } = await auth();
  const token = await getToken();
  const result = await fetchCirculationReportApi({ period, date: anchor }, token)
    .then((report) => ({ report, error: null }))
    .catch((error: unknown) => ({ report: null, error: describeError(error, "We couldn't build this report.").message }));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold font-display text-foreground">
          <BarChart3 className="h-6 w-6 shrink-0 text-brand-blue" aria-hidden="true" />
          Circulation reports
        </h1>
        <p className="text-sm text-muted-foreground">
          See who borrowed what, and how busy the library was, for any day, week, month or year. Download it for Excel, Word or as CSV.
        </p>
      </header>

      <ReportPeriodPicker
        period={period}
        anchor={anchor}
        title={result.report ? periodTitle(result.report) : anchor}
      />

      {result.report ? (
        <CirculationReportView report={result.report} />
      ) : (
        <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          {result.error} Refresh the page; if it keeps failing, check that the library server is running.
        </p>
      )}
    </div>
  );
}
