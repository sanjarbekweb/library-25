"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import type { CatalogListBook } from "@/lib/api-client";
import { AppShellLayout } from "@/components/shared/app-shell-layout";
import { BookCover } from "@/components/shared/book-cover";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

interface BookbaseCatalogViewProps {
  categoryBooks: CatalogListBook[];
  categories: string[];
  currentCategory: string;
  currentSearch: string;
  currentSort: string;
  currentPage: number;
  totalPages: number;
  totalCount: number;
}

export function BookbaseCatalogView({
  categoryBooks,
  categories,
  currentCategory,
  currentSearch,
  currentSort,
  currentPage,
  totalPages,
  totalCount,
}: BookbaseCatalogViewProps) {
  const { t, language } = useLanguage();

  // Keeps category, search and sort when paging (previously sort was dropped).
  const pageHref = (page: number) => {
    const params = new URLSearchParams({ page: String(page) });
    if (currentCategory && currentCategory !== "all") params.set("category", currentCategory);
    if (currentSearch) params.set("search", currentSearch);
    if (currentSort && currentSort !== "newest") params.set("sort", currentSort);
    return `/catalog?${params.toString()}`;
  };

  const sortHref = (sort: string) => {
    const params = new URLSearchParams();
    if (currentCategory && currentCategory !== "all") params.set("category", currentCategory);
    if (currentSearch) params.set("search", currentSearch);
    if (sort !== "newest") params.set("sort", sort);
    const query = params.toString();
    return query ? `/catalog?${query}` : "/catalog";
  };
  const sortOptions = [
    { value: "newest", label: language === "uz" ? "Yangi" : language === "ru" ? "Новые" : "Newest" },
    { value: "title-asc", label: "A–Z" },
    { value: "title-desc", label: "Z–A" },
  ];
  const sortLabel = language === "uz" ? "Saralash" : language === "ru" ? "Сортировка" : "Sort by";

  const categoriesLabel = language === "uz" ? "Turkumlar" : language === "ru" ? "Категории" : "Categories";
  const searchResultsLabel = language === "uz" ? `"${currentSearch}" bo'yicha natijalar` : language === "ru" ? `Результаты поиска для "${currentSearch}"` : `Search Results for "${currentSearch}"`;
  const clearFilterLabel = language === "uz" ? "Filterni tozalash" : language === "ru" ? "Сбросить поиск" : "Clear Search Filter";
  const allPillLabel = language === "uz" ? "Barchasi" : language === "ru" ? "Все" : "All";
  const prevLabel = language === "uz" ? "Oldingi" : language === "ru" ? "Назад" : "Prev";
  const nextLabel = language === "uz" ? "Keyingi" : language === "ru" ? "Вперед" : "Next";

  return (
    <AppShellLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* CATEGORIES & CATALOG GRID WIDGET */}
        <section className="rounded-3xl border border-border/80 bg-card p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-foreground">
              {currentSearch ? searchResultsLabel : categoriesLabel}
            </h2>

            {currentSearch && (
              <Button asChild variant="outline" size="sm" className="rounded-full text-xs min-h-[40px] px-4 self-start sm:self-auto">
                <Link href="/catalog">{clearFilterLabel}</Link>
              </Button>
            )}
          </div>

          {/* Sort order (URL-driven, so it survives refresh, back/forward and sharing) */}
          <nav aria-label={sortLabel} className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground font-medium shrink-0">{sortLabel}:</span>
            <div className="flex items-center gap-1 rounded-full bg-muted/60 p-1">
              {sortOptions.map((option) => {
                const isActive = (currentSort || "newest") === option.value;
                return (
                  <Link
                    key={option.value}
                    href={sortHref(option.value)}
                    aria-current={isActive ? "true" : undefined}
                    className={cn(
                      "min-h-[36px] min-w-[44px] px-3 rounded-full font-semibold flex items-center justify-center transition-colors",
                      isActive ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>
          </nav>

          {/* Category Filter Pills (Scrollable on mobile, wrapping on desktop) */}
          {!currentSearch && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1.5 sm:pb-0 sm:flex-wrap -mx-1 px-1 sm:mx-0 sm:px-0 scrollbar-none">
              <Link
                href={currentSort && currentSort !== "newest" ? `/catalog?sort=${currentSort}` : "/catalog"}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 min-h-[36px] flex items-center justify-center",
                  currentCategory === "all" || !currentCategory
                    ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/20"
                    : "bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                )}
              >
                {allPillLabel}
              </Link>

              {categories.map((cat) => {
                const isActive = currentCategory.toLowerCase() === cat.toLowerCase();
                return (
                  <Link
                    key={cat}
                    href={`/catalog?category=${encodeURIComponent(cat)}${currentSort && currentSort !== "newest" ? `&sort=${currentSort}` : ""}`}
                    className={cn(
                      "px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-200 min-h-[36px] flex items-center justify-center",
                      isActive
                        ? "bg-brand-blue text-white shadow-sm shadow-brand-blue/20"
                        : "bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {cat}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Stable Books Grid (Cards maintain uniform size across mobile & desktop) */}
          {categoryBooks.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground/60" />
              <h3 className="font-display font-bold text-base text-foreground">{t("noBooksFound")}</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {t("noBooksFoundSubtitle")}
              </p>
              <Button asChild variant="outline" size="sm" className="rounded-full text-xs mt-2 min-h-[40px] px-4">
                <Link href="/catalog">{t("allCategories")}</Link>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 md:gap-5">
              {categoryBooks.map((book, index) => (
                <Link
                  key={book.id}
                  href={`/books/${book.id}`}
                  className="group cursor-pointer rounded-2xl p-1.5 sm:p-2.5 transition-colors duration-200 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue block min-w-0"
                >
                  <BookCover
                    title={book.title}
                    author={book.author}
                    isbn={book.isbn}
                    coverImageUrl={book.coverImageUrl}
                    preload={index < 4}
                    className="shadow-xs transition-transform duration-200 group-hover:-translate-y-1 group-hover:shadow-md motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                  />
                  <div className="pt-2 sm:pt-2.5 space-y-1">
                    <h3 className="font-display font-bold text-[13px] sm:text-sm leading-snug text-foreground line-clamp-2 group-hover:text-brand-blue transition-colors">
                      {book.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{book.author}</p>
                    <AvailabilityLabel available={book.availableCopies} total={book.totalCopies} language={language} />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="text-center sm:text-left">
                <span className="font-semibold text-foreground">{currentPage}</span> /{" "}
                <span className="font-semibold text-foreground">{totalPages}</span> ({totalCount} {language === "uz" ? "ta kitob" : language === "ru" ? "книг" : "books"})
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-center">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  asChild={currentPage > 1}
                  className="rounded-full text-xs h-9 px-4 gap-1 min-h-[36px]"
                >
                  {currentPage > 1 ? (
                    <Link
                      href={pageHref(currentPage - 1)}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>{prevLabel}</span>
                    </Link>
                  ) : (
                    <span>
                      <ChevronLeft className="h-3.5 w-3.5 mr-1 inline" />
                      {prevLabel}
                    </span>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  asChild={currentPage < totalPages}
                  className="rounded-full text-xs h-9 px-4 gap-1 min-h-[36px]"
                >
                  {currentPage < totalPages ? (
                    <Link
                      href={pageHref(currentPage + 1)}
                    >
                      <span>{nextLabel}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <span>
                      {nextLabel}
                      <ChevronRight className="h-3.5 w-3.5 ml-1 inline" />
                    </span>
                  )}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppShellLayout>
  );
}

function AvailabilityLabel({ available, total, language }: { available: number; total: number; language: string }) {
  // Counts can be missing on a response cached before availability was added: show nothing
  // rather than a wrong "all copies out".
  if (typeof available !== "number" || typeof total !== "number" || total === 0) return null;
  const onShelf = available > 0;
  const text = onShelf
    ? language === "uz"
      ? `Javonda: ${available}`
      : language === "ru"
        ? `На полке: ${available}`
        : `${available} on shelf`
    : language === "uz"
      ? "Hammasi band"
      : language === "ru"
        ? "Все выданы"
        : "All copies out";
  const Icon = onShelf ? CheckCircle2 : Clock;
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold",
        onShelf ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      {text}
    </p>
  );
}
