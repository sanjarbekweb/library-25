"use client";

import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { SearchHeader } from "@/components/modules/search/search-header";
import { useLanguage } from "@/components/providers/language-provider";
import { AppLogo } from "@/components/shared/app-logo";

/** Phone header title per section; deeper pages also get a back arrow. */
const TITLES: { prefix: string; key: string; back?: string }[] = [
  { prefix: "/books/", key: "bookDetails", back: "/catalog" },
  { prefix: "/loans", key: "myLibrary" },
  { prefix: "/reservations", key: "holds" },
  { prefix: "/suggestions", key: "suggestBook" },
];

export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const isCatalogPage = pathname === "/catalog" || pathname === "/";

  const handleSearchSubmit = (query: string) => {
    router.push(query.trim() ? `/catalog?search=${encodeURIComponent(query.trim())}` : "/catalog");
  };

  if (!isCatalogPage) {
    // Desktop has the sidebar; phones get "where am I" + a way back.
    const page = TITLES.find((item) => pathname.startsWith(item.prefix));
    const goBack = () => (window.history.length > 1 ? router.back() : router.push(page?.back ?? "/catalog"));
    return (
      <header className="sticky top-0 z-30 flex h-14 w-full items-center gap-2 border-b border-border/80 bg-background/95 px-2 backdrop-blur-md md:hidden">
        {page?.back ? (
          <button
            type="button"
            onClick={goBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-accent"
            aria-label={t("backToCatalog")}
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
        ) : (
          <span className="pl-2">
            <AppLogo size="sm" showLabel={false} />
          </span>
        )}
        <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{page ? t(page.key) : "libra25"}</h1>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center border-b border-border/80 bg-background/95 backdrop-blur-md px-4 sm:px-6">
      <SearchHeader placeholder={t("searchPlaceholder")} onSearchSubmit={handleSearchSubmit} className="w-full max-w-xl" />
    </header>
  );
}
