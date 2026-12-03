import { NextFunction, Request, Response } from "express";

export interface RateLimitOptions {
  /** Window length in milliseconds. */
  windowMs: number;
  /** Requests allowed per client per window. */
  max: number;
  /** Bucket name, so separate limiters do not share counters. */
  name: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_CLIENTS = 10_000;

/**
 * Fixed-window, in-process rate limiter keyed by client IP (Express `trust proxy` resolves it).
 *
 * Protects a single instance from bursts and scripted abuse without new infrastructure. With
 * several instances the effective limit is per instance; a shared store is a deployment-time
 * upgrade, not a correctness requirement.
 */
export function rateLimit({ windowMs, max, name }: RateLimitOptions) {
  const buckets = new Map<string, Bucket>();

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction) {
    const now = Date.now();
    const key = `${name}:${req.ip ?? "unknown"}`;
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      if (buckets.size >= MAX_TRACKED_CLIENTS) {
        for (const [storedKey, stored] of buckets) {
          if (stored.resetAt <= now) buckets.delete(storedKey);
        }
        if (buckets.size >= MAX_TRACKED_CLIENTS) buckets.clear();
      }
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;
    const remaining = Math.max(0, max - bucket.count);
    res.setHeader("RateLimit-Limit", String(max));
    res.setHeader("RateLimit-Remaining", String(remaining));

    if (bucket.count > max) {
      const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        ok: false,
        error: {
          code: "RATE_LIMITED",
          message: `Too many requests. Wait ${retryAfterSeconds} seconds and try again.`,
        },
      });
    }

    next();
  };
}
