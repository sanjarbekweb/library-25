import { requireStaffRole } from "@/lib/auth/staff-role";

/** People, analytics and review moderation are for administrators only. */
export default async function StaffAdminLayout({ children }: { children: React.ReactNode }) {
  await requireStaffRole(["ADMIN"]);
  return children;
}
