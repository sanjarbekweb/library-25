"use client";

import { useState } from "react";
import type { TrendPoint } from "@/lib/reports/report-format";

const SERIES = [
  { key: "checkouts", label: "Checked out", swatch: "bg-chart-checkouts" },
  { key: "returns", label: "Returned", swatch: "bg-chart-returns" },
] as const;

/** Grouped bars: checkouts vs returns per bucket, one axis, hover/focus tooltip per bucket. */
export function CirculationTrendChart({ points, caption }: { points: TrendPoint[]; caption: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => Math.max(p.checkouts, p.returns)));
  const ticks = [max, Math.round(max / 2), 0];
  const showEvery = points.length > 16 ? Math.ceil(points.length / 8) : 1;
  const current = active !== null ? points[active] : null;

  return (
    <figure className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-sm font-semibold text-foreground">{caption}</figcaption>
        <ul className="flex items-center gap-4 text-xs text-muted-foreground" aria-label="Legend">
          {SERIES.map((series) => (
            <li key={series.key} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${series.swatch}`} aria-hidden="true" />
              {series.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative">
        <div className="flex gap-2">
          <div className="flex h-44 flex-col justify-between py-0 text-[10px] tabular-nums text-muted-foreground text-right w-6 shrink-0" aria-hidden="true">
            {ticks.map((tick, i) => <span key={i} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{tick}</span>)}
          </div>
          <div className="relative min-w-0 flex-1">
            <div className="absolute inset-x-0 top-0 h-44 flex flex-col justify-between pointer-events-none" aria-hidden="true">
              <span className="border-t border-border/60" />
              <span className="border-t border-dashed border-border/40" />
              <span className="border-t border-border" />
            </div>
            <div className="relative flex h-44 items-end" onMouseLeave={() => setActive(null)}>
              {points.map((point, i) => (
                <button
                  key={point.key}
                  type="button"
                  className="group relative flex h-full min-w-0 flex-1 items-end justify-center gap-[2px] px-[1px] focus-visible:outline-2"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  aria-label={`${point.label}: ${point.checkouts} checked out, ${point.returns} returned`}
                >
                  <span className={`absolute inset-0 rounded-md ${active === i ? "bg-muted/70" : ""}`} aria-hidden="true" />
                  <span className="relative w-full max-w-3 rounded-t-[4px] bg-chart-checkouts" style={{ height: `${(point.checkouts / max) * 100}%` }} />
                  <span className="relative w-full max-w-3 rounded-t-[4px] bg-chart-returns" style={{ height: `${(point.returns / max) * 100}%` }} />
                </button>
              ))}
            </div>
            <div className="mt-1.5 flex" aria-hidden="true">
              {points.map((point, i) => (
                <span key={point.key} className="min-w-0 flex-1 truncate text-center text-[10px] text-muted-foreground">
                  {i % showEvery === 0 ? point.label : ""}
                </span>
              ))}
            </div>
            {current && active !== null && (
              <div
                role="status"
                className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-md"
                style={{ left: `${((active + 0.5) / points.length) * 100}%` }}
              >
                <p className="font-semibold text-foreground">{current.label}</p>
                <p className="text-muted-foreground whitespace-nowrap">
                  <span className="inline-block h-2 w-2 rounded-sm bg-chart-checkouts mr-1" aria-hidden="true" />
                  {current.checkouts} checked out
                </p>
                <p className="text-muted-foreground whitespace-nowrap">
                  <span className="inline-block h-2 w-2 rounded-sm bg-chart-returns mr-1" aria-hidden="true" />
                  {current.returns} returned
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </figure>
  );
}
