"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Loader2, Send } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { createSuggestionApi } from "@/hooks/api/useSuggestions";
import { ApiRequestError, describeError } from "@/lib/api/request";
import { useLanguage } from "@/components/providers/language-provider";

type Language = "en" | "uz" | "ru";

const COPY = {
  title: { en: "Title", uz: "Kitob nomi", ru: "Название" },
  author: { en: "Author", uz: "Muallif", ru: "Автор" },
  isbn: { en: "ISBN (optional)", uz: "ISBN (ixtiyoriy)", ru: "ISBN (необязательно)" },
  note: { en: "Why should the library add it? (optional)", uz: "Nega kutubxonaga kerak? (ixtiyoriy)", ru: "Почему стоит добавить? (необязательно)" },
  notePlaceholder: {
    en: "For example: needed for the Grade 10 literature course.",
    uz: "Masalan: 10-sinf adabiyot darsi uchun kerak.",
    ru: "Например: нужна для курса литературы 10 класса.",
  },
  submit: { en: "Send Suggestion", uz: "Taklifni yuborish", ru: "Отправить предложение" },
  sent: {
    en: "Thanks! A librarian will review your suggestion.",
    uz: "Rahmat! Kutubxonachi taklifingizni ko'rib chiqadi.",
    ru: "Спасибо! Библиотекарь рассмотрит ваше предложение.",
  },
  openBook: { en: "Open it in the catalog →", uz: "Katalogda ochish →", ru: "Открыть в каталоге →" },
  failed: { en: "We couldn't send your suggestion. Try again.", uz: "Taklifni yuborib bo'lmadi.", ru: "Не удалось отправить предложение." },
} satisfies Record<string, Record<Language, string>>;

const inputClass =
  "w-full min-h-12 rounded-xl border border-border bg-background px-3.5 text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40";

/** Purchase suggestion form. Points to the catalog when the library already has the title. */
export function SuggestBookForm() {
  const { language } = useLanguage();
  const lang = language as Language;
  const { getToken } = useAuth();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [catalogBookId, setCatalogBookId] = useState<string | null>(null);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError(null);
    setCatalogBookId(null);

    startTransition(async () => {
      try {
        const token = await getToken();
        await createSuggestionApi(
          {
            title: String(data.get("title") ?? ""),
            author: String(data.get("author") ?? ""),
            isbn: String(data.get("isbn") ?? "") || undefined,
            note: String(data.get("note") ?? "") || undefined,
          },
          token,
        );
        form.reset();
        toast.success(COPY.sent[lang]);
        router.refresh();
      } catch (err) {
        if (err instanceof ApiRequestError && err.code === "ALREADY_IN_CATALOG") {
          const details = err.details as { bookId?: string } | undefined;
          setCatalogBookId(details?.bookId ?? null);
        }
        setError(describeError(err, COPY.failed[lang]).message);
      }
    });
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold text-foreground">{COPY.title[lang]}</span>
          <input name="title" required minLength={2} maxLength={200} autoComplete="off" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-foreground">{COPY.author[lang]}</span>
          <input name="author" required minLength={2} maxLength={120} autoComplete="off" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold text-foreground">{COPY.isbn[lang]}</span>
          <input name="isbn" inputMode="numeric" maxLength={20} pattern="[0-9Xx\- ]{10,17}" autoComplete="off" className={inputClass} />
        </label>
        <label className="space-y-1.5 sm:col-span-2">
          <span className="text-sm font-semibold text-foreground">{COPY.note[lang]}</span>
          <textarea
            name="note"
            rows={3}
            maxLength={500}
            placeholder={COPY.notePlaceholder[lang]}
            className={`${inputClass} py-3 resize-y`}
          />
        </label>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive space-y-1">
          <p>{error}</p>
          {catalogBookId && (
            <Link href={`/books/${catalogBookId}`} className="font-semibold underline underline-offset-2">
              {COPY.openBook[lang]}
            </Link>
          )}
        </div>
      )}

      <Button
        type="submit"
        disabled={isPending}
        className="w-full sm:w-auto min-h-12 rounded-full gap-2 px-6 font-bold bg-brand-blue text-white hover:bg-brand-blue/90 cursor-pointer"
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {COPY.submit[lang]}
      </Button>
    </form>
  );
}
