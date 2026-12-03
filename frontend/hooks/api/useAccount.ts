import { apiRequest } from "@/lib/api/request";

export interface AccountSummary {
  loans: {
    active: number;
    overdue: number;
    dueSoon: number;
    nextDue: { loanId: string; bookId: string; bookTitle: string; dueDate: string } | null;
  };
  holds: {
    readyForPickup: number;
    waiting: number;
    nextPickup: { reservationId: string; bookId: string; bookTitle: string; pickupBy: string } | null;
  };
  savedCount: number;
  pendingSuggestions: number;
  generatedAt: string;
}

export async function fetchAccountSummaryApi(token: string | null): Promise<AccountSummary | null> {
  if (!token) return null;
  try {
    return await apiRequest<AccountSummary>("/account/summary", { token, fallbackMessage: "We couldn't load your account summary." });
  } catch {
    return null;
  }
}
