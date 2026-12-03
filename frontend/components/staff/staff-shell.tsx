"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton, UserButton, useUser } from "@clerk/nextjs";
import { HelpCircle, Keyboard, LogOut, Menu, X } from "lucide-react";
import { AppLogo } from "@/components/shared/app-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { KeyboardShortcuts, OPEN_SHORTCUTS_EVENT, START_TOUR_EVENT } from "@/components/shared/shortcuts/keyboard-shortcuts";
import { GuidedTour, type TourStep } from "@/components/shared/guided-tour/guided-tour";
import { useLanguage } from "@/components/providers/language-provider";
import { activeStaffItem, visibleStaffNav, type StaffLanguage } from "@/components/staff/staff-nav";
import { cn } from "@/lib/utils";

const COPY = {
  workspace: { en: "Staff workspace", uz: "Xodimlar paneli", ru: "Рабочее место" },
  shortcuts: { en: "Shortcuts", uz: "Tezkor tugmalar", ru: "Горячие клавиши" },
  tour: { en: "Guided tour", uz: "Qo'llanma", ru: "Обучение" },
  exit: { en: "Sign out", uz: "Chiqish", ru: "Выйти" },
  menu: { en: "Menu", uz: "Menyu", ru: "Меню" },
  preferences: { en: "Preferences", uz: "Sozlamalar", ru: "Настройки" },
  librarian: { en: "Librarian", uz: "Kutubxonachi", ru: "Библиотекарь" },
  administrator: { en: "Administrator", uz: "Administrator", ru: "Администратор" },
} as const;

function tourSteps(lang: StaffLanguage): TourStep[] {
  const steps: Record<StaffLanguage, TourStep[]> = {
    en: [
      { target: '[data-tour="nav-today"]', title: "Start every shift here", body: "Today shows returns due, overdue books and holds waiting to be pulled from the shelf." },
      { target: '[data-tour="nav-desk"]', title: "Lend and return books", body: "Scan the reader's card, then the book's barcode. Returns need only the barcode." },
      { target: '[data-tour="nav-books"]', title: "Your catalogue", body: "Add a title, edit its details and manage each physical copy and its barcode." },
      { target: '[data-tour="nav-import"]', title: "Add many books at once", body: "Copy rows from Excel or Google Sheets and paste them. You see a preview before anything is saved." },
      { target: '[data-tour="nav-reports"]', title: "Reports for the principal", body: "Pick a day, week, month or year and download who borrowed what as Excel, Word or CSV." },
      { target: '[data-tour="shortcuts"]', title: "Work faster with the keyboard", body: "Press G then D for the desk, G then B for books. Press ? any time to see every shortcut." },
      { target: '[data-tour="exit"]', title: "Sign out when you leave the desk", body: "Always sign out on a shared library computer so the next person can't act as you." },
    ],
    uz: [
      { target: '[data-tour="nav-today"]', title: "Har bir smenani shu yerdan boshlang", body: "Bugun bo'limida qaytarilishi kerak, muddati o'tgan kitoblar va tayyorlanadigan bandlar ko'rinadi." },
      { target: '[data-tour="nav-desk"]', title: "Kitob berish va qabul qilish", body: "O'quvchi kartasini, so'ng kitob shtrix-kodini skanerlang. Qaytarishda faqat shtrix-kod kerak." },
      { target: '[data-tour="nav-books"]', title: "Katalogingiz", body: "Kitob qo'shing, ma'lumotlarini tahrirlang va har bir nusxani boshqaring." },
      { target: '[data-tour="nav-import"]', title: "Ko'p kitobni bir vaqtda qo'shing", body: "Excel yoki Google Sheets qatorlarini nusxalab joylang. Saqlashdan oldin ko'rib chiqasiz." },
      { target: '[data-tour="nav-reports"]', title: "Direktor uchun hisobotlar", body: "Kun, hafta, oy yoki yilni tanlang va Excel, Word yoki CSV shaklida yuklab oling." },
      { target: '[data-tour="shortcuts"]', title: "Klaviatura bilan tezroq ishlang", body: "Stol uchun G va D, kitoblar uchun G va B. Barcha tugmalar uchun ? ni bosing." },
      { target: '[data-tour="exit"]', title: "Ketayotganda chiqing", body: "Umumiy kompyuterda har doim hisobdan chiqing." },
    ],
    ru: [
      { target: '[data-tour="nav-today"]', title: "Начинайте смену здесь", body: "«Сегодня» показывает возвраты, просрочки и брони, которые нужно снять с полки." },
      { target: '[data-tour="nav-desk"]', title: "Выдача и возврат", body: "Отсканируйте билет читателя, затем штрихкод книги. Для возврата нужен только штрихкод." },
      { target: '[data-tour="nav-books"]', title: "Ваш каталог", body: "Добавляйте книги, правьте данные и управляйте каждым экземпляром." },
      { target: '[data-tour="nav-import"]', title: "Много книг сразу", body: "Скопируйте строки из Excel или Google Таблиц и вставьте. Перед сохранением будет предпросмотр." },
      { target: '[data-tour="nav-reports"]', title: "Отчёты для директора", body: "Выберите день, неделю, месяц или год и скачайте Excel, Word или CSV." },
      { target: '[data-tour="shortcuts"]', title: "Быстрее с клавиатурой", body: "G и D — стойка выдачи, G и B — книги. Нажмите ?, чтобы увидеть все клавиши." },
      { target: '[data-tour="exit"]', title: "Выходите, уходя со стойки", body: "Всегда выходите из учётной записи на общем компьютере." },
    ],
  };
  return steps[lang];
}

