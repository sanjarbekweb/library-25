import { Request, Response, NextFunction } from "express";
import { AccountService } from "../services/AccountService";

const service = new AccountService();

export class AccountController {
  async summary(req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ ok: true, data: await service.summary(req.user!.id) });
    } catch (error) {
      next(error);
    }
  }
}
