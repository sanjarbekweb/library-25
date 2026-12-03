import { z } from "zod";
import { CopyCondition, CopyStatus } from "@prisma/client";

export const checkoutSchema = z.object({
  copyId: z.string().trim().min(1, "Copy ID or Barcode is required").max(64),
  studentId: z.string().trim().min(1, "Student ID is required").max(64),
  dueDays: z
    .number()
    .int()
    .min(1, "Due days must be at least 1")
    .max(30, "Due days cannot exceed 30")
    .default(14),
  expectedVersion: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

export const checkinSchema = z.object({
  copyId: z.string().trim().min(1, "Copy ID or Barcode is required").max(64),
  condition: z.nativeEnum(CopyCondition).optional(),
  // A returned copy goes back to the shelf, to repair, or is recorded lost — never
  // straight to BORROWED/RESERVED, which would leave a copy with no holder or loan.
  status: z.enum([CopyStatus.AVAILABLE, CopyStatus.MAINTENANCE, CopyStatus.LOST]).optional(),
  notes: z.string().trim().max(500, "Notes cannot exceed 500 characters").optional(),
  expectedVersion: z.number().int().nonnegative().optional(),
  idempotencyKey: z.string().min(1).max(128).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type CheckinInput = z.infer<typeof checkinSchema>;

export const circulationSearchSchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
});
