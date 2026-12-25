"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton, UserButton, useUser } from "@clerk/nextjs";
import { Bookmark, BookMarked, Compass, Lightbulb, LogIn, LogOut, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { BottomSheet } from "@/components/shared/bottom-sheet";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { InstallAppButton } from "@/components/shared/install-app-button";
import { TourButton } from "@/components/shared/tour-button";
import { cn } from "@/lib/utils";

interface TabItem {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

export const TAB_CLASS = "flex h-[4.25rem] w-full flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors";

export function TabIcon({ icon: Icon, active }: { icon: LucideIcon; active: boolean }) {
  return (
    <span className={cn("flex h-8 w-14 items-center justify-center rounded-full transition-colors", active && "bg-brand-blue/12")}>
      <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} aria-hidden="true" />
    </span>
  );
}

/**
 * The only navigation on phones (the sidebar is desktop-only).
 * Every reader section is one tap away; "Profile" holds account and preferences.
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { isSignedIn, user } = useUser();
  const sidebar = useSidebar();

  const tabs: TabItem[] = [
    { href: "/catalog", label: t("tabDiscover"), icon: Compass, active: pathname === "/catalog" || pathname.startsWith("/books") },
    ...(isSignedIn
      ? [
          { href: "/loans", label: t("tabLoans"), icon: BookMarked, active: pathname.startsWith("/loans") },
          { href: "/reservations", label: t("tabHolds"), icon: Bookmark, active: pathname.startsWith("/reservations") },
          { href: "/suggestions", label: t("tabSuggest"), icon: Lightbulb, active: pathname.startsWith("/suggestions") },
        ]
      : [{ href: "/sign-in", label: t("signIn"), icon: LogIn, active: pathname.startsWith("/sign-in") }]),
  ];

  const role = String(user?.publicMetadata?.role ?? "STUDENT").toLowerCase();
  const roleLabel = role === "admin" ? t("admin") : role === "assistant" ? t("assistant") : t("student");

  return (
    <>
      <nav
        aria-label={t("mainNavigation", "Main navigation")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="flex items-stretch">
          {tabs.map((tab) => (
            <li key={tab.href} className="min-w-0 flex-1">
              <Link
                href={tab.href}
                data-tour={`tab-${tab.href.slice(1)}`}
                aria-current={tab.active ? "page" : undefined}
                className={cn(TAB_CLASS, tab.active ? "text-brand-blue" : "text-muted-foreground")}
              >
                <TabIcon icon={tab.icon} active={tab.active} />
                <span className="max-w-full truncate px-1">{tab.label}</span>
              </Link>
            </li>
          ))}
          <li className="min-w-0 flex-1">
            <button
              type="button"
              onClick={sidebar.toggleMobile}
              data-tour="tab-more"
              aria-expanded={sidebar.mobileOpen}
              className={cn(TAB_CLASS, sidebar.mobileOpen ? "text-brand-blue" : "text-muted-foreground")}
            >
              <TabIcon icon={UserRound} active={sidebar.mobileOpen} />
              <span className="max-w-full truncate px-1">{t("tabProfile")}</span>
            </button>
          </li>
        </ul>
      </nav>

      <BottomSheet open={sidebar.mobileOpen} onClose={sidebar.closeMobile} label={t("tabProfile")}>
        {isSignedIn ? (
          <div className="mb-3 flex items-center gap-3 rounded-2xl border border-border bg-accent/40 p-3">
            <UserButton />
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-bold">{user?.fullName || user?.firstName || t("patron")}</p>
              <p className="text-sm text-muted-foreground">{roleLabel}</p>
            </div>
          </div>
        ) : (
          <Link
            href="/sign-in"
            onClick={sidebar.closeMobile}
            className="mb-3 flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand-blue text-base font-bold text-white"
          >
            <LogIn className="h-5 w-5" aria-hidden="true" />
            {t("signIn")}
          </Link>
        )}
        <ThemeToggle />
        <LanguageToggle />
        <SoundToggle />
        <InstallAppButton />
        {isSignedIn && <TourButton />}
        {isSignedIn && (
          <SignOutButton redirectUrl="/">
            <button
              type="button"
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-border font-semibold text-rose-600 dark:text-rose-400"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              {t("signOut")}
            </button>
          </SignOutButton>
        )}
      </BottomSheet>
    </>
  );
}
