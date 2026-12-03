import "server-only";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getUserByClerkId } from "@/lib/services/user-service";

export type StaffRole = "ASSISTANT" | "ADMIN";

/**
 * Server-side gate for the staff workspace. Reads the role from the session token and
 * falls back to the database when the token predates a role change.
 * Signed-out visitors go to sign-in; readers go back to the reader website.
 */
export async function requireStaffRole(allowed: readonly StaffRole[] = ["ASSISTANT", "ADMIN"]): Promise<StaffRole> {
  const { userId, sessionClaims } = await auth();
  if (!userId) redirect("/sign-in?redirect_url=/staff");

  let role: string | undefined = sessionClaims?.metadata?.role;
  if (!role) role = (await getUserByClerkId(userId))?.role;

  if (role !== "ASSISTANT" && role !== "ADMIN") redirect("/catalog");
  if (!allowed.includes(role)) redirect("/staff");
  return role;
}
