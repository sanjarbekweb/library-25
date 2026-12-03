import { apiRequest } from "@/lib/api/request";

export interface LoanRenewalResult {
  loanId: string;
  bookTitle: string;
  dueDate: string;
  renewalCount: number;
  renewalsLeft: number;
}

export async function renewLoanApi(loanId: string, token: string | null): Promise<LoanRenewalResult> {
  return apiRequest<LoanRenewalResult>(`/loans/${encodeURIComponent(loanId)}/renew`, {
    method: "POST",
    token,
    fallbackMessage: "We couldn't renew this loan. Try again, or ask at the circulation desk.",
  });
}
