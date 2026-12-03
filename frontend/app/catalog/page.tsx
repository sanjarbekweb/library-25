import { fetchCatalogBooks } from "@/lib/api-client";
import { getCategories } from "@/lib/services/book-service";
import { syncCurrentAuthenticatedUser } from "@/lib/services/user-service";
import { BookbaseCatalogView } from "@/components/modules/catalog/bookbase-catalog-view";

interface PageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: string;
    page?: string;
  }>;
}

export const metadata = {
  title: "Discover Books & Library Catalog",
  description:
    "Explore physical book titles, live copy inventory availability, categories, and verified student reviews in the libra25 catalog.",
};

export default async function CatalogPage({ searchParams }: PageProps) {
  const params = await searchParams;
  // Guard against ?page=abc (NaN) and arbitrary sort values from the URL.
  const parsedPage = Number.parseInt(params.page || "1", 10);
  const page = Number.isFinite(parsedPage) ? Math.min(Math.max(1, parsedPage), 10_000) : 1;
  const category = (params.category || "all").slice(0, 100);
  const search = (params.search || "").slice(0, 120);
  const SORTS = ["title-asc", "title-desc", "newest", "rating"] as const;
  const sort: (typeof SORTS)[number] = SORTS.includes(params.sort as (typeof SORTS)[number])
    ? (params.sort as (typeof SORTS)[number])
    : "newest";

  const [, categories, catalogResponse] = await Promise.all([
    syncCurrentAuthenticatedUser(),
    getCategories(),
    fetchCatalogBooks({ category, search, sort, page, limit: 12 }),
  ]);

  const books = catalogResponse.data;
  const { total, totalPages } = catalogResponse.meta;

  return (
    <BookbaseCatalogView
      categoryBooks={books}
      categories={categories}
      currentCategory={category}
      currentSearch={search}
      currentSort={sort}
      currentPage={page}
      totalPages={totalPages}
      totalCount={total}
    />
  );
}
