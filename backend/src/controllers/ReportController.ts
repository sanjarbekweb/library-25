import { Request, Response, NextFunction } from "express";
import { ReportService } from "../services/ReportService";
import { circulationReportQuerySchema } from "../schemas/report.schema";

const reportService = new ReportService();

/** HTTP layer for staff reports: validates the query, delegates, returns { data }. */
export class ReportController {
  async circulation(req: Request, res: Response, next: NextFunction) {
    try {
      const query = circulationReportQuerySchema.parse(req.query);
      res.json({ data: await reportService.circulation(query) });
    } catch (error) {
      next(error);
    }
  }

  async today(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ data: await reportService.today() });
    } catch (error) {
      next(error);
    }
  }
}
