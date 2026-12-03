"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Bookmark, BookMarked, ClipboardList, Compass, LogIn, Menu } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { useSidebar } from "@/components/providers/sidebar-provider";
import { cn } from "@/lib/utils";

interface TabItem {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

/**
 * Thumb-reach navigation for phones (hidden from md up, where the sidebar is visible).
 * Students get Discover / My Library / Holds; staff also get the circulation desk.
 * "More" opens the full drawer (theme, language, admin, profile).
 */
export function MobileTabBar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { user, isSignedIn } = useUser();
  const sidebar = useSidebar();

  const role = user?.publicMetadata?.role as string | undefined;
  const isStaff = role === "ASSISTANT" || role === "ADMIN";

  const tabs: TabItem[] = [
    { href: "/catalog", label: t("discover"), icon: Compass, active: pathname === "/catalog" || pathname.startsWith("/books") },
    ...(isSignedIn
      ? [
          { href: "/loans", label: t("myLibrary"), icon: BookMarked, active: pathname.startsWith("/loans") },
          { href: "/reservations", label: t("holds"), icon: Bookmark, active: pathname.startsWith("/reservations") },
        ]
      : [{ href: "/sign-in", label: t("signIn"), icon: LogIn, active: pathname.startsWith("/sign-in") }]),
    ...(isStaff
      ? [{ href: "/assistant/desk", label: t("circulation"), icon: ClipboardList, active: pathname.startsWith("/assistant") }]
      : []),
  ];

  return (
    <nav
      aria-label={t("mainNavigation", "Main navigation")}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex items-stretch justify-around px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <li key={tab.href} className="flex-1 min-w-0">
              <Link
                href={tab.href}
                aria-current={tab.active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors",
                  tab.active ? "text-brand-blue" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    tab.active && "bg-brand-blue/10",
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate px-1">{tab.label}</span>
              </Link>
            </li>
          );
        })}
        <li className="flex-1 min-w-0">
          <button
            type="button"
            onClick={sidebar.toggleMobile}
            aria-expanded={sidebar.mobileOpen}
            className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <span className="flex h-7 w-12 items-center justify-center rounded-full">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>{t("more", "More")}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
