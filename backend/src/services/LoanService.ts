import { addDays } from "date-fns";
import { User, UserRole } from "@prisma/client";
import { LoanRepository } from "../repositories/LoanRepository";
import { RenewLoanInput } from "../schemas/loan.schema";
import { ApiError } from "../utils/ApiError";
import { errorMessage } from "../utils/errors";

/** Renewals allowed per loan before the book must come back to the desk. */
export const MAX_RENEWALS = 2;
/** Each renewal adds this many days to the current due date. */
export const RENEWAL_DAYS = 14;

export class LoanService {
  constructor(private readonly repository = new LoanRepository()) {}

  async renewLoan(input: RenewLoanInput, actor: User) {
    const loan = await this.repository.findLoanForRenewal(input.loanId);
    if (!loan) {
      throw new ApiError(404, "We couldn't find this loan. Refresh My Library and try again.", "LOAN_NOT_FOUND");
    }
    if (actor.role === UserRole.STUDENT && loan.studentId !== actor.id) {
      throw new ApiError(403, "You can only renew books on your own account.", "FORBIDDEN");
    }
    if (loan.returnedAt || loan.status === "RETURNED") {
      throw new ApiError(409, "This book has already been returned.", "LOAN_NOT_ACTIVE");
    }
    if (loan.status === "OVERDUE" || loan.dueDate.getTime() < Date.now()) {
      throw new ApiError(409, "This book is overdue, so it can't be renewed online. Bring it to the circulation desk.", "LOAN_OVERDUE");
    }
    if (loan.renewalCount >= MAX_RENEWALS) {
      throw new ApiError(
        409,
        `This loan has already been renewed ${MAX_RENEWALS} times. Return it by the due date, then borrow it again if it's on the shelf.`,
        "RENEWAL_LIMIT_REACHED"
      );
    }

    const newDueDate = addDays(loan.dueDate, RENEWAL_DAYS);
    try {
      const result = await this.repository.executeRenewal(loan, actor, newDueDate);
      return { ...result, renewalsLeft: MAX_RENEWALS - result.renewalCount };
    } catch (err: unknown) {
      switch (errorMessage(err)) {
        case "WAITLIST_ACTIVE":
          throw new ApiError(409, "Another reader is waiting for this title, so it can't be renewed. Please return it by the due date.", "RENEWAL_BLOCKED_BY_WAITLIST");
        case "CONCURRENCY_CONFLICT":
          throw new ApiError(409, "This loan just changed. Refresh My Library to see the latest due date.", "CONCURRENCY_CONFLICT");
        default:
          throw err;
      }
    }
  }
}
