import Link from "next/link";
import { Inbox } from "lucide-react";
import type { StaffSuggestionPage, SuggestionStatus } from "@/hooks/api/useSuggestions";
import { formatTashkentDate } from "@/lib/utils/tashkent-time";
import { cn } from "@/lib/utils";
import { SuggestionStatusBadge } from "./suggestion-status-badge";
import { SuggestionReviewActions } from "./suggestion-review-actions";

const FILTERS: Array<{ label: string; status?: SuggestionStatus }> = [
  { label: "Awaiting review", status: "PENDING" },
  { label: "Ordered", status: "ORDERED" },
  { label: "Added", status: "ADDED" },
  { label: "Declined", status: "DECLINED" },
  { label: "All" },
];

interface SuggestionReviewBoardProps {
  data: StaffSuggestionPage | null;
  status?: SuggestionStatus;
}

/** Librarian queue of reader purchase suggestions, filterable by status. */
export function SuggestionReviewBoard({ data, status }: SuggestionReviewBoardProps) {
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const hrefFor = (next: { status?: SuggestionStatus; page?: number }) => {
    const params = new URLSearchParams();
    if (next.status) params.set("status", next.status);
    else params.set("status", "ALL");
    if (next.page && next.page > 1) params.set("page", String(next.page));
    return `/assistant/suggestions?${params.toString()}`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold font-display text-foreground flex items-center gap-2">
            <Inbox className="h-6 w-6 text-brand-blue shrink-0" aria-hidden="true" />
            Purchase Requests
          </h1>
          <p className="text-sm text-muted-foreground">Titles readers asked the library to acquire. Decisions are visible to the reader.</p>
        </div>
        {data && (
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-brand-yellow/20 text-foreground border border-brand-yellow/40">
            {data.pending} awaiting review
          </span>
        )}
      </header>

      <nav aria-label="Filter by status" className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((filter) => {
          const active = filter.status === status;
          return (
            <Link
              key={filter.label}
              href={hrefFor({ status: filter.status })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "shrink-0 inline-flex items-center min-h-11 px-4 rounded-full border text-xs font-semibold transition-colors",
                active ? "bg-foreground text-background border-foreground" : "bg-card text-foreground border-border hover:bg-muted",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {!data ? (
        <p role="alert" className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          We couldn&apos;t load purchase requests. Refresh the page; if it keeps failing, check that the library server is running.
        </p>
      ) : data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No requests in this list. New suggestions from readers appear under Awaiting review.
        </div>
      ) : (
        <ul className="space-y-3">
          {data.items.map((item) => (
            <li key={item.id} className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display font-bold text-base text-foreground break-words">{item.title}</p>
                  <p className="text-sm text-muted-foreground break-words">
                    {item.author}
                    {item.isbn ? <span className="font-mono"> · ISBN {item.isbn}</span> : null}
                  </p>
                </div>
                <SuggestionStatusBadge status={item.status} />
              </div>
              {item.note && <p className="text-sm text-foreground bg-muted/50 rounded-xl px-3 py-2 break-words">“{item.note}”</p>}
              <p className="text-xs text-muted-foreground">
                Requested by {item.student.firstName} {item.student.lastName} · {formatTashkentDate(item.createdAt)}
                {item.reviewedBy && item.reviewedAt
                  ? ` · Reviewed by ${item.reviewedBy.firstName} ${item.reviewedBy.lastName} on ${formatTashkentDate(item.reviewedAt)}`
                  : ""}
              </p>
              {item.reviewNote && <p className="text-xs text-foreground"><span className="font-semibold">Reason given:</span> {item.reviewNote}</p>}
              <SuggestionReviewActions id={item.id} status={item.status} />
            </li>
          ))}
        </ul>
      )}

      {data && totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-2">
          {data.page > 1 ? (
            <Link href={hrefFor({ status, page: data.page - 1 })} className="min-h-11 inline-flex items-center px-4 rounded-full border border-border text-xs font-semibold hover:bg-muted">
              ← Newer
            </Link>
          ) : <span />}
          <span className="text-xs text-muted-foreground">Page {data.page} of {totalPages}</span>
          {data.page < totalPages ? (
            <Link href={hrefFor({ status, page: data.page + 1 })} className="min-h-11 inline-flex items-center px-4 rounded-full border border-border text-xs font-semibold hover:bg-muted">
              Older →
            </Link>
          ) : <span />}
        </nav>
      )}
    </div>
  );
}
