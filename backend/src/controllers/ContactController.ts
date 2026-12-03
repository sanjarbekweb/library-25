import { Request, Response, NextFunction } from "express";
import { TelegramService } from "../services/TelegramService";

export class ContactController {
  constructor(private telegramService: TelegramService) {}

  submitContact = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const clientIp = req.ip || "unknown";

      const result = await this.telegramService.sendContactMessage(
        req.body,
        clientIp,
        req.user?.id,
        req.user?.email
      );

      res.json({ ok: true, data: result });
    } catch (error) {
      next(error);
    }
  };
}
