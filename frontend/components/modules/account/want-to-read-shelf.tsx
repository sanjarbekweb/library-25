"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import type { SavedBookItem } from "@/hooks/api/useSavedBooks";
import { BookCover } from "@/components/shared/book-cover";
import { useLanguage } from "@/components/providers/language-provider";

type Language = "en" | "uz" | "ru";

const COPY = {
  heading: { en: "Want to read", uz: "O'qimoqchiman", ru: "Хочу прочитать" },
  empty: {
    en: "Tap “Want to Read” on any book to keep it here for later.",
    uz: "Kitob sahifasida “O'qimoqchiman” tugmasini bosing — u shu yerda saqlanadi.",
    ru: "Нажмите «Хочу прочитать» на странице книги, и она появится здесь.",
  },
  onShelf: { en: "On shelf", uz: "Javonda", ru: "На полке" },
  allOut: { en: "All out", uz: "Band", ru: "Выдана" },
} satisfies Record<string, Record<Language, string>>;

/** Horizontal, thumb-scrollable shelf of saved titles with live availability. */
export function WantToReadShelf({ books }: { books: SavedBookItem[] }) {
  const { language } = useLanguage();
  const lang = language as Language;

  return (
    <section aria-labelledby="want-to-read-heading" className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs space-y-4">
      <h2 id="want-to-read-heading" className="text-base sm:text-lg font-bold font-display text-foreground flex items-center gap-2">
        <Heart className="h-5 w-5 text-brand-blue shrink-0" aria-hidden="true" />
        {COPY.heading[lang]} ({books.length})
      </h2>

      {books.length === 0 ? (
        <p className="text-sm text-muted-foreground">{COPY.empty[lang]}</p>
      ) : (
        <ul className="-mx-4 sm:mx-0 px-4 sm:px-0 flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:thin]">
          {books.map((book) => (
            <li key={book.id} className="snap-start shrink-0 w-28 sm:w-32">
              <Link href={`/books/${book.id}`} className="group block space-y-2">
                <BookCover
                  title={book.title}
                  author={book.author}
                  isbn={book.isbn}
                  coverImageUrl={book.coverImageUrl}
                  sizes="128px"
                  className="shadow-xs border border-border group-hover:border-brand-blue/40 transition-colors"
                />
                <span className="block text-xs font-semibold text-foreground line-clamp-2 leading-snug">{book.title}</span>
                <span
                  className={
                    book.availableCopies > 0
                      ? "inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                      : "inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground"
                  }
                >
                  <span className={book.availableCopies > 0 ? "h-1.5 w-1.5 rounded-full bg-emerald-500" : "h-1.5 w-1.5 rounded-full bg-muted-foreground/60"} />
                  {book.availableCopies > 0 ? `${COPY.onShelf[lang]} · ${book.availableCopies}` : COPY.allOut[lang]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
