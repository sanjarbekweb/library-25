import { UserRepository } from "../repositories/UserRepository";
import { AdminUserQuery, UpdateUserRoleInput, ToggleUserStatusInput, SyncUserInput } from "../schemas/user.schema";
import { ApiError } from "../utils/ApiError";
import { errorMessage } from "../utils/errors";
import { User, UserRole } from "@prisma/client";
import { invalidateUserCache } from "../middlewares/auth";
import { IdentitySyncService } from "./IdentitySyncService";

export class UserService {
  private repository: UserRepository;

  private identitySync = new IdentitySyncService();

  constructor() {
    this.repository = new UserRepository();
  }

  async getUsers(queryParams: AdminUserQuery) {
    return this.repository.findAll(queryParams);
  }

  async getCurrentUser(actor: User) {
    return this.repository.findById(actor.id);
  }

  async updateRole(input: UpdateUserRoleInput, actor: User) {
    if (actor.role !== UserRole.ADMIN) {
      throw new ApiError(403, "Forbidden: Only administrators can modify user roles", "UNAUTHORIZED_ROLE");
    }

    try {
      const updated = await this.repository.updateRole(input.targetUserId, input.role, actor);
      invalidateUserCache();
      await this.identitySync.mirrorAccess(updated.clerkId, { role: updated.role, isActive: updated.isActive });
      return updated;
    } catch (err: unknown) {
      if (errorMessage(err) === "USER_NOT_FOUND") {
        throw new ApiError(404, "Target user record not found", "USER_NOT_FOUND");
      }
      if (errorMessage(err) === "CANNOT_DEMOTE_SELF") {
        throw new ApiError(400, "You cannot demote your own administrator account", "CANNOT_DEMOTE_SELF");
      }
      if (errorMessage(err) === "LAST_ADMIN_PROTECTION") {
        throw new ApiError(400, "Operation rejected: Cannot demote the last remaining active administrator", "LAST_ADMIN_PROTECTION");
      }
      throw err;
    }
  }

  async toggleStatus(input: ToggleUserStatusInput, actor: User) {
    if (actor.role !== UserRole.ADMIN) {
      throw new ApiError(403, "Forbidden: Only administrators can change user activation status", "UNAUTHORIZED_ROLE");
    }

    try {
      const updated = await this.repository.toggleStatus(input.targetUserId, input.isActive, actor);
      invalidateUserCache();
      await this.identitySync.mirrorAccess(updated.clerkId, { role: updated.role, isActive: updated.isActive });
      return updated;
    } catch (err: unknown) {
      if (errorMessage(err) === "USER_NOT_FOUND") {
        throw new ApiError(404, "Target user record not found", "USER_NOT_FOUND");
      }
      if (errorMessage(err) === "CANNOT_DEACTIVATE_SELF") {
        throw new ApiError(400, "You cannot deactivate your own account", "CANNOT_DEACTIVATE_SELF");
      }
      if (errorMessage(err) === "LAST_ADMIN_PROTECTION") {
        throw new ApiError(400, "Operation rejected: Cannot deactivate the last remaining active administrator", "LAST_ADMIN_PROTECTION");
      }
      throw err;
    }
  }

  async syncUser(data: SyncUserInput, actor: User) {
    if (data.clerkId !== actor.clerkId) {
      throw new ApiError(403, "You can only sync your own library profile.", "FORBIDDEN");
    }
    // Profile fields come from the identity provider, never from the request body, so a
    // student cannot claim another person's email or name. Role changes go through the
    // audited admin endpoint only.
    const profile = await this.identitySync.fetchProfile(actor.clerkId);
    if (!profile) {
      throw new ApiError(503, "We couldn't reach the sign-in service to refresh your profile. Try again shortly.", "IDENTITY_UNAVAILABLE");
    }
    const synced = await this.repository.upsertFromClerk({ clerkId: actor.clerkId, ...profile, role: undefined });
    invalidateUserCache();
    return synced;
  }
}
