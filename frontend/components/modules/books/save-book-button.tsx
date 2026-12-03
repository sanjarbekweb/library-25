"use client";

import { useState, useTransition } from "react";
import { useAuth } from "@clerk/nextjs";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { setSavedApi } from "@/hooks/api/useSavedBooks";
import { describeError } from "@/lib/api/request";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

type Language = "en" | "uz" | "ru";

const COPY = {
  save: { en: "Want to Read", uz: "O'qimoqchiman", ru: "Хочу прочитать" },
  saved: { en: "On Your List", uz: "Ro'yxatingizda", ru: "В вашем списке" },
  added: { en: "Added to Want to read.", uz: "\"O'qimoqchiman\" ro'yxatiga qo'shildi.", ru: "Добавлено в «Хочу прочитать»." },
  removed: { en: "Removed from Want to read.", uz: "Ro'yxatdan olib tashlandi.", ru: "Удалено из списка." },
  failed: { en: "We couldn't update your list. Try again.", uz: "Ro'yxatni yangilab bo'lmadi.", ru: "Не удалось обновить список." },
} satisfies Record<string, Record<Language, string>>;

/** Toggles a title on the reader's private "Want to read" shelf (optimistic, rolls back on error). */
export function SaveBookButton({ bookId, initialSaved }: { bookId: string; initialSaved: boolean }) {
  const { language } = useLanguage();
  const lang = language as Language;
  const { getToken } = useAuth();
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  const toggle = () => {
    const next = !saved;
    setSaved(next);
    startTransition(async () => {
      try {
        const token = await getToken();
        await setSavedApi(bookId, next, token);
        toast.success(next ? COPY.added[lang] : COPY.removed[lang]);
      } catch (error) {
        setSaved(!next);
        toast.error(describeError(error, COPY.failed[lang]).message);
      }
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={saved}
      className={cn(
        "w-full sm:w-auto min-h-12 rounded-full gap-2 font-semibold px-6 cursor-pointer",
        saved && "border-brand-blue/40 bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/15 hover:text-brand-blue dark:text-blue-400",
      )}
    >
      {isPending ? (
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      ) : (
        <Heart className={cn("h-5 w-5", saved && "fill-current")} aria-hidden="true" />
      )}
      {saved ? COPY.saved[lang] : COPY.save[lang]}
    </Button>
  );
}
