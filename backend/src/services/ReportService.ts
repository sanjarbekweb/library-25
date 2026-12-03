import { ReportRepository, REPORT_ROW_LIMIT, type ReportLoanRow } from "../repositories/ReportRepository";
import { resolvePeriod, todayRange } from "./reportPeriod";
import type { CirculationReportQuery } from "../schemas/report.schema";

const reportRepository = new ReportRepository();

function personName(person: { firstName: string; lastName: string } | null | undefined): string {
  if (!person) return "";
  return `${person.firstName} ${person.lastName}`.trim();
}

/** Flattened loan row: what a librarian reads in the table and what lands in the CSV / Excel / Word export. */
function toLoanRow(loan: ReportLoanRow, now: Date) {
  const overdue = !loan.returnedAt && loan.dueDate < now;
  return {
    id: loan.id,
    readerId: loan.student.id,
    readerName: personName(loan.student),
    readerEmail: loan.student.email,
    bookId: loan.bookCopy.book.id,
    title: loan.bookCopy.book.title,
    author: loan.bookCopy.book.author,
    category: loan.bookCopy.book.category,
    barcode: loan.bookCopy.barcode,
    borrowedAt: loan.borrowedAt.toISOString(),
    dueDate: loan.dueDate.toISOString(),
    returnedAt: loan.returnedAt?.toISOString() ?? null,
    renewals: loan.renewalCount,
    state: loan.returnedAt ? "RETURNED" : overdue ? "OVERDUE" : "ON_LOAN",
    issuedBy: personName(loan.assistant),
  } as const;
}

export type ReportLoan = ReturnType<typeof toLoanRow>;

/** Circulation reports (day / week / month / year) and the staff "Today" overview. */
export class ReportService {
  async circulation(query: CirculationReportQuery, now: Date = new Date()) {
    const range = resolvePeriod(query.period, query.date, now);
    const { start, end } = range;

    const [checkouts, returns, renewals, overdueNow, distinct, trend, topTitles, topReaders, loans] = await Promise.all([
      reportRepository.countLoansIssued(start, end),
      reportRepository.countReturns(start, end),
      reportRepository.countRenewals(start, end),
      reportRepository.countOverdueNow(now),
      reportRepository.countDistinctReadersAndTitles(start, end),
      reportRepository.trend(start, end, range.bucket),
      reportRepository.topTitles(start, end),
      reportRepository.topReaders(start, end),
      reportRepository.loansIssued(start, end),
    ]);

    const buckets = new Map<string, { bucket: string; checkouts: number; returns: number }>();
    const keyOf = (value: Date) => value.toISOString().slice(0, range.bucket === "hour" ? 13 : range.bucket === "day" ? 10 : 7);
    for (const row of trend.issued) {
      const key = keyOf(row.bucket);
      buckets.set(key, { bucket: key, checkouts: Number(row.count), returns: buckets.get(key)?.returns ?? 0 });
    }
    for (const row of trend.returned) {
      const key = keyOf(row.bucket);
      buckets.set(key, { bucket: key, checkouts: buckets.get(key)?.checkouts ?? 0, returns: Number(row.count) });
    }

    const truncated = loans.length > REPORT_ROW_LIMIT;
    return {
      period: range.period,
      firstDay: range.firstDay,
      lastDay: range.lastDay,
      bucket: range.bucket,
      generatedAt: now.toISOString(),
      summary: {
        checkouts,
        returns,
        renewals: renewals._sum.renewalCount ?? 0,
        overdueNow,
        activeReaders: distinct.readers,
        uniqueTitles: distinct.titles,
      },
      trend: [...buckets.values()].sort((a, b) => a.bucket.localeCompare(b.bucket)),
      topTitles: topTitles.map((row) => ({ bookId: row.bookId, title: row.title, author: row.author, checkouts: Number(row.count) })),
      topReaders: topReaders.map((row) => ({
        readerId: row.studentId,
        readerName: `${row.firstName} ${row.lastName}`.trim(),
        readerEmail: row.email,
        checkouts: Number(row.count),
      })),
      loans: (truncated ? loans.slice(0, REPORT_ROW_LIMIT) : loans).map((loan) => toLoanRow(loan, now)),
      truncated,
    };
  }

  async today(now: Date = new Date()) {
    const { start, end } = todayRange(now);
    const [dueToday, dueTodayCount, overdue, overdueCount, holds, holdsCount, waitingCount, checkoutsToday, returnsToday, pendingRequests] =
      await Promise.all([
        reportRepository.loansDueBetween(start, end),
        reportRepository.countDueBetween(start, end),
        reportRepository.overdueLoans(now),
        reportRepository.countOverdueNow(now),
        reportRepository.holdsToPull(now),
        reportRepository.countHoldsToPull(now),
        reportRepository.countWaiting(now),
        reportRepository.countLoansIssued(start, end),
        reportRepository.countReturns(start, end),
        reportRepository.countPendingRequests(),
      ]);

    return {
      generatedAt: now.toISOString(),
      counts: { checkoutsToday, returnsToday, dueToday: dueTodayCount, overdue: overdueCount, holdsReady: holdsCount, waitlist: waitingCount, pendingRequests },
      dueToday: dueToday.map((loan) => toLoanRow(loan, now)),
      overdue: overdue.map((loan) => toLoanRow(loan, now)),
      holdsReady: holds.map((hold) => ({
        id: hold.id,
        readerName: personName(hold.student),
        readerEmail: hold.student.email,
        bookId: hold.book.id,
        title: hold.book.title,
        author: hold.book.author,
        barcode: hold.bookCopy?.barcode ?? null,
        expiresAt: hold.expiresAt.toISOString(),
      })),
    };
  }
}
