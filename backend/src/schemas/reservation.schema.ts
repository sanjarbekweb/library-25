import { z } from "zod";

export const createReservationSchema = z.object({
  bookId: z.string().trim().min(1, "Book ID is required").max(64),
  copyId: z.string().trim().max(64).optional(),
  holdDays: z.number().int().min(1, "Hold duration must be at least 1 day").max(7, "Hold duration cannot exceed 7 days").default(2),
  // Must be a parseable date; the service clamps it to the 1–7 day hold window.
  holdUntilDate: z
    .string()
    .max(40)
    .refine((value) => !Number.isNaN(Date.parse(value)), "Choose a valid pickup date")
    .optional(),
  expectedVersion: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

export const cancelReservationSchema = z.object({
  reservationId: z.string().min(1, "Reservation ID is required"),
  expectedVersion: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

export const joinWaitlistSchema = z.object({
  bookId: z.string().trim().min(1, "Book ID is required").max(64),
});

export type JoinWaitlistInput = z.infer<typeof joinWaitlistSchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type CancelReservationInput = z.infer<typeof cancelReservationSchema>;
