"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText, FileDown, Loader2 } from "lucide-react";
import type { CirculationReport } from "@/hooks/api/useReports";
import { toast } from "react-toastify";

type Format = "csv" | "xlsx" | "docx";

const OPTIONS: { format: Format; label: string; hint: string; Icon: typeof FileText }[] = [
  { format: "xlsx", label: "Excel", hint: "Workbook with summary, loans, readers and titles", Icon: FileSpreadsheet },
  { format: "docx", label: "Word", hint: "Printable report for meetings and records", Icon: FileText },
  { format: "csv", label: "CSV", hint: "Loans register for any spreadsheet tool", Icon: FileDown },
];

/** Download the report as Excel, Word or CSV. Exporters load on demand to keep the page light. */
export function ReportExportMenu({ report }: { report: CirculationReport }) {
  const [busy, setBusy] = useState<Format | null>(null);

  async function exportAs(format: Format) {
    setBusy(format);
    try {
      const [{ circulationDocument, loansTable, reportFileStem }, { downloadBlob }] = await Promise.all([
        import("@/lib/reports/circulation-export"),
        import("@/lib/reports/export-table"),
      ]);
      const stem = reportFileStem(report);
      if (format === "csv") {
        const { tableToCsv } = await import("@/lib/reports/csv-export");
        downloadBlob(tableToCsv(loansTable(report)), `${stem}-loans.csv`);
      } else if (format === "xlsx") {
        const { documentToXlsx } = await import("@/lib/reports/xlsx-export");
        downloadBlob(await documentToXlsx(circulationDocument(report)), `${stem}.xlsx`);
      } else {
        const { documentToDocx } = await import("@/lib/reports/docx-export");
        downloadBlob(await documentToDocx(circulationDocument(report)), `${stem}.docx`);
      }
      toast.success("Report downloaded. Check your Downloads folder.");
    } catch {
      toast.error("We couldn't create the file. Try again, or choose another format.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap" role="group" aria-label="Download report">
      {OPTIONS.map(({ format, label, hint, Icon }) => (
        <button
          key={format}
          type="button"
          title={hint}
          onClick={() => exportAs(format)}
          disabled={busy !== null}
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted"
        >
          {busy === format ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
