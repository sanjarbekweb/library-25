import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { SuggestionReviewBoard } from "@/components/modules/suggestions/suggestion-review-board";
import { fetchStaffSuggestionsApi, type SuggestionStatus } from "@/hooks/api/useSuggestions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Purchase Requests | libra25 Staff",
  description: "Review titles readers have asked the library to acquire.",
};

const STATUSES: SuggestionStatus[] = ["PENDING", "ORDERED", "ADDED", "DECLINED"];

interface PageProps {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function PurchaseRequestsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  // Default to the review queue; "ALL" shows every status.
  const status = params.status === "ALL" ? undefined : STATUSES.find((s) => s === params.status) ?? "PENDING";
  const page = Math.max(1, Math.min(1000, Number.parseInt(params.page ?? "1", 10) || 1));

  const { getToken } = await auth();
  const token = await getToken();
  const data = await fetchStaffSuggestionsApi({ status, page }, token).catch(() => null);

  return <SuggestionReviewBoard data={data} status={status} />;
}
