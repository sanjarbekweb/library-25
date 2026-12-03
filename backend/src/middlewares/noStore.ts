import { NextFunction, Request, Response } from "express";

/** Personal and staff data must never be stored by browsers, proxies or CDNs. */
export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "private, no-store");
  next();
}
