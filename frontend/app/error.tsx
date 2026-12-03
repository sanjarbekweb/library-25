"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, LibraryBig } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary: keeps the shell usable when the catalog
 * service or database is briefly unavailable, instead of a blank crash.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Route Error]", error.digest ?? error.message);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center px-4 sm:px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blue/10 text-brand-blue">
          <LibraryBig className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-foreground">
          The library catalog is not responding
        </h1>
        <p className="text-sm text-muted-foreground">
          We could not load this page from the catalog index. Try again in a moment — your loans and
          holds are safe.
        </p>
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-center pt-2">
          <Button asChild variant="outline" className="rounded-full min-h-[44px] px-5">
            <Link href="/">Back to Home</Link>
          </Button>
          <Button onClick={reset} className="rounded-full min-h-[44px] px-5 bg-brand-blue text-white hover:bg-brand-blue/90 gap-2">
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reload Page
          </Button>
        </div>
      </div>
    </main>
  );
}
