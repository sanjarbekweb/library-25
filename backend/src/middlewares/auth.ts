import { Request, Response, NextFunction } from 'express';
import { getAuth } from '@clerk/express';
import { prisma } from '../utils/prisma';
import { ApiError } from '../utils/ApiError';
import { User, UserRole } from '@prisma/client';

/**
 * Short-lived in-process cache of verified users keyed by Clerk ID.
 * Removes one DB round-trip from almost every authenticated request.
 * Admin role/status changes call invalidateUserCache() so they apply immediately.
 */
const USER_CACHE_TTL_MS = 15_000;
const USER_CACHE_MAX = 2_000;
const userCache = new Map<string, { user: User | null; expiresAt: number }>();

async function findUserByClerkId(clerkId: string): Promise<User | null> {
  const now = Date.now();
  const hit = userCache.get(clerkId);
  if (hit && hit.expiresAt > now) return hit.user;

  const user = await prisma.user.findUnique({ where: { clerkId } });
  if (userCache.size >= USER_CACHE_MAX) userCache.clear();
  // Do not cache misses for long: first sign-in creates the row moments later.
  if (user) userCache.set(clerkId, { user, expiresAt: now + USER_CACHE_TTL_MS });
  return user;
}

export function invalidateUserCache() {
  userCache.clear();
}

export async function authenticateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = getAuth(req);
    if (!auth || !auth.userId) {
      throw new ApiError(401, 'Sign in to continue.', 'UNAUTHENTICATED');
    }

    const user = await findUserByClerkId(auth.userId);

    if (!user) {
      throw new ApiError(401, 'Your library account is not set up yet. Sign out and sign in again, or contact the library.', 'ACCOUNT_NOT_FOUND');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your library account is inactive. Contact the library to restore access.', 'ACCOUNT_INACTIVE');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalUser(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = getAuth(req);
    if (auth && auth.userId) {
      const user = await findUserByClerkId(auth.userId);
      if (user && user.isActive) {
        req.user = user;
      }
    }
    next();
  } catch {
    // Optional authentication: an invalid or expired token is treated as anonymous.
    next();
  }
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Sign in to continue.', 'UNAUTHENTICATED'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have access to this area.', 'FORBIDDEN', { requiredRoles: allowedRoles }));
    }

    next();
  };
}
