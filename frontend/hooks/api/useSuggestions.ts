import { apiRequest } from "@/lib/api/request";

export type SuggestionStatus = "PENDING" | "ORDERED" | "ADDED" | "DECLINED";

export interface SuggestionInput {
  title: string;
  author: string;
  isbn?: string;
  note?: string;
}

export interface MySuggestion {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  note: string | null;
  status: SuggestionStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface StaffSuggestion extends MySuggestion {
  student: { id: string; firstName: string; lastName: string; email: string };
  reviewedBy: { firstName: string; lastName: string } | null;
}

export interface StaffSuggestionPage {
  items: StaffSuggestion[];
  total: number;
  pending: number;
  page: number;
  limit: number;
}

export async function createSuggestionApi(input: SuggestionInput, token: string | null): Promise<MySuggestion> {
  return apiRequest<MySuggestion>("/suggestions", {
    method: "POST",
    token,
    body: input,
    fallbackMessage: "We couldn't send your suggestion. Try again in a moment.",
  });
}

export async function fetchMySuggestionsApi(token: string | null): Promise<MySuggestion[]> {
  if (!token) return [];
  return apiRequest<MySuggestion[]>("/suggestions/my", { token, fallbackMessage: "We couldn't load your suggestions." });
}

export async function fetchStaffSuggestionsApi(
  query: { status?: SuggestionStatus; page?: number },
  token: string | null,
): Promise<StaffSuggestionPage> {
  const params = new URLSearchParams();
  if (query.status) params.set("status", query.status);
  if (query.page) params.set("page", String(query.page));
  const search = params.toString();
  return apiRequest<StaffSuggestionPage>(`/suggestions${search ? `?${search}` : ""}`, {
    token,
    fallbackMessage: "We couldn't load purchase suggestions.",
  });
}

export async function reviewSuggestionApi(
  id: string,
  decision: { status: Exclude<SuggestionStatus, "PENDING">; reviewNote?: string },
  token: string | null,
): Promise<MySuggestion> {
  return apiRequest<MySuggestion>(`/suggestions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    token,
    body: decision,
    fallbackMessage: "We couldn't save this decision. Try again.",
  });
}
