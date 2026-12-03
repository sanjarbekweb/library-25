import { Request, Response, NextFunction } from "express";
import { SavedBookService } from "../services/SavedBookService";
import { savedBookParamsSchema } from "../schemas/savedBook.schema";

const service = new SavedBookService();

export class SavedBookController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ ok: true, data: await service.list(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }

  async status(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookId } = savedBookParamsSchema.parse(req.params);
      res.json({ ok: true, data: await service.status(req.user!.id, bookId) });
    } catch (error) {
      next(error);
    }
  }

  async save(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookId } = savedBookParamsSchema.parse(req.params);
      res.json({ ok: true, data: await service.save(req.user!.id, bookId) });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const { bookId } = savedBookParamsSchema.parse(req.params);
      res.json({ ok: true, data: await service.remove(req.user!.id, bookId) });
    } catch (error) {
      next(error);
    }
  }
}
