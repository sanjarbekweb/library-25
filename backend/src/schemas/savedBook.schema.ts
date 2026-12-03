import { z } from "zod";

export const savedBookParamsSchema = z.object({
  bookId: z.string().trim().min(1, "Book ID is required").max(64),
});

export type SavedBookParams = z.infer<typeof savedBookParamsSchema>;
