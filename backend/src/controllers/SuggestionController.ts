import { Request, Response, NextFunction } from "express";
import { SuggestionService } from "../services/SuggestionService";
import {
  createSuggestionSchema,
  reviewSuggestionSchema,
  suggestionIdSchema,
  suggestionQuerySchema,
} from "../schemas/suggestion.schema";

const service = new SuggestionService();

export class SuggestionController {
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const input = createSuggestionSchema.parse(req.body);
      res.status(201).json({ ok: true, data: await service.create(input, req.user!) });
    } catch (error) {
      next(error);
    }
  }

  async listMine(req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ ok: true, data: await service.listMine(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }

  async listForStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const query = suggestionQuerySchema.parse(req.query);
      res.json({ ok: true, data: await service.listForStaff(query) });
    } catch (error) {
      next(error);
    }
  }

  async review(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = suggestionIdSchema.parse(req.params);
      const input = reviewSuggestionSchema.parse(req.body);
      res.json({ ok: true, data: await service.review(id, input, req.user!) });
    } catch (error) {
      next(error);
    }
  }
}
