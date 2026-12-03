import type { BookImportField, BookImportPayloadRow } from "@/hooks/api/useBookImport";

export const IMPORT_FIELDS: { field: BookImportField; label: string; required?: boolean }[] = [
  { field: "title", label: "Title", required: true },
  { field: "author", label: "Author", required: true },
  { field: "isbn", label: "ISBN" },
  { field: "category", label: "Category" },
  { field: "publicationYear", label: "Year" },
  { field: "copies", label: "Copies" },
  { field: "condition", label: "Condition" },
  { field: "description", label: "Description" },
  { field: "coverImageUrl", label: "Cover link" },
];

/** Column header words librarians actually use (English, Uzbek, Russian). */
const HEADER_ALIASES: Record<BookImportField, string[]> = {
  title: ["title", "book", "book title", "name", "nomi", "kitob", "kitob nomi", "sarlavha", "название", "заглавие", "книга"],
  author: ["author", "authors", "writer", "muallif", "автор", "авторы"],
  isbn: ["isbn", "isbn13", "isbn10", "isbn-13", "isbn-10"],
  category: ["category", "genre", "subject", "section", "kategoriya", "janr", "bo'lim", "категория", "жанр", "раздел"],
  description: ["description", "summary", "notes", "tavsif", "izoh", "описание", "аннотация"],
  coverImageUrl: ["cover", "cover url", "cover link", "image", "image url", "muqova", "обложка"],
  publicationYear: ["year", "publication year", "published", "yil", "nashr yili", "год", "год издания"],
  copies: ["copies", "copy", "qty", "quantity", "count", "nusxa", "nusxalar", "soni", "экземпляры", "количество", "кол-во"],
  condition: ["condition", "state", "holati", "состояние"],
};

/** Column order assumed when the paste has no header row. */
export const DEFAULT_COLUMN_ORDER: BookImportField[] = ["title", "author", "isbn", "category", "publicationYear", "copies"];

export type ColumnMapping = (BookImportField | null)[];

export interface ParsedSheet {
  /** Source column labels (header text, or "Column 1"…). */
  headers: string[];
  /** Data rows as raw cell strings. */
  cells: string[][];
  mapping: ColumnMapping;
  headerDetected: boolean;
}

function detectDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).slice(0, 10).join("\n");
  if (sample.includes("\t")) return "\t";
  const semicolons = (sample.match(/;/g) ?? []).length;
  const commas = (sample.match(/,/g) ?? []).length;
  return semicolons > commas ? ";" : ",";
}

/** RFC 4180-style split that also accepts tab-separated pastes from Excel / Google Sheets. */
export function splitRows(text: string): string[][] {
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  rows.push(row);

  return rows
    .map((cells) => cells.map((value) => value.trim()))
    .filter((cells) => cells.some((value) => value !== ""));
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[_*:]/g, " ").replace(/\s+/g, " ").trim();
}

export function matchHeader(value: string): BookImportField | null {
  const normalized = normalizeHeader(value);
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [BookImportField, string[]][]) {
    if (aliases.includes(normalized)) return field;
  }
  return null;
}

/** Parse pasted text, recognising a header row when at least title or author is named in it. */
export function parseSheet(text: string): ParsedSheet {
  const rows = splitRows(text.replace(/^﻿/, ""));
  if (rows.length === 0) return { headers: [], cells: [], mapping: [], headerDetected: false };

  const width = Math.max(...rows.map((cells) => cells.length));
  const first = rows[0];
  const headerMatches = first.map(matchHeader);
  const headerDetected = headerMatches.includes("title") || headerMatches.includes("author");

  if (headerDetected) {
    const seen = new Set<BookImportField>();
    const mapping = Array.from({ length: width }, (_, i) => {
      const field = headerMatches[i] ?? null;
      if (!field || seen.has(field)) return null;
      seen.add(field);
      return field;
    });
    return {
      headers: Array.from({ length: width }, (_, i) => first[i] || `Column ${i + 1}`),
      cells: rows.slice(1),
      mapping,
      headerDetected,
    };
  }

  return {
    headers: Array.from({ length: width }, (_, i) => `Column ${i + 1}`),
    cells: rows,
    mapping: Array.from({ length: width }, (_, i) => DEFAULT_COLUMN_ORDER[i] ?? null),
    headerDetected,
  };
}

const CONDITION_WORDS: Record<string, string> = {
  mint: "MINT", new: "MINT", yangi: "MINT", новый: "MINT", новая: "MINT",
  good: "GOOD", yaxshi: "GOOD", хороший: "GOOD", хорошее: "GOOD",
  fair: "FAIR", worn: "FAIR", "o'rtacha": "FAIR", среднее: "FAIR", удовлетворительное: "FAIR",
  damaged: "DAMAGED", poor: "DAMAGED", shikastlangan: "DAMAGED", повреждено: "DAMAGED", плохое: "DAMAGED",
};

export interface PreparedRow {
  /** 1-based line in the pasted data (header excluded). */
  line: number;
  payload: BookImportPayloadRow;
  problems: string[];
}

/** Apply the column mapping and do the quick checks we can do before asking the server. */
export function prepareRows(sheet: ParsedSheet, mapping: ColumnMapping): PreparedRow[] {
  return sheet.cells.map((cells, index) => {
    const payload: BookImportPayloadRow = {};
    mapping.forEach((field, column) => {
      const value = cells[column]?.trim();
      if (field && value) payload[field] = value;
    });
    if (payload.condition) payload.condition = CONDITION_WORDS[payload.condition.toLowerCase()] ?? payload.condition.toUpperCase();
    if (payload.copies) payload.copies = payload.copies.replace(/[^\d]/g, "") || payload.copies;

    const problems: string[] = [];
    if (!payload.title) problems.push("Title is missing");
    if (!payload.author) problems.push("Author is missing");
    if (payload.copies && !/^\d+$/.test(payload.copies)) problems.push("Copies must be a number");
    if (payload.publicationYear && !/^\d{1,4}$/.test(payload.publicationYear)) problems.push("Year must be a number");
    if (payload.condition && !["MINT", "GOOD", "FAIR", "DAMAGED"].includes(payload.condition)) problems.push("Condition must be new, good, fair or damaged");
    return { line: index + 1, payload, problems };
  });
}

/** A ready-to-fill template: header row plus two examples. */
export const IMPORT_TEMPLATE_CSV =
  "Title,Author,ISBN,Category,Year,Copies,Condition\n" +
  "O'tkan kunlar,Abdulla Qodiriy,,Uzbek literature,1926,5,good\n" +
  "To Kill a Mockingbird,Harper Lee,978-0-06-112008-4,Fiction,1960,3,new\n";
