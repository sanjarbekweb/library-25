import { clerkClient } from "@clerk/express";
import { UserRole } from "@prisma/client";

/**
 * Mirrors a committed library role/status change into the identity provider so navigation
 * and server layouts (which read Clerk publicMetadata) match the database immediately.
 *
 * Runs after the database transaction commits and never throws: the database stays the
 * authority for authorization, and a failed mirror only delays the UI until the next sync.
 */
export class IdentitySyncService {
  /** Reads the verified profile (primary email and names) straight from the identity provider. */
  async fetchProfile(clerkId: string): Promise<{ email: string; firstName: string; lastName: string } | null> {
    try {
      const user = await clerkClient.users.getUser(clerkId);
      const email =
        user.emailAddresses.find((address) => address.id === user.primaryEmailAddressId)?.emailAddress ??
        user.emailAddresses[0]?.emailAddress;
      if (!email) return null;
      return { email, firstName: user.firstName || "Student", lastName: user.lastName || "" };
    } catch {
      return null;
    }
  }

  async mirrorAccess(clerkId: string, access: { role: UserRole; isActive: boolean }): Promise<boolean> {
    try {
      await clerkClient.users.updateUserMetadata(clerkId, {
        publicMetadata: { role: access.role, isActive: access.isActive },
      });
      return true;
    } catch (error: unknown) {
      console.warn(
        JSON.stringify({
          level: "warn",
          msg: "identity metadata sync failed",
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return false;
    }
  }
}
