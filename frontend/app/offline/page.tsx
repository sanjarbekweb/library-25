import type { Metadata } from "next";
import { OfflineRetry } from "./offline-retry";
import { BrandMark } from "@/components/shared/brand-mark";

export const metadata: Metadata = {
  title: "You're offline",
  robots: { index: false },
};

/**
 * Shown by the service worker when a page is requested without a connection and no saved copy
 * exists. Static so it can be stored at install time.
 */
export default function OfflinePage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-xs space-y-5">
        <BrandMark className="mx-auto h-14 w-14" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-extrabold text-foreground">You&apos;re offline</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            libra25 needs a connection to show live shelf availability, place holds and record checkouts.
            Pages you opened recently may still be available.
          </p>
        </div>
        <OfflineRetry />
        <p className="text-xs text-muted-foreground">
          Holds and loans are never changed while you are offline.
        </p>
      </div>
    </main>
  );
}
