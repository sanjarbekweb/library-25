"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { toast } from "react-toastify";
import { AlertTriangle, CheckCircle2, ClipboardPaste, Download, FileUp, Loader2, RotateCcw, Upload } from "lucide-react";
import { importBooksApi, type BookImportField, type BookImportResponse, type ImportOutcome, type ImportResult } from "@/hooks/api/useBookImport";
import { describeError } from "@/lib/api/request";
import { IMPORT_FIELDS, IMPORT_TEMPLATE_CSV, parseSheet, prepareRows, type ColumnMapping, type ParsedSheet } from "@/lib/books/import-parser";
import { downloadBlob } from "@/lib/reports/export-table";
import { playInterfaceSound } from "@/lib/ui/interface-sounds";
import { cn } from "@/lib/utils";

const CHUNK_SIZE = 100;
const PREVIEW_ROWS = 25;

const OUTCOME_LABELS: Record<ImportOutcome, string> = {
  created: "Added",
  copies_added: "Copies added",
  will_create: "New title",
  will_add_copies: "Adds copies",
  invalid: "Needs fixing",
  failed: "Not saved",
};

const OUTCOME_STYLES: Record<ImportOutcome, string> = {
  created: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  copies_added: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
  will_create: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  will_add_copies: "bg-brand-blue/10 text-brand-blue border-brand-blue/20",
  invalid: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  failed: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
};

type Stage = "paste" | "review" | "done";

interface RunState {
  mode: "check" | "import";
  done: number;
  total: number;
}

/** Merge chunked responses into one, translating chunk row numbers back to pasted line numbers. */
function mergeResponses(parts: { response: BookImportResponse; lines: number[] }[], dryRun: boolean): BookImportResponse {
  const results: ImportResult[] = parts.flatMap(({ response, lines }) =>
    response.results.map((result) => ({ ...result, rows: result.rows.map((row) => lines[row - 1] ?? row) })),
  );
  const totals = parts.reduce(
    (sum, { response }) => ({
      rows: sum.rows + response.totals.rows,
      newTitles: sum.newTitles + response.totals.newTitles,
      existingTitles: sum.existingTitles + response.totals.existingTitles,
      copies: sum.copies + response.totals.copies,
      invalid: sum.invalid + response.totals.invalid,
      failed: sum.failed + response.totals.failed,
    }),
    { rows: 0, newTitles: 0, existingTitles: 0, copies: 0, invalid: 0, failed: 0 },
  );
  return { batchId: parts[0]?.response.batchId ?? "", dryRun, totals, results: results.sort((a, b) => a.rows[0] - b.rows[0]) };
}

