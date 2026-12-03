"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MousePointerClick, X } from "lucide-react";
import { START_TOUR_EVENT } from "@/components/shared/shortcuts/keyboard-shortcuts";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export interface TourStep {
  /** CSS selector of the element to spotlight, e.g. '[data-tour="desk"]'. Steps whose target is hidden are skipped. */
  target: string;
  title: string;
  body: string;
  /** When true the step waits for the user to click the highlighted control. */
  clickToContinue?: boolean;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 8;
const storageKey = (tourId: string) => `libra25_tour_${tourId}`;

function visibleRect(selector: string): Rect | null {
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
  for (const el of candidates) {
    const box = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    if (box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.display !== "none") {
      return { top: box.top - PADDING, left: box.left - PADDING, width: box.width + PADDING * 2, height: box.height + PADDING * 2 };
    }
  }
  return null;
}

function firstVisibleElement(selector: string): HTMLElement | null {
  return (
    Array.from(document.querySelectorAll<HTMLElement>(selector)).find((el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    }) ?? null
  );
}

/**
 * First-run coach marks: dims the screen, cuts a spotlight around one control at a time,
 * points at it, and explains what it does. Only the highlighted control stays clickable.
 * Finishes once per device (localStorage); "Replay the guided tour" in the shortcuts sheet restarts it.
 */
export function GuidedTour({ tourId, steps, autoStart = true }: { tourId: string; steps: TourStep[]; autoStart?: boolean }) {
  const { t } = useLanguage();
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  const finish = useCallback(() => {
    try {
      localStorage.setItem(storageKey(tourId), "done");
    } catch {
      // ignore
    }
    setIndex(null);
  }, [tourId]);

  // Auto-start once per device, after the page has painted.
  useEffect(() => {
    if (!autoStart) return;
    let done = false;
    try {
      done = localStorage.getItem(storageKey(tourId)) === "done";
    } catch {
      done = true;
    }
    if (done) return;
    const timer = setTimeout(() => setIndex(0), 900);
    return () => clearTimeout(timer);
  }, [autoStart, tourId]);

  useEffect(() => {
    const onStart = () => setIndex(0);
    window.addEventListener(START_TOUR_EVENT, onStart);
    return () => window.removeEventListener(START_TOUR_EVENT, onStart);
  }, []);

  // Measure the current target; skip steps whose target is not on screen (e.g. desktop-only controls on a phone).
  useLayoutEffect(() => {
    if (index === null) return;
    const step = steps[index];
    const el = step ? firstVisibleElement(step.target) : null;
    if (!step || !el) {
      // Missing step or hidden target (e.g. a desktop-only control on a phone): move on.
      const skip = setTimeout(() => {
        if (step && index + 1 < steps.length) setIndex(index + 1);
        else finish();
      }, 0);
      return () => clearTimeout(skip);
    }
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const measure = () => {
      setRect(visibleRect(step.target));
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    measure();
    const settle = setTimeout(measure, 350);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(settle);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [index, steps, finish]);

  const next = useCallback(() => {
    setIndex((current) => {
      if (current === null) return null;
      if (current + 1 >= steps.length) {
        finish();
        return null;
      }
      return current + 1;
    });
  }, [steps.length, finish]);

  const back = () => setIndex((current) => (current && current > 0 ? current - 1 : current));

  // Keyboard: Esc skips, arrows move, Enter continues.
  useEffect(() => {
    if (index === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
      else if (event.key === "ArrowRight" || event.key === "Enter") next();
      else if (event.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, next, finish]);

  // Click-to-continue steps advance when the highlighted control itself is pressed.
  useEffect(() => {
    if (index === null || !steps[index]?.clickToContinue) return;
    const el = firstVisibleElement(steps[index].target);
    if (!el) return;
    const onClick = () => setTimeout(next, 150);
    el.addEventListener("click", onClick, { once: true });
    return () => el.removeEventListener("click", onClick);
  }, [index, steps, next]);

  if (index === null || !rect || typeof document === "undefined") return null;
  const step = steps[index];
  if (!step) return null;

  const isPhone = viewport.width < 640;
  const below = rect.top + rect.height + 220 < viewport.height;
  const cardWidth = Math.min(340, viewport.width - 32);
  const cardLeft = Math.max(16, Math.min(rect.left + rect.width / 2 - cardWidth / 2, viewport.width - cardWidth - 16));
  const cardStyle: React.CSSProperties = isPhone
    ? { left: 16, right: 16, bottom: "calc(16px + env(safe-area-inset-bottom))" }
    : below
    ? { top: rect.top + rect.height + 16, left: cardLeft, width: cardWidth }
    : { top: Math.max(16, rect.top - 16 - 200), left: cardLeft, width: cardWidth };

  // Four blockers around the spotlight keep everything except the highlighted control inactive.
  const blockers: React.CSSProperties[] = [
    { top: 0, left: 0, width: "100%", height: Math.max(0, rect.top) },
    { top: rect.top + rect.height, left: 0, width: "100%", bottom: 0 },
    { top: rect.top, left: 0, width: Math.max(0, rect.left), height: rect.height },
    { top: rect.top, left: rect.left + rect.width, right: 0, height: rect.height },
  ];

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" className="fixed inset-0 z-[90]">
      {blockers.map((style, i) => (
        <div key={i} className="absolute" style={style} onClick={step.clickToContinue ? undefined : next} />
      ))}

      {/* Spotlight: the huge shadow dims the page; the hole shows the control. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-2xl ring-2 ring-brand-yellow transition-all duration-300 ease-out"
        style={{ ...rect, boxShadow: "0 0 0 9999px rgba(8, 10, 14, 0.66)" }}
      />

      {/* Pointer */}
      <MousePointerClick
        aria-hidden="true"
        className="pointer-events-none absolute h-7 w-7 text-brand-yellow drop-shadow-lg motion-safe:animate-[tour-point_1.2s_ease-in-out_infinite]"
        style={{ top: rect.top + rect.height - 6, left: rect.left + rect.width - 14 }}
      />

      <div
        className="absolute rounded-3xl border border-border bg-card p-5 text-foreground shadow-2xl motion-safe:animate-[tour-pop_220ms_cubic-bezier(0.16,1,0.3,1)]"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-blue">
            {t("tourStep", "Step")} {index + 1} / {steps.length}
          </p>
          <button
            type="button"
            onClick={finish}
            aria-label={t("tourSkip", "Skip tour")}
            className="-m-2 flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2 id="tour-title" className="mt-1 font-display text-lg font-bold">{step.title}</h2>
        <p id="tour-body" className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>

        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-1" aria-hidden="true">
            {steps.map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-all", i === index ? "w-5 bg-brand-blue" : "w-1.5 bg-border")} />
            ))}
          </div>
          <div className="flex gap-2">
            {index > 0 && (
              <button type="button" onClick={back} className="min-h-11 rounded-2xl px-4 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground">
                {t("tourBack", "Back")}
              </button>
            )}
            {step.clickToContinue ? (
              <span className="flex min-h-11 items-center px-2 text-xs font-semibold text-brand-blue">{t("tourClickHighlighted", "Click the highlighted button")}</span>
            ) : (
              <button
                type="button"
                onClick={next}
                autoFocus
                className="min-h-11 rounded-2xl bg-brand-blue px-5 text-sm font-semibold text-white hover:bg-brand-blue/90"
              >
                {index + 1 === steps.length ? t("tourDone", "Got it") : t("tourNext", "Next")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
