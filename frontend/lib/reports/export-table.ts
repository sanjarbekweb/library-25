/** A plain table that can be written to CSV, Excel or Word. */
export interface ExportColumn {
  key: string;
  label: string;
  /** Column width hint in characters (Excel) — optional. */
  width?: number;
}

export type ExportCell = string | number | null | undefined;

export interface ExportTable {
  /** Sheet / section name (Excel limits sheet names to 31 characters). */
  name: string;
  columns: ExportColumn[];
  rows: Record<string, ExportCell>[];
}

export interface ExportDocument {
  title: string;
  subtitle: string;
  /** Key figures shown above the tables (Word) and on the first sheet (Excel). */
  summary: { label: string; value: ExportCell }[];
  tables: ExportTable[];
}

/** Save a generated file in the browser. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function cellText(value: ExportCell): string {
  if (value === null || value === undefined) return "";
  return String(value);
}
