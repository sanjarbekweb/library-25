import type { Metadata } from "next";
import { requireStaffRole } from "@/lib/auth/staff-role";
import { StaffShell } from "@/components/staff/staff-shell";

export const metadata: Metadata = {
  title: { default: "Staff workspace", template: "%s | libra25 staff" },
  robots: { index: false, follow: false },
};

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const role = await requireStaffRole();
  return <StaffShell isAdmin={role === "ADMIN"}>{children}</StaffShell>;
}
