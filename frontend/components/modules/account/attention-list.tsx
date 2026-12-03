"use client";

import Link from "next/link";
import { AlertTriangle, BookCheck, ChevronRight, Clock, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AccountSummary } from "@/hooks/api/useAccount";
import { formatTashkentDate } from "@/lib/utils/tashkent-time";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

type Language = "en" | "uz" | "ru";

interface AttentionItem {
  key: string;
  href: string;
  icon: LucideIcon;
  tone: "danger" | "success" | "neutral";
  title: string;
  detail: string;
}

function buildItems(summary: AccountSummary, lang: Language): AttentionItem[] {
  const items: AttentionItem[] = [];
  const { loans, holds } = summary;

  if (loans.overdue > 0) {
    items.push({
      key: "overdue",
      href: "/loans",
      icon: AlertTriangle,
      tone: "danger",
      title:
        lang === "uz" ? `${loans.overdue} ta kitob muddati o'tgan` : lang === "ru" ? `Просрочено книг: ${loans.overdue}` : `${loans.overdue} overdue ${loans.overdue === 1 ? "book" : "books"}`,
      detail:
        lang === "uz" ? "Iltimos, ijara stoliga qaytaring." : lang === "ru" ? "Верните на стойку выдачи как можно скорее." : "Return to the circulation desk as soon as you can.",
    });
  }
  if (holds.readyForPickup > 0 && holds.nextPickup) {
    const by = formatTashkentDate(holds.nextPickup.pickupBy);
    items.push({
      key: "pickup",
      href: "/reservations",
      icon: BookCheck,
      tone: "success",
      title:
        lang === "uz" ? `${holds.readyForPickup} ta kitob olishga tayyor` : lang === "ru" ? `Готово к выдаче: ${holds.readyForPickup}` : `${holds.readyForPickup} ready for pickup`,
      detail:
        lang === "uz" ? `"${holds.nextPickup.bookTitle}" — ${by} gacha oling.` : lang === "ru" ? `«${holds.nextPickup.bookTitle}» — заберите до ${by}.` : `Collect "${holds.nextPickup.bookTitle}" by ${by}.`,
    });
  }
  if (loans.dueSoon > 0 && loans.nextDue) {
    const due = formatTashkentDate(loans.nextDue.dueDate);
    items.push({
      key: "due-soon",
      href: "/loans",
      icon: Clock,
      tone: "neutral",
      title: lang === "uz" ? `${loans.dueSoon} ta kitob tez orada qaytariladi` : lang === "ru" ? `Скоро вернуть: ${loans.dueSoon}` : `${loans.dueSoon} due soon`,
      detail:
        lang === "uz" ? `"${loans.nextDue.bookTitle}" — ${due}. Uzaytirish mumkin.` : lang === "ru" ? `«${loans.nextDue.bookTitle}» — ${due}. Можно продлить.` : `"${loans.nextDue.bookTitle}" is due ${due}. You can renew it below.`,
    });
  }
  if (holds.waiting > 0) {
    items.push({
      key: "waiting",
      href: "/reservations",
      icon: Users,
      tone: "neutral",
      title: lang === "uz" ? `${holds.waiting} ta navbatdasiz` : lang === "ru" ? `Вы в очереди: ${holds.waiting}` : `On ${holds.waiting} ${holds.waiting === 1 ? "waitlist" : "waitlists"}`,
      detail:
        lang === "uz" ? "Nusxa qaytarilganda sizga ajratiladi." : lang === "ru" ? "Экземпляр отложат для вас, когда его вернут." : "A copy is set aside for you when one is returned.",
    });
  }
  return items;
}

const TONE: Record<AttentionItem["tone"], string> = {
  danger: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  neutral: "bg-brand-blue/10 text-brand-blue dark:text-blue-400",
};

/** "Needs your attention": the few things a reader should act on, most urgent first. */
export function AttentionList({ summary }: { summary: AccountSummary | null }) {
  const { language } = useLanguage();
  const lang = language as Language;
  if (!summary) return null;
  const items = buildItems(summary, lang);
  if (items.length === 0) return null;

  const heading = lang === "uz" ? "E'tiboringiz kerak" : lang === "ru" ? "Требует внимания" : "Needs your attention";

  return (
    <section aria-labelledby="attention-heading" className="space-y-2">
      <h2 id="attention-heading" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
        {heading}
      </h2>
      <ul className="rounded-2xl border border-border bg-card divide-y divide-border overflow-hidden">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.key}>
              <Link href={item.href} className="flex items-center gap-3 p-3.5 sm:p-4 min-h-16 hover:bg-muted/50 transition-colors">
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", TONE[item.tone])}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{item.title}</span>
                  <span className="block text-xs text-muted-foreground truncate">{item.detail}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
