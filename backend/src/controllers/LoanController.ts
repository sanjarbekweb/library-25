import { Request, Response, NextFunction } from "express";
import { LoanService } from "../services/LoanService";
import { renewLoanSchema } from "../schemas/loan.schema";

const loanService = new LoanService();

export class LoanController {
  async renew(req: Request, res: Response, next: NextFunction) {
    try {
      const input = renewLoanSchema.parse({ loanId: req.params.id });
      const result = await loanService.renewLoan(input, req.user!);
      res.json({ ok: true, data: result });
    } catch (error) {
      next(error);
    }
  }
}
