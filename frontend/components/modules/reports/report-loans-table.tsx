"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ReportLoan } from "@/hooks/api/useReports";
import { LOAN_STATE_LABELS, formatDate, formatStamp } from "@/lib/reports/report-format";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 50;

const STATE_STYLES: Record<ReportLoan["state"], string> = {
  ON_LOAN: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
  OVERDUE: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  RETURNED: "bg-muted text-muted-foreground border-border",
};

/** Searchable borrowing register: who took which book, when it is due and whether it came back. */
export function ReportLoansTable({ loans }: { loans: ReportLoan[] }) {
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const deferred = useDeferredValue(query.trim().toLowerCase());

  const filtered = useMemo(() => {
    if (!deferred) return loans;
    return loans.filter((loan) =>
      [loan.readerName, loan.readerEmail, loan.title, loan.author, loan.barcode].some((value) => value.toLowerCase().includes(deferred)),
    );
  }, [loans, deferred]);

  const shown = filtered.slice(0, visible);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <label htmlFor="report-loans-search" className="sr-only">Search the loans register</label>
        <input
          id="report-loans-search"
          data-shortcut="search"
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setVisible(PAGE_SIZE);
          }}
          placeholder="Search by reader, title, author or barcode"
          className="h-11 w-full rounded-full border border-border bg-card pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {loans.length === 0 ? "No books were checked out in this period." : "No loans match your search. Try a reader's surname or a barcode."}
        </p>
      ) : (
        <>
          {/* Phone: stacked cards */}
          <ul className="space-y-2 md:hidden">
            {shown.map((loan) => (
              <li key={loan.id} className="rounded-2xl border border-border bg-card p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 font-semibold text-sm text-foreground break-words">{loan.title}</p>
                  <span className={cn("shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold", STATE_STYLES[loan.state])}>
                    {LOAN_STATE_LABELS[loan.state]}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground break-words">{loan.readerName} · {loan.readerEmail}</p>
                <p className="text-xs text-muted-foreground">
                  Borrowed {formatDate(loan.borrowedAt)} · Due {formatDate(loan.dueDate)}
                  {loan.returnedAt ? ` · Returned ${formatDate(loan.returnedAt)}` : ""}
                </p>
                <p className="text-[11px] font-mono text-muted-foreground">{loan.barcode}</p>
              </li>
            ))}
          </ul>

          {/* Tablet and desktop: table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Borrowed</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Reader</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Title</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Barcode</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Due</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Returned</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((loan) => (
                  <tr key={loan.id} className="bg-card hover:bg-muted/40">
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">{formatStamp(loan.borrowedAt)}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-foreground">{loan.readerName}</p>
                      <p className="text-xs text-muted-foreground">{loan.readerEmail}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-foreground">{loan.title}</p>
                      <p className="text-xs text-muted-foreground">{loan.author}</p>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap">{loan.barcode}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">{formatDate(loan.dueDate)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-muted-foreground">{formatDate(loan.returnedAt) || "—"}</td>
                    <td className="px-3 py-2.5">
                      <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap", STATE_STYLES[loan.state])}>
                        {LOAN_STATE_LABELS[loan.state]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Showing {shown.length} of {filtered.length} loans</span>
            {visible < filtered.length && (
              <button type="button" onClick={() => setVisible((count) => count + PAGE_SIZE * 2)} className="min-h-11 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground hover:bg-muted">
                Show more loans
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
