/** Base URL of the Express API (versioned). */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

/** An error the API returned, with its stable machine-readable code. */
export class ApiRequestError extends Error {
  constructor(message: string, public readonly code?: string, public readonly status?: number, public readonly details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  token?: string | null;
  body?: unknown;
  /** Shown when the API is unreachable or answers without a message. */
  fallbackMessage: string;
}

/** Authenticated JSON request to the API. Personal data is never cached by Next. */
export async function apiRequest<T>(path: string, { method = "GET", token, body, fallbackMessage }: RequestOptions): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      cache: "no-store",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiRequestError("We couldn't reach the library server. Check your connection and try again.", "NETWORK_ERROR");
  }

  const json = (await response.json().catch(() => null)) as
    | { data?: T; error?: { message?: string; code?: string; details?: unknown } }
    | null;
  if (!response.ok) {
    throw new ApiRequestError(json?.error?.message || fallbackMessage, json?.error?.code, response.status, json?.error?.details);
  }
  return json?.data as T;
}

/** Reads the user-facing message and code from any thrown value. */
export function describeError(error: unknown, fallback: string): { message: string; code?: string } {
  if (error instanceof ApiRequestError) return { message: error.message, code: error.code };
  if (error instanceof Error && error.message) return { message: error.message };
  return { message: fallback };
}
