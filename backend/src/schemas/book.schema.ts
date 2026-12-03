import { z } from 'zod';

export const getBooksQuerySchema = z.object({
  cursor: z.string().max(64).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'title-asc', 'title-desc', 'rating']).optional().catch(undefined)
});

export const createBookSchema = z.object({
  title: z.string().min(1).max(200),
  author: z.string().min(1).max(200),
  isbn: z.string().trim().max(20).optional(),
  category: z.string().min(1).max(100),
  description: z.string().max(5000).optional(),
  // Only http(s) — blocks javascript:/data: URLs from being rendered as cover links.
  coverImageUrl: z.string().url().regex(/^https?:\/\//i, 'Cover URL must use http or https').optional(),
  publicationYear: z.number().int().min(0).max(new Date().getFullYear() + 1).optional(),
  initialCopyCount: z.number().int().min(1).max(50).default(1),
  initialCopyCondition: z.enum(["MINT", "GOOD", "FAIR", "DAMAGED"]).default("MINT"),
});

export type GetBooksQuery = z.infer<typeof getBooksQuerySchema>;
export type CreateBookDto = z.infer<typeof createBookSchema>;

export const addCopySchema = z.object({
  barcode: z.string().trim().min(3).max(64).optional(),
  condition: z.enum(["MINT", "GOOD", "FAIR", "DAMAGED"]).default("MINT"),
});

export type AddCopyDto = z.infer<typeof addCopySchema>;
