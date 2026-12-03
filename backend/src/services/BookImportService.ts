import { randomUUID } from "node:crypto";
import { Prisma, type User } from "@prisma/client";
import { BookImportRepository } from "../repositories/BookImportRepository";
import { bookImportRowSchema, type BookImportRequest, type BookImportRow } from "../schemas/bookImport.schema";

const importRepository = new BookImportRepository();

/** Copies one merged title may receive in a single import (several rows of the same book are summed). */
const MAX_COPIES_PER_TITLE = 200;
const CONCURRENCY = 4;

export type ImportOutcome = "created" | "copies_added" | "will_create" | "will_add_copies" | "invalid" | "failed";

export interface ImportResult {
  /** 1-based row numbers from the pasted sheet that this result covers. */
  rows: number[];
  outcome: ImportOutcome;
  title: string;
  author: string;
  isbn: string | null;
  copies: number;
  bookId: string | null;
  message: string;
}

interface TitleGroup {
  key: string;
  rows: number[];
  data: BookImportRow;
}

const copiesText = (count: number) => `${count} ${count === 1 ? "copy" : "copies"}`;

function groupKey(row: BookImportRow): string {
  return row.isbn ? `isbn:${row.isbn}` : `title:${row.title.toLowerCase()}|${row.author.toLowerCase()}`;
}

function failureMessage(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return "Another title in the catalog already uses this ISBN. Check the ISBN or add copies to that title.";
  }
  return "This row could not be saved. Try importing it again; if it keeps failing, add it from Books and copies.";
}

/** Run async work over items with a small concurrency limit, preserving order. */
async function mapLimited<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await work(items[index]);
      }
    }),
  );
  return results;
}

/** Bulk catalog import: validate every pasted row, merge duplicates, then match or create each title. */
export class BookImportService {
  async importBooks(request: BookImportRequest, actor: User) {
    const batchId = randomUUID();
    const invalid: ImportResult[] = [];
    const groups = new Map<string, TitleGroup>();

    request.rows.forEach((raw, index) => {
      const rowNumber = index + 1;
      const parsed = bookImportRowSchema.safeParse(raw);
      if (!parsed.success) {
        const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
        invalid.push({
          rows: [rowNumber],
          outcome: "invalid",
          title: text(raw.title),
          author: text(raw.author),
          isbn: text(raw.isbn) || null,
          copies: 0,
          bookId: null,
          message: parsed.error.issues.map((issue) => issue.message).join("; "),
        });
        return;
      }
      const key = groupKey(parsed.data);
      const existing = groups.get(key);
      if (existing) {
        existing.rows.push(rowNumber);
        existing.data.copies = Math.min(MAX_COPIES_PER_TITLE, existing.data.copies + parsed.data.copies);
      } else {
        groups.set(key, { key, rows: [rowNumber], data: { ...parsed.data } });
      }
    });

    const processed = await mapLimited([...groups.values()], CONCURRENCY, async (group): Promise<ImportResult> => {
      const { data } = group;
      const base = { rows: group.rows, title: data.title, author: data.author, isbn: data.isbn ?? null, copies: data.copies };
      const merged = group.rows.length > 1 ? ` (rows ${group.rows.join(", ")} combined)` : "";
      try {
        const match = await importRepository.findExisting(data);
        if (request.dryRun) {
          return match
            ? { ...base, outcome: "will_add_copies", bookId: match.id, message: `Already in the catalog as “${match.title}”. ${copiesText(data.copies)} will be added${merged}.` }
            : { ...base, outcome: "will_create", bookId: null, message: `New title with ${copiesText(data.copies)}${merged}.` };
        }
        if (match) {
          const result = await importRepository.addCopies(match.id, data.copies, data.condition, actor, batchId);
          return { ...base, outcome: "copies_added", bookId: result.bookId, copies: result.copiesAdded, message: `Added ${copiesText(result.copiesAdded)} to “${match.title}”${merged}.` };
        }
        const result = await importRepository.createTitle(data, actor, batchId);
        return { ...base, outcome: "created", bookId: result.bookId, copies: result.copiesAdded, message: `Added to the catalog with ${copiesText(result.copiesAdded)}${merged}.` };
      } catch (error) {
        return { ...base, outcome: "failed", bookId: null, copies: 0, message: failureMessage(error) };
      }
    });

    const results = [...processed, ...invalid].sort((a, b) => a.rows[0] - b.rows[0]);
    const count = (...outcomes: ImportOutcome[]) => results.filter((result) => outcomes.includes(result.outcome)).length;
    return {
      batchId,
      dryRun: request.dryRun,
      totals: {
        rows: request.rows.length,
        newTitles: count("created", "will_create"),
        existingTitles: count("copies_added", "will_add_copies"),
        copies: results.reduce((sum, result) => (result.outcome === "invalid" || result.outcome === "failed" ? sum : sum + result.copies), 0),
        invalid: count("invalid"),
        failed: count("failed"),
      },
      results,
    };
  }
}
