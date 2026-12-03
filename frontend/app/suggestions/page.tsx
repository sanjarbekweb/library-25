import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AppShellLayout } from "@/components/shared/app-shell-layout";
import { SuggestionsView } from "@/components/modules/suggestions/suggestions-view";
import { fetchMySuggestionsApi } from "@/hooks/api/useSuggestions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Suggest a Book | libra25",
  description: "Ask the library to add a title it doesn't hold yet, and follow the librarian's decision.",
};

export default async function SuggestionsPage() {
  const { userId, getToken } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/suggestions");

  const token = await getToken();
  const suggestions = await fetchMySuggestionsApi(token).catch(() => []);

  return (
    <AppShellLayout>
      <SuggestionsView suggestions={suggestions} />
    </AppShellLayout>
  );
}
