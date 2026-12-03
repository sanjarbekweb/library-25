"use client";

import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import type { CatalogListBook, PublicLibraryStats } from "@/lib/api-client";
import heroImg from "@/public/hero.png";
import { HeroShelf } from "./hero-shelf";

type Lang = "en" | "uz" | "ru";

const COPY = {
  headline: {
    en: "Find your next book at the school library.",
    uz: "Keyingi kitobingizni maktab kutubxonasidan toping.",
    ru: "Найдите следующую книгу в школьной библиотеке.",
  },
  lead: {
    en: "Search the shelves, see which copies are in, and reserve a book before you walk to the desk.",
    uz: "Javonlarni qidiring, qaysi nusxalar borligini ko‘ring va kitobni oldindan band qiling.",
    ru: "Ищите по полкам, смотрите, какие экземпляры на месте, и бронируйте книгу заранее.",
  },
  searchLabel: { en: "Search the catalog", uz: "Katalogdan qidirish", ru: "Поиск по каталогу" },
  searchPlaceholder: { en: "Title, author or ISBN", uz: "Nomi, muallifi yoki ISBN", ru: "Название, автор или ISBN" },
  searchButton: { en: "Search", uz: "Qidirish", ru: "Найти" },
  browse: { en: "Browse the whole catalog", uz: "Butun katalogni ko‘rish", ru: "Весь каталог" },
  howItWorks: { en: "How borrowing works", uz: "Kitob olish tartibi", ru: "Как взять книгу" },
  shelfTitle: { en: "New on the shelf", uz: "Javonga yangi kelganlar", ru: "Новое на полке" },
  previous: { en: "Previous books", uz: "Oldingi kitoblar", ru: "Предыдущие книги" },
  next: { en: "More books", uz: "Boshqa kitoblar", ru: "Ещё книги" },
  pause: { en: "Pause the shelf", uz: "Javonni to‘xtatish", ru: "Остановить полку" },
  play: { en: "Play the shelf", uz: "Javonni aylantirish", ru: "Запустить полку" },
  waitlist: { en: "All copies are out — join the waitlist.", uz: "Barcha nusxalar band — navbatga yoziling.", ru: "Все экземпляры выданы — встаньте в очередь." },
} satisfies Record<string, Record<Lang, string>>;

function availableLabel(lang: Lang, count: number) {
  if (lang === "uz") return `${count} nusxa javonda.`;
  if (lang === "ru") return `На полке: ${count}.`;
  return `${count} ${count === 1 ? "copy" : "copies"} on the shelf.`;
}

/** One plain sentence built from live counts — omitted when the API is unavailable. */
function statsSentence(lang: Lang, stats: PublicLibraryStats, format: (n: number) => string) {
  if (lang === "uz") {
    return `${format(stats.titles)} ta kitob nomi, ${format(stats.availableCopies)} nusxa hozir javonda. So‘nggi 30 kunda ${format(stats.loansLast30Days)} marta olingan.`;
  }
  if (lang === "ru") {
    return `${format(stats.titles)} названий, ${format(stats.availableCopies)} экземпляров сейчас на полке. За 30 дней книги брали ${format(stats.loansLast30Days)} раз.`;
  }
  const times = stats.loansLast30Days === 1 ? "once" : `${format(stats.loansLast30Days)} times`;
  return `${format(stats.titles)} ${stats.titles === 1 ? "title" : "titles"}, ${format(stats.availableCopies)} ${stats.availableCopies === 1 ? "copy" : "copies"} on the shelf right now, borrowed ${times} in the last 30 days.`;
}

interface LandingHeroProps {
  stats?: PublicLibraryStats | null;
  newBooks?: CatalogListBook[];
}

/**
 * Landing hero: the catalog search comes first, then the library's newest titles
 * standing on a shelf (a real carousel of real books, each cover tilting under the cursor).
 */
export function LandingHero({ stats, newBooks = [] }: LandingHeroProps) {
  const { language } = useLanguage();
  const lang: Lang = language === "uz" || language === "ru" ? language : "en";
  const numberFormat = new Intl.NumberFormat(lang === "ru" ? "ru-RU" : lang === "uz" ? "uz-UZ" : "en-US");

  return (
    <section id="product" className="relative overflow-x-clip border-b border-border bg-background pt-10 sm:pt-16 lg:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-6 motion-safe:animate-[shelf-arrive_600ms_cubic-bezier(0.2,0.8,0.2,1)_both]">
          <h1 className="font-display text-[2.5rem] font-extrabold leading-[1.02] tracking-[-0.035em] text-foreground text-balance sm:text-6xl lg:text-7xl">
            {COPY.headline[lang]}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">{COPY.lead[lang]}</p>

          <form action="/catalog" method="get" role="search" className="flex max-w-xl flex-col gap-2 sm:flex-row" data-tour="hero-search">
            <label htmlFor="hero-search" className="sr-only">
              {COPY.searchLabel[lang]}
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="hero-search"
                name="search"
                type="search"
                data-shortcut="search"
                maxLength={120}
                autoComplete="off"
                placeholder={COPY.searchPlaceholder[lang]}
                className="h-14 w-full rounded-2xl border-2 border-foreground/90 bg-card pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-brand-blue"
              />
            </div>
            <button
              type="submit"
              className="h-14 rounded-2xl bg-foreground px-7 text-base font-semibold text-background transition-colors hover:bg-brand-blue hover:text-white"
            >
              {COPY.searchButton[lang]}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-semibold">
            <Link href="/catalog" className="inline-flex min-h-11 items-center text-brand-blue underline-offset-4 hover:underline">
              {COPY.browse[lang]}
            </Link>
            <a href="#how-it-works" className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {COPY.howItWorks[lang]}
            </a>
          </div>

          {stats && <p className="max-w-xl text-sm text-muted-foreground">{statsSentence(lang, stats, (n) => numberFormat.format(n))}</p>}
        </div>
      </div>

      <div className="mt-10 sm:mt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-sm font-semibold text-foreground">{COPY.shelfTitle[lang]}</h2>
        </div>
        {newBooks.length > 0 ? (
          <div className="mx-auto max-w-7xl">
            <HeroShelf
              books={newBooks}
              labels={{
                region: COPY.shelfTitle[lang],
                previous: COPY.previous[lang],
                next: COPY.next[lang],
                pause: COPY.pause[lang],
                play: COPY.play[lang],
                waitlist: COPY.waitlist[lang],
                available: (n) => availableLabel(lang, n),
              }}
            />
          </div>
        ) : (
          // Catalog unreachable or still empty: keep the shelf, show the library's illustration on it.
          <div className="mx-auto max-w-7xl">
            <div className="flex justify-center px-4 pt-6">
              <Image src={heroImg} alt="" priority className="h-48 w-auto object-contain sm:h-64 -scale-x-100" />
            </div>
            <div aria-hidden="true" className="h-4 bg-brand-yellow shadow-[0_10px_18px_-10px_rgb(0_0_0/0.35)]" />
          </div>
        )}
        <div className="h-10 sm:h-14" />
      </div>
    </section>
  );
}
