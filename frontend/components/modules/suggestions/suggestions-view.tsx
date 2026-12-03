"use client";

import { Lightbulb } from "lucide-react";
import type { MySuggestion } from "@/hooks/api/useSuggestions";
import { formatTashkentDate } from "@/lib/utils/tashkent-time";
import { useLanguage } from "@/components/providers/language-provider";
import { SuggestBookForm } from "./suggest-book-form";
import { SuggestionStatusBadge } from "./suggestion-status-badge";

type Language = "en" | "uz" | "ru";

const COPY = {
  heading: { en: "Suggest a Book", uz: "Kitob taklif qilish", ru: "Предложить книгу" },
  intro: {
    en: "Can't find a title in the catalog? Tell the library what to add. You can have up to 3 suggestions awaiting review.",
    uz: "Katalogda kitob topilmadimi? Kutubxonaga nimani qo'shishni ayting. Bir vaqtda 3 tagacha taklif yuborish mumkin.",
    ru: "Не нашли книгу в каталоге? Подскажите библиотеке, что добавить. Одновременно на рассмотрении может быть до 3 предложений.",
  },
  yours: { en: "Your suggestions", uz: "Takliflaringiz", ru: "Ваши предложения" },
  none: { en: "You haven't suggested any books yet.", uz: "Hali taklif yubormagansiz.", ru: "Вы ещё не предлагали книги." },
  librarianNote: { en: "Librarian's note", uz: "Kutubxonachi izohi", ru: "Комментарий библиотекаря" },
} satisfies Record<string, Record<Language, string>>;

export function SuggestionsView({ suggestions }: { suggestions: MySuggestion[] }) {
  const { language } = useLanguage();
  const lang = language as Language;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header className="space-y-2 border-b border-border pb-4">
        <h1 className="text-xl sm:text-2xl font-bold font-display text-foreground flex items-center gap-2">
          <Lightbulb className="h-6 w-6 text-brand-blue shrink-0" aria-hidden="true" />
          {COPY.heading[lang]}
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed">{COPY.intro[lang]}</p>
      </header>

      <section className="rounded-3xl border border-border bg-card p-4 sm:p-6 shadow-xs">
        <SuggestBookForm />
      </section>

      <section aria-labelledby="my-suggestions" className="space-y-3">
        <h2 id="my-suggestions" className="text-base sm:text-lg font-bold font-display text-foreground">
          {COPY.yours[lang]} ({suggestions.length})
        </h2>
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{COPY.none[lang]}</p>
        ) : (
          <ul className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
            {suggestions.map((item) => (
              <li key={item.id} className="p-4 space-y-1.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-foreground break-words">{item.title}</p>
                    <p className="text-xs text-muted-foreground break-words">
                      {item.author} · {formatTashkentDate(item.createdAt)}
                    </p>
                  </div>
                  <SuggestionStatusBadge status={item.status} />
                </div>
                {item.reviewNote && (
                  <p className="text-xs text-foreground bg-muted/50 rounded-lg px-3 py-2">
                    <span className="font-semibold">{COPY.librarianNote[lang]}:</span> {item.reviewNote}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
