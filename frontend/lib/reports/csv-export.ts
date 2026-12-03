import { cellText, type ExportTable } from "./export-table";

const FORMULA_START = /^[=+\-@\t\r]/;

/** Quote a CSV field; neutralise spreadsheet formulas (CSV injection) by prefixing an apostrophe. */
function csvField(raw: string): string {
  const value = FORMULA_START.test(raw) ? `'${raw}` : raw;
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** One table as RFC 4180 CSV, with a UTF-8 BOM so Excel shows Uzbek and Russian names correctly. */
export function tableToCsv(table: ExportTable): Blob {
  const lines = [table.columns.map((column) => csvField(column.label)).join(",")];
  for (const row of table.rows) {
    lines.push(table.columns.map((column) => csvField(cellText(row[column.key]))).join(","));
  }
  return new Blob(["﻿", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
}
