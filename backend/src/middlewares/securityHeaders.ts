import { NextFunction, Request, Response } from "express";

/**
 * Baseline hardening headers for a JSON-only API. Responses are never meant to be rendered
 * as documents or framed, so the policy is maximally restrictive.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.setHeader("Cross-Origin-Resource-Policy", "same-site");
  next();
}
