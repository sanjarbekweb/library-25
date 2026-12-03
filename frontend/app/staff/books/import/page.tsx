import type { Metadata } from "next";
import Link from "next/link";
import { Upload } from "lucide-react";
import { BookImportWizard } from "@/components/modules/books/book-import-wizard";

export const metadata: Metadata = {
  title: "Import books",
  description: "Add many titles and copies at once by pasting rows from a spreadsheet.",
};

export default function ImportBooksPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-bold font-display text-foreground">
          <Upload className="h-6 w-6 shrink-0 text-brand-blue" aria-hidden="true" />
          Import books
        </h1>
        <p className="text-sm text-muted-foreground">
          Add a whole delivery at once. Paste rows from Excel, Google Sheets or a CSV file — we check them before anything is saved. To add a
          single title, use <Link href="/staff/books" className="font-semibold text-brand-blue hover:underline">Books and copies</Link>.
        </p>
      </header>
      <BookImportWizard />
    </div>
  );
}
