"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton, UserButton, useUser } from "@clerk/nextjs";
import { ArrowLeft, HelpCircle, Keyboard, LogOut, UserRound } from "lucide-react";
import { AppLogo } from "@/components/shared/app-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { KeyboardShortcuts, OPEN_SHORTCUTS_EVENT, START_TOUR_EVENT } from "@/components/shared/shortcuts/keyboard-shortcuts";
import { GuidedTour, type TourStep } from "@/components/shared/guided-tour/guided-tour";
import { useLanguage } from "@/components/providers/language-provider";
import { activeStaffItem, activeStaffSection, visibleStaffNav, type StaffLanguage } from "@/components/staff/staff-nav";
import { StaffSectionTabs } from "@/components/staff/staff-section-tabs";
import { BottomSheet } from "@/components/shared/bottom-sheet";
import { TAB_CLASS, TabIcon } from "@/components/shared/mobile-tab-bar";
import { cn } from "@/lib/utils";

const COPY = {
  workspace: { en: "Staff workspace", uz: "Xodimlar paneli", ru: "Рабочее место" },
  shortcuts: { en: "Shortcuts", uz: "Tezkor tugmalar", ru: "Горячие клавиши" },
  tour: { en: "Guided tour", uz: "Qo'llanma", ru: "Обучение" },
  exit: { en: "Sign out", uz: "Chiqish", ru: "Выйти" },
  profile: { en: "Profile", uz: "Profil", ru: "Профиль" },
  back: { en: "Back", uz: "Orqaga", ru: "Назад" },
  preferences: { en: "Preferences", uz: "Sozlamalar", ru: "Настройки" },
  librarian: { en: "Librarian", uz: "Kutubxonachi", ru: "Библиотекарь" },
  administrator: { en: "Administrator", uz: "Administrator", ru: "Администратор" },
} as const;

function tourSteps(lang: StaffLanguage): TourStep[] {
  const steps: Record<StaffLanguage, TourStep[]> = {
    en: [
      { target: '[data-tour="nav-today"]', title: "Start every shift here", body: "Today shows returns due, overdue books and holds waiting to be pulled from the shelf." },
      { target: '[data-tour="nav-desk"]', title: "Lend and return books", body: "Scan the reader's card, then the book's barcode. Returns need only the barcode." },
      { target: '[data-tour="nav-books"]', title: "Your catalogue", body: "Add a title, manage each copy and its barcode. Add many books opens from the tabs at the top." },
      { target: '[data-tour="nav-reports"]', title: "Reports for the principal", body: "Pick a day, week, month or year and download who borrowed what as Excel, Word or CSV." },
      { target: '[data-tour="shortcuts"]', title: "Work faster with the keyboard", body: "Press G then D for the desk, G then B for books. Press ? any time to see every shortcut." },
      { target: '[data-tour="exit"], [data-tour="account"]', title: "Sign out when you leave the desk", body: "Always sign out on a shared library computer so the next person can't act as you." },
    ],
    uz: [
      { target: '[data-tour="nav-today"]', title: "Har bir smenani shu yerdan boshlang", body: "Bugun bo'limida qaytarilishi kerak, muddati o'tgan kitoblar va tayyorlanadigan bandlar ko'rinadi." },
      { target: '[data-tour="nav-desk"]', title: "Kitob berish va qabul qilish", body: "O'quvchi kartasini, so'ng kitob shtrix-kodini skanerlang. Qaytarishda faqat shtrix-kod kerak." },
      { target: '[data-tour="nav-books"]', title: "Katalogingiz", body: "Kitob qo'shing va nusxalarni boshqaring. Ko'p kitob qo'shish yuqoridagi tablarda." },
      { target: '[data-tour="nav-reports"]', title: "Direktor uchun hisobotlar", body: "Kun, hafta, oy yoki yilni tanlang va Excel, Word yoki CSV shaklida yuklab oling." },
      { target: '[data-tour="shortcuts"]', title: "Klaviatura bilan tezroq ishlang", body: "Stol uchun G va D, kitoblar uchun G va B. Barcha tugmalar uchun ? ni bosing." },
      { target: '[data-tour="exit"], [data-tour="account"]', title: "Ketayotganda chiqing", body: "Umumiy kompyuterda har doim hisobdan chiqing." },
    ],
    ru: [
      { target: '[data-tour="nav-today"]', title: "Начинайте смену здесь", body: "«Сегодня» показывает возвраты, просрочки и брони, которые нужно снять с полки." },
      { target: '[data-tour="nav-desk"]', title: "Выдача и возврат", body: "Отсканируйте билет читателя, затем штрихкод книги. Для возврата нужен только штрихкод." },
      { target: '[data-tour="nav-books"]', title: "Ваш каталог", body: "Добавляйте книги и управляйте экземплярами. «Добавить много книг» — во вкладках сверху." },
      { target: '[data-tour="nav-reports"]', title: "Отчёты для директора", body: "Выберите день, неделю, месяц или год и скачайте Excel, Word или CSV." },
      { target: '[data-tour="shortcuts"]', title: "Быстрее с клавиатурой", body: "G и D — стойка выдачи, G и B — книги. Нажмите ?, чтобы увидеть все клавиши." },
      { target: '[data-tour="exit"], [data-tour="account"]', title: "Выходите, уходя со стойки", body: "Всегда выходите из учётной записи на общем компьютере." },
    ],
  };
  return steps[lang];
}

