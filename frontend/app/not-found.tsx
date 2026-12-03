import Link from "next/link";
import { BookX } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Page Not Found",
};

/** Library-styled 404 shown for unknown routes and missing book records. */
export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center px-4 sm:px-6 py-12">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-yellow/15 text-foreground">
          <BookX className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="font-display text-lg sm:text-xl font-bold text-foreground">
          This shelf is empty
        </h1>
        <p className="text-sm text-muted-foreground">
          The page or book you are looking for is not in the catalog index. It may have been removed or
          the link is incorrect.
        </p>
        <Button asChild className="rounded-full min-h-[44px] px-5 bg-brand-blue text-white hover:bg-brand-blue/90">
          <Link href="/catalog">Browse the Catalog</Link>
        </Button>
      </div>
    </main>
  );
}
