"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { CatalogListBook } from "@/lib/api-client";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 3800;
/** Typographic covers for titles without an image — drawn from the core palette only. */
const FALLBACK_COVERS = [
  "bg-brand-blue text-white",
  "bg-brand-yellow text-foreground",
  "bg-foreground text-background",
  "bg-muted text-foreground",
];

function coverTone(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return FALLBACK_COVERS[hash % FALLBACK_COVERS.length];
}

interface HeroShelfProps {
  books: CatalogListBook[];
  labels: { region: string; previous: string; next: string; pause: string; play: string; available: (n: number) => string; waitlist: string };
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Tilt a cover toward the mouse. Touch users get a still cover. */
function tilt(event: ReactPointerEvent<HTMLAnchorElement>) {
  if (event.pointerType !== "mouse") return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  // Pointer-driven, so it stays on with reduced motion — just gentler and without the lift.
  const gentle = prefersReducedMotion();
  const angle = gentle ? 8 : 22;
  el.style.setProperty("--ry", `${(x * angle).toFixed(2)}deg`);
  el.style.setProperty("--rx", `${(-y * angle).toFixed(2)}deg`);
  el.style.setProperty("--lift", gentle ? "0px" : "-10px");
  el.style.setProperty("--glare-x", `${((x + 0.5) * 100).toFixed(0)}%`);
  el.style.setProperty("--glare-y", `${((y + 0.5) * 100).toFixed(0)}%`);
}

function untilt(event: ReactPointerEvent<HTMLAnchorElement>) {
  const el = event.currentTarget;
  el.style.setProperty("--ry", "0deg");
  el.style.setProperty("--rx", "0deg");
  el.style.setProperty("--lift", "0px");
}

/**
 * "New on the shelf": the library's latest titles standing on a shelf. Scrolls by itself,
 * pauses on hover, focus or touch, swipes on phones, and stops entirely for reduced motion.
 */
export function HeroShelf({ books, labels }: HeroShelfProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const interacting = useRef(false);
  // null = follow the system: plays by default, starts paused when reduced motion is on.
  const [playChoice, setPlayChoice] = useState<boolean | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);

  const step = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const item = track.querySelector<HTMLElement>("li");
    const distance = item ? item.offsetWidth + 20 : track.clientWidth * 0.5;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    const atStart = track.scrollLeft <= 8;
    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    if (direction === 1 && atEnd) track.scrollTo({ left: 0, behavior });
    else if (direction === -1 && atStart) track.scrollTo({ left: track.scrollWidth, behavior });
    else track.scrollBy({ left: distance * direction, behavior });
  }, []);

  const playing = playChoice ?? !reducedMotion;
  const autoplay = playing && books.length > 3;

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => {
      if (!interacting.current && document.visibilityState === "visible") step(1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [autoplay, step]);

  const pause = () => {
    interacting.current = true;
  };
  const resume = () => {
    interacting.current = false;
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="relative"
      onPointerEnter={pause}
      onPointerLeave={resume}
      onFocusCapture={pause}
      onBlurCapture={resume}
      onTouchStart={pause}
      onTouchEnd={() => window.setTimeout(resume, 2500)}
    >
      <ul
        ref={trackRef}
        className="shelf-track flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto overscroll-x-contain px-4 pt-10 pb-0 sm:scroll-px-6 sm:px-6 lg:scroll-px-8 lg:px-8"
        aria-live={autoplay ? "off" : "polite"}
      >
        {books.map((book, index) => (
          <li
            key={book.id}
            className="w-28 shrink-0 snap-start sm:w-36 lg:w-40 motion-safe:animate-[shelf-arrive_700ms_cubic-bezier(0.2,0.8,0.2,1)_both]"
            style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
            aria-roledescription="slide"
            aria-label={`${index + 1} / ${books.length}`}
          >
            <Link
              href={`/books/${book.id}`}
              onPointerMove={tilt}
              onPointerLeave={untilt}
              className="group relative block aspect-[2/3] rounded-r-md rounded-l-[3px] shadow-[0_14px_24px_-12px_rgb(0_0_0/0.45)] transition-transform duration-200 ease-out will-change-transform [transform:perspective(800px)_rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))_translateY(var(--lift,0px))] focus-visible:[--lift:-10px]"
            >
              {book.coverImageUrl ? (
                // Covers come from any host a librarian pastes, so they bypass the image optimizer.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={book.coverImageUrl}
                  alt=""
                  loading={index < 6 ? "eager" : "lazy"}
                  decoding="async"
                  className="absolute inset-0 h-full w-full rounded-[inherit] object-cover"
                />
              ) : (
                <span className={cn("absolute inset-0 flex flex-col justify-between rounded-[inherit] p-3", coverTone(book.id))}>
                  <span className="line-clamp-4 font-display text-sm font-bold leading-tight sm:text-base">{book.title}</span>
                  <span className="line-clamp-2 text-[11px] opacity-80">{book.author}</span>
                </span>
              )}
              {/* Spine crease and moving glare give the cover some depth. */}
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-2 rounded-l-[3px] bg-gradient-to-r from-black/25 to-transparent" />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                style={{ background: "radial-gradient(circle at var(--glare-x, 50%) var(--glare-y, 50%), rgb(255 255 255 / 0.35), transparent 55%)" }}
              />
              <span className="sr-only">
                {book.title}, {book.author}. {book.availableCopies > 0 ? labels.available(book.availableCopies) : labels.waitlist}
              </span>
            </Link>
          </li>
        ))}
        <li aria-hidden="true" className="w-1 shrink-0" />
      </ul>

      {/* The shelf the books stand on. */}
      <div aria-hidden="true" className="relative mx-0 h-4 bg-brand-yellow shadow-[0_10px_18px_-10px_rgb(0_0_0/0.35)]">
        <div className="absolute inset-x-0 top-0 h-px bg-black/10" />
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 px-4 sm:px-6 lg:px-8">
        {books.length > 3 && (
          <button
            type="button"
            onClick={() => setPlayChoice(!playing)}
            aria-label={playing ? labels.pause : labels.play}
            className="h-11 w-11 inline-flex items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={labels.previous}
          className="h-11 w-11 inline-flex items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label={labels.next}
          className="h-11 w-11 inline-flex items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
