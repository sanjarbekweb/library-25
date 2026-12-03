import { AccountRepository } from "../repositories/AccountRepository";

/** A loan due within this many days is flagged as "due soon". */
export const DUE_SOON_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** One-glance summary for the reader's home screen: what needs attention, and when. */
export class AccountService {
  constructor(private readonly repository = new AccountRepository()) {}

  async summary(studentId: string) {
    const now = new Date();
    const [loans, holds, savedCount, pendingSuggestions] = await Promise.all([
      this.repository.findOpenLoans(studentId),
      this.repository.findLiveHolds(studentId, now),
      this.repository.countSaved(studentId),
      this.repository.countPendingSuggestions(studentId),
    ]);

    const overdue = loans.filter((loan) => loan.dueDate.getTime() < now.getTime());
    const dueSoon = loans.filter((loan) => {
      const msLeft = loan.dueDate.getTime() - now.getTime();
      return msLeft >= 0 && msLeft <= DUE_SOON_DAYS * DAY_MS;
    });
    const nextDue = loans[0];
    const ready = holds.filter((hold) => hold.status === "PENDING");
    const nextPickup = ready[0];

    return {
      loans: {
        active: loans.length,
        overdue: overdue.length,
        dueSoon: dueSoon.length,
        nextDue: nextDue ? { loanId: nextDue.id, bookId: nextDue.bookCopy.book.id, bookTitle: nextDue.bookCopy.book.title, dueDate: nextDue.dueDate } : null,
      },
      holds: {
        readyForPickup: ready.length,
        waiting: holds.length - ready.length,
        nextPickup: nextPickup ? { reservationId: nextPickup.id, bookId: nextPickup.book.id, bookTitle: nextPickup.book.title, pickupBy: nextPickup.expiresAt } : null,
      },
      savedCount,
      pendingSuggestions,
      generatedAt: now,
    };
  }
}
