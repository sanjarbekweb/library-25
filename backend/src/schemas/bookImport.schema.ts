import { z } from "zod";

export const BOOK_IMPORT_MAX_ROWS = 500;
export const BOOK_IMPORT_MAX_COPIES = 50;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => (value ? value : undefined));

/** "978-0-441-17271-9" → "9780441172719"; blank → undefined. */
export function normalizeIsbn(value: string | undefined): string | undefined {
  const compact = value?.replace(/[\s-]/g, "").toUpperCase();
  return compact ? compact : undefined;
}

/** One pasted spreadsheet row. Blank optional cells are treated as "not given". */
export const bookImportRowSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200, "Title is longer than 200 characters"),
  author: z.string().trim().min(1, "Author is required").max(200, "Author is longer than 200 characters"),
  isbn: optionalText(20)
    .transform(normalizeIsbn)
    .refine((value) => value === undefined || /^(?:\d{9}[\dX]|97[89]\d{10})$/.test(value), "ISBN must have 10 or 13 digits"),
  category: optionalText(100).transform((value) => value ?? "General"),
  description: optionalText(5000),
  coverImageUrl: optionalText(2048).refine(
    (value) => value === undefined || (/^https?:\/\//i.test(value) && URL.canParse(value)),
    "Cover link must start with http:// or https://",
  ),
  publicationYear: z.coerce
    .number()
    .int("Year must be a whole number")
    .min(0)
    .max(new Date().getFullYear() + 1, "Year is in the future")
    .optional(),
  copies: z.coerce
    .number()
    .int("Copies must be a whole number")
    .min(1, "Add at least one copy")
    .max(BOOK_IMPORT_MAX_COPIES, `At most ${BOOK_IMPORT_MAX_COPIES} copies per row`)
    .default(1),
  condition: z.enum(["MINT", "GOOD", "FAIR", "DAMAGED"]).default("GOOD"),
});

export type BookImportRow = z.infer<typeof bookImportRowSchema>;

/**
 * POST /books/import — rows are validated one by one in the service so a single bad row
 * is reported instead of rejecting the whole paste. dryRun previews without writing.
 */
export const bookImportRequestSchema = z.object({
  dryRun: z.boolean().default(false),
  rows: z
    .array(z.record(z.string(), z.unknown()))
    .min(1, "Paste at least one book")
    .max(BOOK_IMPORT_MAX_ROWS, `Import at most ${BOOK_IMPORT_MAX_ROWS} books at a time`),
});

export type BookImportRequest = z.infer<typeof bookImportRequestSchema>;
