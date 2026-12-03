import type { Metadata } from "next";
import { auth, currentUser } from "@clerk/nextjs/server";
import { fetchTodayOverviewApi } from "@/hooks/api/useReports";
import { TodayOverviewView } from "@/components/modules/reports/today-overview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Today",
  description: "Overdue loans, books due back today and holds to set aside.",
};

export default async function StaffTodayPage() {
  const { getToken } = await auth();
  const [token, user] = await Promise.all([getToken(), currentUser()]);
  const data = await fetchTodayOverviewApi(token).catch(() => null);
  return <TodayOverviewView data={data} firstName={user?.firstName ?? null} />;
}