function StaffNavLinks({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const lang = language as StaffLanguage;
  const activeId = activeStaffSection(pathname)?.id;

  return (
    <nav aria-label={COPY.workspace[lang]} className="space-y-1">
      {visibleStaffNav(isAdmin).map((section) => {
        const Icon = section.icon;
        const isActive = activeId === section.id;
        return (
          <Link
            key={section.id}
            href={section.href}
            data-tour={`nav-${section.id}`}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              isActive
                ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/25"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 truncate">{section.label[lang]}</span>
            <kbd
              aria-hidden="true"
              className={cn(
                "hidden lg:inline-flex h-5 items-center rounded border px-1 font-mono text-[10px] uppercase opacity-0 transition-opacity group-hover:opacity-100",
                isActive ? "border-white/40 text-white/80" : "border-border text-muted-foreground",
              )}
            >
              g {section.items[0].shortcut}
            </kbd>
          </Link>
        );
      })}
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
 * Desktop: sidebar of sections. Phone: one bottom bar of the same sections plus Profile.
 * Pages inside a section (e.g. Books → Add many books) are tabs at the top of the page.
 */
export function StaffShell({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const lang = language as StaffLanguage;
  const { user } = useUser();
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = () => setSheetOpen(false);
  const active = activeStaffItem(pathname);
  const section = activeStaffSection(pathname);
  const nav = useMemo(() => visibleStaffNav(isAdmin), [isAdmin]);
  // Admin pages are reached from Profile on phones, keeping the bar at five tabs.
  const phoneTabs = nav.filter((item) => item.id !== "admin");
  const adminPages = nav.find((item) => item.id === "admin")?.items ?? [];
  const goTo = useMemo(
    () => nav.flatMap((group) => group.items).map((item) => ({ key: item.shortcut, href: item.href, label: item.label[lang] })),
    [nav, lang],
  );
  const steps = useMemo(() => tourSteps(lang), [lang]);
  // A page below its section root gets a back arrow to that root ("exit" one level).
  const backHref = section && active && active.href !== section.href ? section.href : null;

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
        {/* Header: where you are (section › page), a way back, help and an always-visible exit on desktop */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/95 px-2 backdrop-blur-md sm:h-16 sm:gap-3 sm:px-6">
          {backHref ? (
            <Link
              href={backHref}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-accent"
              aria-label={`${COPY.back[lang]}: ${section?.label[lang]}`}
            >
              <ArrowLeft className="h-6 w-6" />
            </Link>
          ) : (
            <span className="w-2 shrink-0 sm:hidden" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <p className="hidden text-[11px] font-semibold uppercase tracking-wider text-brand-blue sm:block">
              {section && section.items.length > 1 ? section.label[lang] : COPY.workspace[lang]}
            </p>
            <h1 className="truncate font-display text-lg font-bold">{active?.label[lang] ?? COPY.workspace[lang]}</h1>
          </div>
          <button
            type="button"
            data-tour="shortcuts"
            onClick={() => window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT))}
            className="hidden h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground md:flex"
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">{COPY.shortcuts[lang]}</span>
            <kbd className="rounded border border-border px-1 font-mono text-[10px]">?</kbd>
          </button>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
            className="hidden h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground md:flex"
            aria-label={COPY.tour[lang]}
            title={COPY.tour[lang]}
          >
            <HelpCircle className="h-5 w-5" />
          </button>
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              data-tour="exit"
              className="hidden h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-semibold text-foreground hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 md:flex"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {COPY.exit[lang]}
            </button>
          </SignOutButton>
        </header>

        {active && (
          <p className="hidden border-b border-border bg-muted/40 px-6 py-2 text-xs text-muted-foreground md:block">{active.description[lang]}</p>
        )}

        <main className="flex-1 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-5 md:pb-10 lg:px-8">
          <StaffSectionTabs isAdmin={isAdmin} />
          {children}
        </main>
      </div>

      {/* Phone bottom bar: the only phone navigation */}
      <nav
        aria-label={COPY.workspace[lang]}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <ul className="flex">
          {phoneTabs.map((item) => {
            const isActive = !sheetOpen && section?.id === item.id;
            return (
              <li key={item.id} className="min-w-0 flex-1">
                <Link
                  href={item.href}
                  data-tour={`nav-${item.id}`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(TAB_CLASS, isActive ? "text-brand-blue" : "text-muted-foreground")}
                >
                  <TabIcon icon={item.icon} active={isActive} />
                  <span className="max-w-full truncate px-1">{item.label[lang]}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSheetOpen((open) => !open)}
              data-tour="account"
              aria-expanded={sheetOpen}
              className={cn(TAB_CLASS, sheetOpen || section?.id === "admin" ? "text-brand-blue" : "text-muted-foreground")}
            >
              <TabIcon icon={UserRound} active={sheetOpen || section?.id === "admin"} />
              <span className="max-w-full truncate px-1">{COPY.profile[lang]}</span>
            </button>
          </li>
        </ul>
      </nav>

      <BottomSheet open={sheetOpen} onClose={closeSheet} label={COPY.profile[lang]}>
        <div className="mb-3 flex items-center gap-3 rounded-2xl border border-border bg-accent/40 p-3">
          <UserButton />
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold">{user?.fullName ?? user?.firstName ?? roleLabel}</p>
            <p className="text-sm text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
        {adminPages.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={closeSheet}
              className="flex min-h-12 items-center gap-3 rounded-2xl px-2.5 text-[15px] font-semibold hover:bg-accent"
            >
              <Icon className="h-5 w-5 text-brand-blue" aria-hidden="true" />
              {item.label[lang]}
            </Link>
          );
        })}
        <ThemeToggle />
        <LanguageToggle />
        <SoundToggle />
        <button
          type="button"
          onClick={() => {
            closeSheet();
            window.setTimeout(() => window.dispatchEvent(new Event(START_TOUR_EVENT)), 250);
          }}
          className="flex w-full items-center gap-3 rounded-2xl px-2.5 font-semibold hover:bg-accent"
        >
          <HelpCircle className="h-5 w-5 text-brand-blue" aria-hidden="true" />
          {COPY.tour[lang]}
        </button>
        <SignOutButton redirectUrl="/">
          <button
            type="button"
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-border font-semibold text-rose-600 dark:text-rose-400"
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {COPY.exit[lang]}
          </button>
        </SignOutButton>
      </BottomSheet>

      <KeyboardShortcuts goTo={goTo} />
      <GuidedTour tourId="staff-v1" steps={steps} />
    </div>
  );
}
