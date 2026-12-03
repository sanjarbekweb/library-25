import { NextFunction, Request, Response } from "express";
import { StatsService } from "../services/StatsService";

export class StatsController {
  constructor(private statsService: StatsService) {}

  getPublicStats = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await this.statsService.getPublicStats();
      res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  };
}
