import { apiRequest } from "@/lib/api/request";

export interface SavedBookItem {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  category: string;
  coverImageUrl: string | null;
  savedAt: string;
  availableCopies: number;
}

export async function fetchSavedBooksApi(token: string | null): Promise<SavedBookItem[]> {
  if (!token) return [];
  return apiRequest<SavedBookItem[]>("/saved", { token, fallbackMessage: "We couldn't load your Want to read list." });
}

export async function fetchSavedStatusApi(bookId: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  try {
    const result = await apiRequest<{ saved: boolean }>(`/saved/${encodeURIComponent(bookId)}`, {
      token,
      fallbackMessage: "We couldn't check your Want to read list.",
    });
    return result.saved;
  } catch {
    return false;
  }
}

export async function setSavedApi(bookId: string, saved: boolean, token: string | null): Promise<boolean> {
  const result = await apiRequest<{ saved: boolean }>(`/saved/${encodeURIComponent(bookId)}`, {
    method: saved ? "PUT" : "DELETE",
    token,
    fallbackMessage: "We couldn't update your Want to read list. Try again.",
  });
  return result.saved;
}
