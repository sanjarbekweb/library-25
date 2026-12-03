"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Thin progress bar at the top of the screen while a page is loading.
 * Starts when an internal link is clicked and finishes when the new route renders,
 * so slow pages never feel frozen.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const routeKeyRef = useRef(routeKey);
  useEffect(() => {
    routeKeyRef.current = routeKey;
  }, [routeKey]);

  // The route the user was on when a link was clicked. Loading lasts until the route changes.
  const [startedOn, setStartedOn] = useState<string | null>(null);
  const loading = startedOn !== null && startedOn === routeKey;

  // Route changed (or navigation never happened): fade the bar out, then hide it.
  useEffect(() => {
    if (startedOn === null) return;
    const timer = setTimeout(() => setStartedOn(null), loading ? 10_000 : 350);
    return () => clearTimeout(timer);
  }, [loading, startedOn]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      setStartedOn(routeKeyRef.current);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const state = startedOn === null ? "idle" : loading ? "loading" : "done";
  if (state === "idle") return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5">
      <div
        className={
          state === "loading"
            ? "h-full w-full origin-left bg-brand-blue animate-[nav-progress_8s_cubic-bezier(0.1,0.7,0.1,1)_forwards]"
            : "h-full w-full origin-left bg-brand-blue transition-opacity duration-300 opacity-0"
        }
      />
    </div>
  );
}
