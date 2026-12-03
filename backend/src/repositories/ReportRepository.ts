import { Prisma, ReservationStatus, SuggestionStatus } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { LIBRARY_TIME_ZONE } from "../services/reportPeriod";

/** Hard ceiling on loan rows returned for a report table / export (a school year is far below this). */
export const REPORT_ROW_LIMIT = 5000;
/** Rows shown per list on the Today screen. */
export const TODAY_LIST_LIMIT = 50;

const LOAN_ROW_SELECT = {
  id: true,
  borrowedAt: true,
  dueDate: true,
  returnedAt: true,
  status: true,
  renewalCount: true,
  student: { select: { id: true, firstName: true, lastName: true, email: true } },
  assistant: { select: { firstName: true, lastName: true } },
  bookCopy: { select: { barcode: true, book: { select: { id: true, title: true, author: true, category: true } } } },
} satisfies Prisma.LoanSelect;

export type ReportLoanRow = Prisma.LoanGetPayload<{ select: typeof LOAN_ROW_SELECT }>;

/** Read-only queries behind circulation reports and the staff "Today" screen. */
export class ReportRepository {
  loansIssued(start: Date, end: Date) {
    return prisma.loan.findMany({
      where: { borrowedAt: { gte: start, lt: end } },
      orderBy: { borrowedAt: "desc" },
      take: REPORT_ROW_LIMIT + 1,
      select: LOAN_ROW_SELECT,
    });
  }

  countLoansIssued(start: Date, end: Date) {
    return prisma.loan.count({ where: { borrowedAt: { gte: start, lt: end } } });
  }

  countReturns(start: Date, end: Date) {
    return prisma.loan.count({ where: { returnedAt: { gte: start, lt: end } } });
  }

  countRenewals(start: Date, end: Date) {
    return prisma.loan.aggregate({ where: { borrowedAt: { gte: start, lt: end } }, _sum: { renewalCount: true } });
  }

  countOverdueNow(now: Date) {
    return prisma.loan.count({ where: { returnedAt: null, dueDate: { lt: now } } });
  }

  async countDistinctReadersAndTitles(start: Date, end: Date) {
    const [row] = await prisma.$queryRaw<{ readers: bigint; titles: bigint }[]>`
      SELECT COUNT(DISTINCT l."studentId") AS readers, COUNT(DISTINCT c."bookId") AS titles
      FROM loans l JOIN book_copies c ON c.id = l."bookCopyId"
      WHERE l."borrowedAt" >= ${start} AND l."borrowedAt" < ${end}`;
    return { readers: Number(row?.readers ?? 0), titles: Number(row?.titles ?? 0) };
  }

  /** Checkouts and returns per bucket, bucketed on the library's local clock. */
  async trend(start: Date, end: Date, bucket: "hour" | "day" | "month") {
    const unit = Prisma.raw(`'${bucket}'`);
    const tz = Prisma.raw(`'${LIBRARY_TIME_ZONE}'`);
    const [issued, returned] = await Promise.all([
      prisma.$queryRaw<{ bucket: Date; count: bigint }[]>`
        SELECT date_trunc(${unit}, ("borrowedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}) AS bucket, COUNT(*) AS count
        FROM loans WHERE "borrowedAt" >= ${start} AND "borrowedAt" < ${end}
        GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw<{ bucket: Date; count: bigint }[]>`
        SELECT date_trunc(${unit}, ("returnedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}) AS bucket, COUNT(*) AS count
        FROM loans WHERE "returnedAt" >= ${start} AND "returnedAt" < ${end}
        GROUP BY 1 ORDER BY 1`,
    ]);
    return { issued, returned };
  }

  topTitles(start: Date, end: Date, limit = 10) {
    return prisma.$queryRaw<{ bookId: string; title: string; author: string; count: bigint }[]>`
      SELECT b.id AS "bookId", b.title, b.author, COUNT(*) AS count
      FROM loans l JOIN book_copies c ON c.id = l."bookCopyId" JOIN books b ON b.id = c."bookId"
      WHERE l."borrowedAt" >= ${start} AND l."borrowedAt" < ${end}
      GROUP BY b.id, b.title, b.author ORDER BY count DESC, b.title ASC LIMIT ${limit}`;
  }

  topReaders(start: Date, end: Date, limit = 10) {
    return prisma.$queryRaw<{ studentId: string; firstName: string; lastName: string; email: string; count: bigint }[]>`
      SELECT u.id AS "studentId", u."firstName", u."lastName", u.email, COUNT(*) AS count
      FROM loans l JOIN users u ON u.id = l."studentId"
      WHERE l."borrowedAt" >= ${start} AND l."borrowedAt" < ${end}
      GROUP BY u.id, u."firstName", u."lastName", u.email ORDER BY count DESC, u."lastName" ASC LIMIT ${limit}`;
  }

  // ---- Today screen ----

  loansDueBetween(start: Date, end: Date) {
    return prisma.loan.findMany({
      where: { returnedAt: null, dueDate: { gte: start, lt: end } },
      orderBy: { dueDate: "asc" },
      take: TODAY_LIST_LIMIT,
      select: LOAN_ROW_SELECT,
    });
  }

  overdueLoans(now: Date) {
    return prisma.loan.findMany({
      where: { returnedAt: null, dueDate: { lt: now } },
      orderBy: { dueDate: "asc" },
      take: TODAY_LIST_LIMIT,
      select: LOAN_ROW_SELECT,
    });
  }

  /** Copies set aside for a reader (hold ready) — staff pull these to the hold shelf. */
  holdsToPull(now: Date) {
    return prisma.reservation.findMany({
      where: { status: ReservationStatus.PENDING, bookCopyId: { not: null }, expiresAt: { gt: now } },
      orderBy: { expiresAt: "asc" },
      take: TODAY_LIST_LIMIT,
      select: {
        id: true,
        expiresAt: true,
        createdAt: true,
        student: { select: { firstName: true, lastName: true, email: true } },
        bookCopy: { select: { barcode: true } },
        book: { select: { id: true, title: true, author: true } },
      },
    });
  }

  countHoldsToPull(now: Date) {
    return prisma.reservation.count({ where: { status: ReservationStatus.PENDING, bookCopyId: { not: null }, expiresAt: { gt: now } } });
  }

  countWaiting(now: Date) {
    return prisma.reservation.count({ where: { status: ReservationStatus.WAITING, expiresAt: { gt: now } } });
  }

  countPendingRequests() {
    return prisma.purchaseSuggestion.count({ where: { status: SuggestionStatus.PENDING } });
  }

  countDueBetween(start: Date, end: Date) {
    return prisma.loan.count({ where: { returnedAt: null, dueDate: { gte: start, lt: end } } });
  }
}
