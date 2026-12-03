import { apiRequest } from "@/lib/api/request";

export type BookImportField =
  | "title"
  | "author"
  | "isbn"
  | "category"
  | "description"
  | "coverImageUrl"
  | "publicationYear"
  | "copies"
  | "condition";

export type BookImportPayloadRow = Partial<Record<BookImportField, string>>;

export type ImportOutcome = "created" | "copies_added" | "will_create" | "will_add_copies" | "invalid" | "failed";

export interface ImportResult {
  rows: number[];
  outcome: ImportOutcome;
  title: string;
  author: string;
  isbn: string | null;
  copies: number;
  bookId: string | null;
  message: string;
}

export interface BookImportResponse {
  batchId: string;
  dryRun: boolean;
  totals: { rows: number; newTitles: number; existingTitles: number; copies: number; invalid: number; failed: number };
  results: ImportResult[];
}

/** Send one chunk of pasted rows. `dryRun` previews matches without saving anything. */
export async function importBooksApi(rows: BookImportPayloadRow[], dryRun: boolean, token: string | null): Promise<BookImportResponse> {
  return apiRequest<BookImportResponse>("/books/import", {
    method: "POST",
    token,
    body: { dryRun, rows },
    fallbackMessage: dryRun
      ? "We couldn't check these books against the catalog. Try again in a moment."
      : "We couldn't finish the import. Books already saved stay in the catalog; check the results and try the rest again.",
  });
}
