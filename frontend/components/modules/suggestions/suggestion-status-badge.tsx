"use client";

import type { SuggestionStatus } from "@/hooks/api/useSuggestions";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

type Language = "en" | "uz" | "ru";

const LABEL: Record<SuggestionStatus, Record<Language, string>> = {
  PENDING: { en: "Awaiting review", uz: "Ko'rib chiqilmoqda", ru: "На рассмотрении" },
  ORDERED: { en: "Ordered", uz: "Buyurtma qilindi", ru: "Заказана" },
  ADDED: { en: "Added to catalog", uz: "Katalogga qo'shildi", ru: "Добавлена в каталог" },
  DECLINED: { en: "Not acquired", uz: "Olinmaydi", ru: "Не будет закуплена" },
};

const TONE: Record<SuggestionStatus, string> = {
  PENDING: "bg-muted text-muted-foreground border-border",
  ORDERED: "bg-brand-blue/10 text-brand-blue border-brand-blue/20 dark:text-blue-400",
  ADDED: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-400",
  DECLINED: "bg-muted text-foreground border-border",
};

export function SuggestionStatusBadge({ status }: { status: SuggestionStatus }) {
  const { language } = useLanguage();
  return (
    <span className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap", TONE[status])}>
      {LABEL[status][language as Language]}
    </span>
  );
}
