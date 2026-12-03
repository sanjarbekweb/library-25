import { z } from "zod";

export const renewLoanSchema = z.object({
  loanId: z.string().trim().min(1, "Loan ID is required").max(64),
});

export type RenewLoanInput = z.infer<typeof renewLoanSchema>;
