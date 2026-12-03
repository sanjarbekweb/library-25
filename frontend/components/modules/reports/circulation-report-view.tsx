import { AlertTriangle, BookCopy, BookOpenCheck, RotateCcw, Undo2, Users } from "lucide-react";
import type { CirculationReport } from "@/hooks/api/useReports";
import { PERIOD_LABELS, fillTrend, formatStamp, periodTitle } from "@/lib/reports/report-format";
import { CirculationTrendChart } from "./circulation-trend-chart";
import { ReportExportMenu } from "./report-export-menu";
import { ReportLoansTable } from "./report-loans-table";

function StatTile({ label, value, Icon, tone = "default" }: { label: string; value: number; Icon: typeof Users; tone?: "default" | "alert" }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <Icon className={tone === "alert" && value > 0 ? "h-4 w-4 text-rose-500" : "h-4 w-4 text-muted-foreground"} aria-hidden="true" />
      </div>
      <p className="text-2xl sm:text-3xl font-bold font-display tabular-nums text-foreground">{value.toLocaleString("en-US")}</p>
    </div>
  );
}

function RankList({ title, empty, rows }: { title: string; empty: string; rows: { key: string; primary: string; secondary: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <section className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ol className="space-y-2.5">
          {rows.map((row, i) => (
            <li key={row.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="min-w-0 truncate">
                  <span className="mr-2 tabular-nums text-muted-foreground">{i + 1}.</span>
                  <span className="font-medium text-foreground">{row.primary}</span>
                  <span className="text-muted-foreground"> · {row.secondary}</span>
                </p>
                <span className="shrink-0 tabular-nums font-semibold text-foreground">{row.count}</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted" aria-hidden="true">
                <div className="h-1.5 rounded-full bg-chart-checkouts" style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Circulation report for one period: key figures, activity chart, top lists and the loans register. */
export function CirculationReportView({ report }: { report: CirculationReport }) {
  const { summary } = report;
  const chartCaption =
    report.bucket === "hour" ? "Activity by hour" : report.bucket === "day" ? "Activity by day" : "Activity by month";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {PERIOD_LABELS[report.period]} report for <span className="font-semibold text-foreground">{periodTitle(report)}</span> · updated {formatStamp(report.generatedAt)}
        </p>
        <ReportExportMenu report={report} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatTile label="Checked out" value={summary.checkouts} Icon={BookOpenCheck} />
        <StatTile label="Returned" value={summary.returns} Icon={Undo2} />
        <StatTile label="Renewals" value={summary.renewals} Icon={RotateCcw} />
        <StatTile label="Readers served" value={summary.activeReaders} Icon={Users} />
        <StatTile label="Titles borrowed" value={summary.uniqueTitles} Icon={BookCopy} />
        <StatTile label="Overdue now" value={summary.overdueNow} Icon={AlertTriangle} tone="alert" />
      </div>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <CirculationTrendChart points={fillTrend(report)} caption={chartCaption} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <RankList
          title="Most active readers"
          empty="No reader borrowed a book in this period."
          rows={report.topReaders.map((row) => ({ key: row.readerId, primary: row.readerName, secondary: row.readerEmail, count: row.checkouts }))}
        />
        <RankList
          title="Most borrowed titles"
          empty="No titles were checked out in this period."
          rows={report.topTitles.map((row) => ({ key: row.bookId, primary: row.title, secondary: row.author, count: row.checkouts }))}
        />
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Loans register</h2>
            <p className="text-xs text-muted-foreground">Every book checked out in this period, with the reader and its return status.</p>
          </div>
        </div>
        {report.truncated && (
          <p className="rounded-xl border border-brand-yellow/40 bg-brand-yellow/15 px-3 py-2 text-xs text-foreground">
            This period has more than {report.loans.length.toLocaleString("en-US")} loans. The register shows the most recent ones; choose a shorter period for a complete list.
          </p>
        )}
        <ReportLoansTable loans={report.loans} />
      </section>
    </div>
  );
}