function StaffNavLinks({ isAdmin, onNavigate }: { isAdmin: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const lang = language as StaffLanguage;
  const active = activeStaffItem(pathname);

  return (
    <nav aria-label={COPY.workspace[lang]} className="space-y-5">
      {visibleStaffNav(isAdmin).map((section) => (
        <div key={section.id} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">{section.label[lang]}</p>
          {section.items.map((item) => {
            const Icon = item.icon;
            const isActive = active?.id === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={onNavigate}
                data-tour={`nav-${item.id}`}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/25"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="flex-1 truncate">{item.label[lang]}</span>
                <kbd
                  aria-hidden="true"
                  className={cn(
                    "hidden lg:inline-flex h-5 items-center rounded border px-1 font-mono text-[10px] uppercase opacity-0 transition-opacity group-hover:opacity-100",
                    isActive ? "border-white/40 text-white/80" : "border-border text-muted-foreground",
                  )}
                >
                  g {item.shortcut}
                </kbd>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function StaffPreferences() {
  const { language } = useLanguage();
  return (
    <div className="space-y-1">
      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">{COPY.preferences[language as StaffLanguage]}</p>
      <ThemeToggle />
      <LanguageToggle />
      <SoundToggle />
    </div>
  );
}

/**
 * Layout for /staff/*: a work tool for librarians, separate from the reader website.
 * No catalogue browsing, holds or "My Library" here — only desk, collection, reports and admin.
 */
export function StaffShell({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const lang = language as StaffLanguage;
  const { user } = useUser();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const active = activeStaffItem(pathname);
  const nav = useMemo(() => visibleStaffNav(isAdmin), [isAdmin]);
  const phoneTabs = nav.flatMap((section) => section.items).filter((item) => item.primaryOnPhone);
  const goTo = useMemo(
    () => nav.flatMap((section) => section.items).map((item) => ({ key: item.shortcut, href: item.href, label: item.label[lang] })),
    [nav, lang],
  );
  const steps = useMemo(() => tourSteps(lang), [lang]);

  // Close the phone drawer after navigating; Esc closes it too.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const roleLabel = isAdmin ? COPY.administrator[lang] : COPY.librarian[lang];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-border px-4">
          <Link href="/staff" className="flex min-w-0 items-center" aria-label="libra25 staff workspace">
            <AppLogo size="default" showLabel />
          </Link>
          <span className="ml-auto rounded-full border border-brand-yellow/50 bg-brand-yellow/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground">
            Staff
          </span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-5">
          <StaffNavLinks isAdmin={isAdmin} />
          <div className="mt-6 border-t border-border pt-5">
            <StaffPreferences />
          </div>
        </div>
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-accent/50 p-2.5">
            <UserButton />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold">{user?.fullName ?? user?.firstName ?? roleLabel}</p>
              <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Header: page title, help, shortcuts and an always-visible exit */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
            aria-label={COPY.menu[lang]}
            aria-expanded={drawerOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="hidden text-[11px] font-semibold uppercase tracking-wider text-brand-blue sm:block">{COPY.workspace[lang]}</p>
            <h1 className="truncate font-display text-base font-bold sm:text-lg">{active?.label[lang] ?? COPY.workspace[lang]}</h1>
          </div>
          <button
            type="button"
            data-tour="shortcuts"
            onClick={() => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))}
            className="hidden h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground sm:flex"
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">{COPY.shortcuts[lang]}</span>
            <kbd className="rounded border border-border px-1 font-mono text-[10px]">?</kbd>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label={COPY.tour[lang]}
            title={COPY.tour[lang]}
          >
            <HelpCircle className="h-5 w-5" />
          </button>
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              data-tour="exit"
              className="flex h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-foreground hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{COPY.exit[lang]}</span>
            </button>
          </SignOutButton>
        </header>

        {active && (
          <p className="border-b border-border bg-muted/40 px-4 py-2 text-xs text-muted-foreground sm:px-6">{active.description[lang]}</p>
        )}

        <main className="flex-1 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:pb-10 lg:px-8">{children}</main>
      </div>

      {/* Phone bottom bar: the four jobs done most at the desk, plus everything else */}
      <nav
        aria-label={COPY.workspace[lang]}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="flex">
          {phoneTabs.map((item) => {
            const Icon = item.icon;
            const isActive = active?.id === item.id;
            return (
              <li key={item.id} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                    isActive ? "text-brand-blue" : "text-muted-foreground",
                  )}
                >
                  <span className={cn("flex h-7 w-12 items-center justify-center rounded-full", isActive && "bg-brand-blue/10")}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="max-w-full truncate px-1">{item.label[lang].split(" ")[0]}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground"
            >
              <span className="flex h-7 w-12 items-center justify-center"><Menu className="h-5 w-5" aria-hidden="true" /></span>
              {COPY.menu[lang]}
            </button>
          </li>
        </ul>
      </nav>

      {/* Phone drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={COPY.menu[lang]}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col bg-card shadow-2xl motion-safe:animate-[tour-pop_200ms_ease-out]">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <AppLogo size="default" showLabel />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-5">
              <StaffNavLinks isAdmin={isAdmin} onNavigate={() => setDrawerOpen(false)} />
              <div className="mt-6 border-t border-border pt-5">
                <StaffPreferences />
              </div>
            </div>
          </div>
        </div>
      )}

      <KeyboardShortcuts goTo={goTo} />
      <GuidedTour tourId="staff-v1" steps={steps} />
    </div>
  );
}
