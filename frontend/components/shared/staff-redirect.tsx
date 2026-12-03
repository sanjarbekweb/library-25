"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";

/**
 * Backstop for the proxy redirect: if a librarian or admin lands on a reader page
 * (for example when their session token predates a role change), send them to /staff.
 */
export function StaffRedirect() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const role = user?.publicMetadata?.role;

  useEffect(() => {
    if (isLoaded && (role === "ASSISTANT" || role === "ADMIN")) router.replace("/staff");
  }, [isLoaded, role, router]);

  return null;
}
