import type { CirculationReport } from "@/hooks/api/useReports";
import type { ExportDocument, ExportTable } from "./export-table";
import { LOAN_STATE_LABELS, PERIOD_LABELS, fillTrend, formatStamp, periodTitle } from "./report-format";

/** The borrowing register: one row per loan issued in the period. */
export function loansTable(report: CirculationReport): ExportTable {
  return {
    name: "Loans register",
    columns: [
      { key: "borrowedAt", label: "Borrowed", width: 20 },
      { key: "reader", label: "Reader", width: 24 },
      { key: "email", label: "Reader email", width: 30 },
      { key: "title", label: "Title", width: 36 },
      { key: "author", label: "Author", width: 24 },
      { key: "category", label: "Category", width: 16 },
      { key: "barcode", label: "Copy barcode", width: 18 },
      { key: "dueDate", label: "Due", width: 20 },
      { key: "returnedAt", label: "Returned", width: 20 },
      { key: "renewals", label: "Renewals", width: 10 },
      { key: "state", label: "Status", width: 12 },
      { key: "issuedBy", label: "Issued by", width: 22 },
    ],
    rows: report.loans.map((loan) => ({
      borrowedAt: formatStamp(loan.borrowedAt),
      reader: loan.readerName,
      email: loan.readerEmail,
      title: loan.title,
      author: loan.author,
      category: loan.category,
      barcode: loan.barcode,
      dueDate: formatStamp(loan.dueDate),
      returnedAt: formatStamp(loan.returnedAt),
      renewals: loan.renewals,
      state: LOAN_STATE_LABELS[loan.state],
      issuedBy: loan.issuedBy,
    })),
  };
}

export function readersTable(report: CirculationReport): ExportTable {
  return {
    name: "Most active readers",
    columns: [
      { key: "rank", label: "#", width: 5 },
      { key: "reader", label: "Reader", width: 26 },
      { key: "email", label: "Email", width: 32 },
      { key: "checkouts", label: "Books borrowed", width: 16 },
    ],
    rows: report.topReaders.map((row, i) => ({ rank: i + 1, reader: row.readerName, email: row.readerEmail, checkouts: row.checkouts })),
  };
}

export function titlesTable(report: CirculationReport): ExportTable {
  return {
    name: "Most borrowed titles",
    columns: [
      { key: "rank", label: "#", width: 5 },
      { key: "title", label: "Title", width: 40 },
      { key: "author", label: "Author", width: 26 },
      { key: "checkouts", label: "Checkouts", width: 12 },
    ],
    rows: report.topTitles.map((row, i) => ({ rank: i + 1, title: row.title, author: row.author, checkouts: row.checkouts })),
  };
}

export function trendTable(report: CirculationReport): ExportTable {
  return {
    name: "Activity over time",
    columns: [
      { key: "label", label: report.bucket === "hour" ? "Hour" : report.bucket === "day" ? "Day" : "Month", width: 14 },
      { key: "checkouts", label: "Checkouts", width: 12 },
      { key: "returns", label: "Returns", width: 12 },
    ],
    rows: fillTrend(report).map((point) => ({ label: point.label, checkouts: point.checkouts, returns: point.returns })),
  };
}

/** Whole report as an exportable document (Excel workbook / Word file). */
export function circulationDocument(report: CirculationReport): ExportDocument {
  return {
    title: `Circulation report — ${periodTitle(report)}`,
    subtitle: `${PERIOD_LABELS[report.period]} report · ${report.firstDay} to ${report.lastDay} · generated ${formatStamp(report.generatedAt)} (Tashkent time)`,
    summary: [
      { label: "Books checked out", value: report.summary.checkouts },
      { label: "Books returned", value: report.summary.returns },
      { label: "Renewals on these loans", value: report.summary.renewals },
      { label: "Readers who borrowed", value: report.summary.activeReaders },
      { label: "Different titles borrowed", value: report.summary.uniqueTitles },
      { label: "Overdue right now", value: report.summary.overdueNow },
    ],
    tables: [loansTable(report), readersTable(report), titlesTable(report), trendTable(report)],
  };
}

/** File name stem, e.g. "libra25-circulation-month-2026-12-01". */
export function reportFileStem(report: CirculationReport): string {
  return `libra25-circulation-${report.period}-${report.firstDay}`;
}