function ResultsTable({ results }: { results: ImportResult[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <table className="w-full min-w-[36rem] text-sm">
        <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2.5 font-semibold">Row</th>
            <th scope="col" className="px-3 py-2.5 font-semibold">Book</th>
            <th scope="col" className="px-3 py-2.5 font-semibold">Copies</th>
            <th scope="col" className="px-3 py-2.5 font-semibold">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {results.map((result) => (
            <tr key={`${result.rows.join("-")}-${result.title}`} className="bg-card align-top">
              <td className="px-3 py-2.5 tabular-nums text-muted-foreground whitespace-nowrap">{result.rows.join(", ")}</td>
              <td className="px-3 py-2.5">
                <p className="font-medium text-foreground">{result.title || "Untitled row"}</p>
                <p className="text-xs text-muted-foreground">
                  {result.author}
                  {result.isbn ? <span className="font-mono"> · {result.isbn}</span> : null}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{result.message}</p>
              </td>
              <td className="px-3 py-2.5 tabular-nums text-foreground">{result.copies || "—"}</td>
              <td className="px-3 py-2.5">
                <span className={cn("whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold", OUTCOME_STYLES[result.outcome])}>
                  {OUTCOME_LABELS[result.outcome]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Paste rows from Excel / Google Sheets / CSV, map the columns, preview against the catalog, then import. */
export function BookImportWizard() {
  const { getToken } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("paste");
  const [text, setText] = useState("");
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>([]);
  const [preview, setPreview] = useState<BookImportResponse | null>(null);
  const [outcome, setOutcome] = useState<BookImportResponse | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const prepared = useMemo(() => (sheet ? prepareRows(sheet, mapping) : []), [sheet, mapping]);
  const ready = prepared.filter((row) => row.problems.length === 0);
  const withProblems = prepared.filter((row) => row.problems.length > 0);
  const missingRequired = IMPORT_FIELDS.filter((f) => f.required && !mapping.includes(f.field));

  function readPaste(value: string) {
    const parsed = parseSheet(value);
    if (parsed.cells.length === 0) {
      setError("We couldn't find any rows. Copy the cells from your spreadsheet (including the header row if you have one) and paste them here.");
      return;
    }
    setError(null);
    setSheet(parsed);
    setMapping(parsed.mapping);
    setPreview(null);
    setStage("review");
  }

  async function onFile(file: File) {
    if (file.size > 2_000_000) {
      setError("This file is larger than 2 MB. Split it into smaller files of up to 500 books each.");
      return;
    }
    const content = await file.text();
    setText(content);
    readPaste(content);
  }

  function changeMapping(column: number, field: BookImportField | null) {
    setMapping((current) =>
      current.map((existing, i) => {
        if (i === column) return field;
        return field && existing === field ? null : existing; // a field maps to one column only
      }),
    );
    setPreview(null);
  }

  async function send(dryRun: boolean) {
    if (ready.length === 0) return;
    setError(null);
    const chunks: { lines: number[]; payload: (typeof ready)[number]["payload"][] }[] = [];
    for (let i = 0; i < ready.length; i += CHUNK_SIZE) {
      const slice = ready.slice(i, i + CHUNK_SIZE);
      chunks.push({ lines: slice.map((row) => row.line), payload: slice.map((row) => row.payload) });
    }
    setRun({ mode: dryRun ? "check" : "import", done: 0, total: ready.length });
    const parts: { response: BookImportResponse; lines: number[] }[] = [];
    try {
      const token = await getToken();
      for (const chunk of chunks) {
        const response = await importBooksApi(chunk.payload, dryRun, token);
        parts.push({ response, lines: chunk.lines });
        setRun((current) => (current ? { ...current, done: current.done + chunk.payload.length } : current));
      }
      const merged = mergeResponses(parts, dryRun);
      if (dryRun) {
        setPreview(merged);
      } else {
        setOutcome(merged);
        setStage("done");
        playInterfaceSound("success");
        toast.success(`${merged.totals.newTitles} new titles and ${merged.totals.copies} copies are now in the catalog.`);
      }
    } catch (caught) {
      const message = describeError(caught, "The import stopped unexpectedly.").message;
      if (!dryRun && parts.length > 0) {
        // Some chunks were saved: show them so nothing is imported twice.
        setOutcome(mergeResponses(parts, false));
        setStage("done");
      }
      setError(message);
      playInterfaceSound("error");
    } finally {
      setRun(null);
    }
  }

  function reset() {
    setStage("paste");
    setText("");
    setSheet(null);
    setMapping([]);
    setPreview(null);
    setOutcome(null);
    setError(null);
  }

  const busy = run !== null;

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-3 gap-2 text-xs font-semibold" aria-label="Import steps">
        {(["Paste rows", "Check columns", "Import"] as const).map((label, i) => {
          const index = stage === "paste" ? 0 : stage === "review" ? 1 : 2;
          return (
            <li
              key={label}
              aria-current={i === index ? "step" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-2 rounded-full border px-3",
                i === index ? "border-foreground bg-foreground text-background" : i < index ? "border-border bg-muted text-foreground" : "border-border text-muted-foreground",
              )}
            >
              <span className="tabular-nums">{i + 1}</span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {stage === "paste" && (
        <section className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <ClipboardPaste className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              Paste your book list
            </h2>
            <p className="text-sm text-muted-foreground">
              Select the cells in Excel or Google Sheets, copy, and paste below. Include the header row (Title, Author, ISBN, Category, Year,
              Copies, Condition) so we can match columns — or paste without it in that order. Up to 500 books at a time.
            </p>
          </div>
          <label htmlFor="import-paste" className="sr-only">Book rows</label>
          <textarea
            id="import-paste"
            data-tour="import-paste"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData("text");
              if (pasted && !text) {
                event.preventDefault();
                setText(pasted);
                readPaste(pasted);
              }
            }}
            rows={10}
            spellCheck={false}
            placeholder={"Title\tAuthor\tISBN\tCopies\nO'tkan kunlar\tAbdulla Qodiriy\t\t5\nTo Kill a Mockingbird\tHarper Lee\t978-0-06-112008-4\t3"}
            className="w-full rounded-xl border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground placeholder:text-muted-foreground/60"
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={() => readPaste(text)}
              disabled={!text.trim()}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"
            >
              Read rows
            </button>
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              Open a CSV file
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void onFile(file);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => downloadBlob(new Blob(["﻿", IMPORT_TEMPLATE_CSV], { type: "text/csv;charset=utf-8" }), "libra25-book-import-template.csv")}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold text-brand-blue hover:underline"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download a template
            </button>
          </div>
        </section>
      )}

      {stage === "review" && sheet && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-foreground">Check the columns</h2>
                <p className="text-sm text-muted-foreground">
                  {sheet.headerDetected ? "We matched your header row. " : "No header row found, so we used the standard order. "}
                  Change a column if it is wrong; choose “Skip” for columns you don&apos;t need.
                </p>
              </div>
              <button type="button" onClick={reset} className="min-h-11 inline-flex items-center gap-2 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-foreground">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Start over
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sheet.headers.map((header, column) => (
                <label key={column} className="space-y-1">
                  <span className="block truncate text-xs text-muted-foreground">
                    {header}
                    {sheet.cells[0]?.[column] ? <span className="text-muted-foreground/70"> — e.g. “{sheet.cells[0][column].slice(0, 30)}”</span> : null}
                  </span>
                  <select
                    value={mapping[column] ?? ""}
                    onChange={(event) => changeMapping(column, (event.target.value || null) as BookImportField | null)}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                  >
                    <option value="">Skip this column</option>
                    {IMPORT_FIELDS.map((option) => (
                      <option key={option.field} value={option.field}>
                        {option.label}
                        {option.required ? " (required)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            {missingRequired.length > 0 && (
              <p className="rounded-xl border border-brand-yellow/40 bg-brand-yellow/15 px-3 py-2 text-sm text-foreground">
                Choose which column holds the {missingRequired.map((f) => f.label.toLowerCase()).join(" and ")}.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">Rows found</p>
              <p className="text-2xl font-bold font-display tabular-nums">{prepared.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">Ready</p>
              <p className="text-2xl font-bold font-display tabular-nums">{ready.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">Need fixing</p>
              <p className={cn("text-2xl font-bold font-display tabular-nums", withProblems.length > 0 && "text-rose-600 dark:text-rose-400")}>{withProblems.length}</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="text-xs text-muted-foreground">Copies</p>
              <p className="text-2xl font-bold font-display tabular-nums">
                {ready.reduce((sum, row) => sum + (Number(row.payload.copies) || 1), 0)}
              </p>
            </div>
          </div>

          {prepared.length > 500 && (
            <p className="rounded-xl border border-brand-yellow/40 bg-brand-yellow/15 px-3 py-2 text-sm text-foreground">
              That is {prepared.length} rows. They will be sent in groups of {CHUNK_SIZE}; keep this page open until the import finishes.
            </p>
          )}

          {!preview ? (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">Preview</h3>
              <div className="overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[40rem] text-sm">
                  <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Row</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Title</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Author</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">ISBN</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Copies</th>
                      <th scope="col" className="px-3 py-2.5 font-semibold">Check</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {prepared.slice(0, PREVIEW_ROWS).map((row) => (
                      <tr key={row.line} className="bg-card">
                        <td className="px-3 py-2 tabular-nums text-muted-foreground">{row.line}</td>
                        <td className="px-3 py-2 text-foreground">{row.payload.title ?? "—"}</td>
                        <td className="px-3 py-2 text-muted-foreground">{row.payload.author ?? "—"}</td>
                        <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{row.payload.isbn ?? ""}</td>
                        <td className="px-3 py-2 tabular-nums text-muted-foreground">{row.payload.copies ?? "1"}</td>
                        <td className="px-3 py-2 text-xs">
                          {row.problems.length ? (
                            <span className="text-rose-600 dark:text-rose-400">{row.problems.join("; ")}</span>
                          ) : (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="Ready" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {prepared.length > PREVIEW_ROWS && <p className="text-xs text-muted-foreground">Showing the first {PREVIEW_ROWS} of {prepared.length} rows.</p>}
            </div>
          ) : (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">
                Catalog check: {preview.totals.newTitles} new titles, {preview.totals.existingTitles} already in the catalog, {preview.totals.copies} copies
                {preview.totals.invalid ? `, ${preview.totals.invalid} rows need fixing` : ""}
              </h3>
              <ResultsTable results={preview.results} />
            </div>
          )}

          <div className="sticky bottom-20 md:bottom-4 z-10 flex flex-col gap-2 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {run
                ? `${run.mode === "check" ? "Checking" : "Importing"} ${run.done} of ${run.total}…`
                : withProblems.length
                  ? `${withProblems.length} rows with problems will be skipped. Fix them in your sheet and paste them again later.`
                  : "Rows that match a title already in the catalog add copies to it instead of creating a duplicate."}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => send(true)}
                disabled={busy || ready.length === 0 || missingRequired.length > 0}
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-muted"
              >
                {run?.mode === "check" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Check against catalog
              </button>
              <button
                type="button"
                data-tour="import-confirm"
                onClick={() => send(false)}
                disabled={busy || ready.length === 0 || missingRequired.length > 0}
                className="min-h-11 inline-flex items-center justify-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background"
              >
                {run?.mode === "import" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
                Import {ready.length} {ready.length === 1 ? "book" : "books"}
              </button>
            </div>
          </div>
        </section>
      )}

      {stage === "done" && outcome && (
        <section className="space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              Import finished
            </h2>
            <p className="text-sm text-muted-foreground">
              {outcome.totals.newTitles} new titles added, {outcome.totals.existingTitles} existing titles received more copies,{" "}
              {outcome.totals.copies} copies in total. Every copy has a barcode and an entry in its history.
              {outcome.totals.failed ? ` ${outcome.totals.failed} rows were not saved — see below.` : ""}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href="/staff/books" className="min-h-11 inline-flex items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">
                Go to Books and copies
              </Link>
              <button type="button" onClick={reset} className="min-h-11 inline-flex items-center justify-center rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-muted">
                Import another list
              </button>
            </div>
          </div>
          <ResultsTable results={outcome.results} />
        </section>
      )}
    </div>
  );
}
