// frontend/lib/api-client.ts
import { CACHE_TAGS, CACHE_TTL } from "@/lib/cache/tags";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

/** One title in a catalog page, as returned by `GET /api/v1/books`. */
export interface CatalogListBook {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  category: string;
  coverImageUrl: string | null;
  publicationYear: number | null;
  createdAt: string;
  /** Lendable copies (excludes LOST). */
  totalCopies: number;
  /** Copies on the shelf right now. Advisory until a reservation succeeds. */
  availableCopies: number;
}

export interface CatalogListResponse {
  data: CatalogListBook[];
  meta: { total: number; totalPages: number; page: number; limit: number };
}

export interface CatalogQuery {
  category?: string;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

/**
 * Public catalog listing from the backend.
 * Cached in the Next.js data cache for a minute and tagged with the catalog tag,
 * so book mutations (invalidateBookCache) refresh it immediately.
 */
export async function fetchCatalogBooks(params: CatalogQuery): Promise<CatalogListResponse> {
  const searchParams = new URLSearchParams();
  if (params.category && params.category !== "all") searchParams.set("category", params.category);
  if (params.search) searchParams.set("search", params.search.trim());
  if (params.sort) searchParams.set("sort", params.sort);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));

  const response = await fetch(`${API_URL}/books?${searchParams.toString()}`, {
    next: { revalidate: CACHE_TTL.SHORT, tags: [CACHE_TAGS.CATALOG] },
  });
  if (!response.ok) {
    throw new Error("The catalog index is temporarily unavailable. Refresh the page in a moment.");
  }
  return response.json();
}

/** Aggregate, non-personal library counts shown on the landing page. */
export interface PublicLibraryStats {
  titles: number;
  copies: number;
  availableCopies: number;
  readers: number;
  loansLast30Days: number;
}

/**
 * Real collection counts from the backend (cached ≤60s). Returns null when the API is
 * unreachable so the landing page omits numbers instead of inventing them.
 */
export async function fetchPublicStats(): Promise<PublicLibraryStats | null> {
  try {
    const response = await fetch(`${API_URL}/stats/public`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: PublicLibraryStats };
    return body.data ?? null;
  } catch {
    return null;
  }
}
