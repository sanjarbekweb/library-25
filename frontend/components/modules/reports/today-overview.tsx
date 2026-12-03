import Link from "next/link";
import { AlertTriangle, ArrowRight, BarChart3, BookMarked, BookPlus, CalendarClock, Inbox, ScanLine, Upload } from "lucide-react";
import type { HoldReady, ReportLoan, TodayOverview } from "@/hooks/api/useReports";
import { formatDate } from "@/lib/reports/report-format";

const QUICK_ACTIONS = [
  { href: "/staff/desk", label: "Check out / check in", hint: "Scan a reader and a barcode", Icon: ScanLine, primary: true },
  { href: "/staff/books", label: "Add a book", hint: "One title with its copies", Icon: BookPlus },
  { href: "/staff/books/import", label: "Import many books", hint: "Paste from a spreadsheet", Icon: Upload },
  { href: "/staff/reports", label: "Reports", hint: "Day, week, month or year", Icon: BarChart3 },
];

function daysLate(dueDate: string, now: string) {
  return Math.max(1, Math.floor((new Date(now).getTime() - new Date(dueDate).getTime()) / 86_400_000));
}

function LoanList({ loans, now, empty, late }: { loans: ReportLoan[]; now: string; empty: string; late?: boolean }) {
  if (loans.length === 0) return <p className="px-4 pb-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y divide-border">
      {loans.map((loan) => (
        <li key={loan.id} className="flex items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{loan.title}</p>
            <p className="truncate text-xs text-muted-foreground">{loan.readerName} · <span className="font-mono">{loan.barcode}</span></p>
          </div>
          <span className={late ? "shrink-0 text-xs font-semibold text-rose-600 dark:text-rose-400" : "shrink-0 text-xs text-muted-foreground"}>
            {late ? `${daysLate(loan.dueDate, now)} d late` : `Due ${formatDate(loan.dueDate)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

function HoldList({ holds }: { holds: HoldReady[] }) {
  if (holds.length === 0) return <p className="px-4 pb-4 text-sm text-muted-foreground">No copies waiting to be set aside.</p>;
  return (
    <ul className="divide-y divide-border">
      {holds.map((hold) => (
        <li key={hold.id} className="flex items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">{hold.title}</p>
            <p className="truncate text-xs text-muted-foreground">For {hold.readerName}{hold.barcode ? <> · <span className="font-mono">{hold.barcode}</span></> : null}</p>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">Until {formatDate(hold.expiresAt)}</span>
        </li>
      ))}
    </ul>
  );
}

function Panel({ title, count, Icon, alert, children }: { title: string; count: number; Icon: typeof Inbox; alert?: boolean; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card overflow-hidden">
      <header className="flex items-center justify-between gap-2 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Icon className={alert && count > 0 ? "h-4 w-4 text-rose-500" : "h-4 w-4 text-muted-foreground"} aria-hidden="true" />
          {title}
        </h2>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground">{count}</span>
      </header>
      <div className="max-h-96 overflow-y-auto">{children}</div>
    </section>
  );
}

/** The librarian's start screen: what needs doing today, one tap from each task. */
export function TodayOverviewView({ data, firstName }: { data: TodayOverview | null; firstName: string | null }) {
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="space-y-1">
        <p className="text-sm text-muted-foreground">
          {new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", weekday: "long", day: "numeric", month: "long" }).format(new Date())}
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground">
          {firstName ? `Good to see you, ${firstName}` : "Today at the library"}
        </h1>
      </header>

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-tour="quick-actions">
        {QUICK_ACTIONS.map(({ href, label, hint, Icon, primary }) => (
          <Link
            key={href}
            href={href}
            className={
              primary
                ? "group col-span-2 lg:col-span-1 flex items-center gap-3 rounded-2xl bg-foreground p-4 text-background transition-transform hover:-translate-y-0.5"
                : "group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-transform hover:-translate-y-0.5 hover:bg-muted/40"
            }
          >
            <span className={primary ? "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-yellow text-foreground" : "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-tight">{label}</span>
              <span className={primary ? "block text-xs text-background/70" : "block text-xs text-muted-foreground"}>{hint}</span>
            </span>
          </Link>
        ))}
      </nav>

      {!data ? (
        <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          We couldn&apos;t load today&apos;s overview. The desk still works — refresh this page in a moment, or check that the library server is running.
        </p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Checked out today", value: data.counts.checkoutsToday },
              { label: "Returned today", value: data.counts.returnsToday },
              { label: "Readers on waitlists", value: data.counts.waitlist },
              { label: "Purchase requests", value: data.counts.pendingRequests, href: "/staff/requests" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-card p-4">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 flex items-end justify-between gap-2">
                  <span className="text-2xl font-bold font-display tabular-nums text-foreground">{item.value}</span>
                  {item.href && item.value > 0 && (
                    <Link href={item.href} className="inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-brand-blue hover:underline">
                      Review <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Overdue" count={data.counts.overdue} Icon={AlertTriangle} alert>
              <LoanList loans={data.overdue} now={data.generatedAt} empty="Nothing overdue. Every book is back on time." late />
            </Panel>
            <Panel title="Due back today" count={data.counts.dueToday} Icon={CalendarClock}>
              <LoanList loans={data.dueToday} now={data.generatedAt} empty="No books are due back today." />
            </Panel>
            <Panel title="Holds to set aside" count={data.counts.holdsReady} Icon={BookMarked}>
              <HoldList holds={data.holdsReady} />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
