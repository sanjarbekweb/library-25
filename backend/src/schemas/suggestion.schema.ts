import { z } from "zod";

const isbnPattern = /^(?:97[89][- ]?)?(?:[0-9][- ]?){9}[0-9Xx]$/;

export const createSuggestionSchema = z.object({
  title: z.string().trim().min(2, "Enter the book's title").max(200, "Title is too long"),
  author: z.string().trim().min(2, "Enter the author's name").max(120, "Author name is too long"),
  isbn: z
    .string()
    .trim()
    .max(20)
    .refine((value) => value === "" || isbnPattern.test(value), "Enter a valid 10- or 13-digit ISBN, or leave it empty")
    .transform((value) => value || undefined)
    .optional(),
  note: z.string().trim().max(500, "Keep the note under 500 characters").optional(),
});

export const suggestionStatusValues = ["PENDING", "ORDERED", "ADDED", "DECLINED"] as const;

export const reviewSuggestionSchema = z
  .object({
    status: z.enum(["ORDERED", "ADDED", "DECLINED"]),
    reviewNote: z.string().trim().max(500, "Keep the note under 500 characters").optional(),
  })
  .refine((value) => value.status !== "DECLINED" || (value.reviewNote && value.reviewNote.length >= 3), {
    message: "Tell the reader why the suggestion was declined",
    path: ["reviewNote"],
  });

export const suggestionQuerySchema = z.object({
  status: z.enum(suggestionStatusValues).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const suggestionIdSchema = z.object({ id: z.string().trim().min(1).max(64) });

export type CreateSuggestionInput = z.infer<typeof createSuggestionSchema>;
export type ReviewSuggestionInput = z.infer<typeof reviewSuggestionSchema>;
export type SuggestionQuery = z.infer<typeof suggestionQuerySchema>;
