"use client";

import { Search, BookmarkPlus, Library, ScanLine, RotateCcw, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";

type Language = "en" | "uz" | "ru";
type Localized = Record<Language, string>;

interface Step {
  icon: LucideIcon;
  title: Localized;
  body: Localized;
}

const STUDENT_STEPS: Step[] = [
  {
    icon: Search,
    title: { en: "Find a book", uz: "Kitobni toping", ru: "Найдите книгу" },
    body: {
      en: "Search by title, author or ISBN. Every title shows how many copies are on the shelf right now.",
      uz: "Nomi, muallifi yoki ISBN bo‘yicha qidiring. Har bir kitobda javondagi nusxalar soni ko‘rinadi.",
      ru: "Ищите по названию, автору или ISBN. У каждой книги видно, сколько экземпляров сейчас на полке.",
    },
  },
  {
    icon: BookmarkPlus,
    title: { en: "Request a hold", uz: "Band qiling", ru: "Забронируйте" },
    body: {
      en: "Reserve an available copy for 1 to 7 days. It is set aside for you until the pickup deadline.",
      uz: "Mavjud nusxani 1 kundan 7 kungacha band qiling. U olib ketish muddatigacha siz uchun saqlanadi.",
      ru: "Забронируйте свободный экземпляр на срок от 1 до 7 дней. Он будет отложен для вас до конца срока.",
    },
  },
  {
    icon: Library,
    title: { en: "Pick it up at the desk", uz: "Kutubxonadan oling", ru: "Заберите на стойке" },
    body: {
      en: "The librarian hands over your copy in seconds. The return date appears under My Library.",
      uz: "Kutubxonachi nusxani bir necha soniyada beradi. Qaytarish sanasi “Mening kutubxonam” bo‘limida ko‘rinadi.",
      ru: "Библиотекарь выдаст книгу за секунды. Дата возврата появится в разделе «Моя библиотека».",
    },
  },
];

const STAFF_POINTS: Step[] = [
  {
    icon: ScanLine,
    title: { en: "Checkout in three clicks", uz: "Uch bosishda berish", ru: "Выдача в три клика" },
    body: {
      en: "Find the student, pick the copy by barcode, confirm. Holds are matched automatically.",
      uz: "O‘quvchini toping, shtrix-kod bo‘yicha nusxani tanlang, tasdiqlang. Bandlar avtomatik bog‘lanadi.",
      ru: "Найдите ученика, выберите экземпляр по штрихкоду, подтвердите. Брони учитываются автоматически.",
    },
  },
  {
    icon: RotateCcw,
    title: { en: "Returns with condition", uz: "Holati bilan qaytarish", ru: "Возврат с состоянием" },
    body: {
      en: "Record the copy's condition on return; damaged copies go to repair instead of back on the shelf.",
      uz: "Qaytarishda nusxa holatini qayd eting; shikastlanganlari javonga emas, ta’mirga yuboriladi.",
      ru: "Отмечайте состояние при возврате; повреждённые экземпляры уходят в ремонт, а не на полку.",
    },
  },
  {
    icon: ShieldCheck,
    title: { en: "A full history per copy", uz: "Har bir nusxa tarixi", ru: "История каждого экземпляра" },
    body: {
      en: "Every hold, loan and return is recorded with who handled it, so nothing goes missing unexplained.",
      uz: "Har bir band qilish, berish va qaytarish kim tomonidan bajarilgani bilan yoziladi.",
      ru: "Каждая бронь, выдача и возврат записываются с указанием сотрудника — ничего не теряется бесследно.",
    },
  },
];

/** Plain explanation of the borrowing flow for students and the desk workflow for librarians. */
export function LandingHowItWorks() {
  const { language } = useLanguage();
  const lang = language as Language;

  const heading = { en: "How borrowing works", uz: "Kitob olish qanday ishlaydi", ru: "Как взять книгу" }[lang];
  const subheading = {
    en: "Three steps from search to the book in your hands.",
    uz: "Qidiruvdan kitob qo‘lingizda bo‘lguncha uch qadam.",
    ru: "Три шага от поиска до книги в руках.",
  }[lang];
  const staffHeading = { en: "For librarians", uz: "Kutubxonachilar uchun", ru: "Для библиотекарей" }[lang];

  return (
    <section id="how-it-works" className="py-16 sm:py-20 border-b border-border/80 scroll-mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10 sm:space-y-12">
        <div className="text-center space-y-3">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight">{heading}</h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">{subheading}</p>
        </div>

        <ol className="grid gap-4 sm:gap-6 md:grid-cols-3">
          {STUDENT_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li key={step.title.en} className="relative rounded-3xl border border-border bg-card p-6 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-blue text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-bold text-muted-foreground tabular-nums">0{index + 1}</span>
                </div>
                <h3 className="mt-4 font-display font-bold text-lg text-foreground">{step.title[lang]}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{step.body[lang]}</p>
              </li>
            );
          })}
        </ol>

        <div className="rounded-3xl border border-border bg-muted/40 p-6 sm:p-8 space-y-6">
          <h3 className="font-display font-bold text-xl text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-brand-yellow" aria-hidden="true" />
            {staffHeading}
          </h3>
          <ul className="grid gap-6 md:grid-cols-3">
            {STAFF_POINTS.map((point) => {
              const Icon = point.icon;
              return (
                <li key={point.title.en} className="flex gap-3">
                  <Icon className="h-5 w-5 shrink-0 text-brand-blue mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-semibold text-sm text-foreground">{point.title[lang]}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{point.body[lang]}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
