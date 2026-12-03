import { prisma } from "../utils/prisma";
import { CopyStatus, DomainEntityType, HistoryAction, LoanStatus, ReservationStatus, User } from "@prisma/client";

export class LoanRepository {
  async findLoanForRenewal(loanId: string) {
    return prisma.loan.findUnique({
      where: { id: loanId },
      include: { bookCopy: { select: { id: true, bookId: true, barcode: true, book: { select: { title: true } } } } },
    });
  }

  /**
   * Extends an open loan's due date. Guarded on the exact due date and renewal count read by the
   * caller, so two renewals racing each other cannot both apply. The waitlist check runs inside
   * the same transaction so a reader who joins the line first always wins.
   */
  async executeRenewal(loan: LoanForRenewal, actor: User, newDueDate: Date) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      const waiting = await tx.reservation.count({
        where: {
          bookId: loan.bookCopy.bookId,
          status: ReservationStatus.WAITING,
          expiresAt: { gt: now },
          studentId: { not: loan.studentId },
        },
      });
      if (waiting > 0) throw new Error("WAITLIST_ACTIVE");

      const renewed = await tx.loan.updateMany({
        where: {
          id: loan.id,
          status: LoanStatus.ACTIVE,
          returnedAt: null,
          dueDate: loan.dueDate,
          renewalCount: loan.renewalCount,
        },
        data: { dueDate: newDueDate, renewalCount: { increment: 1 } },
      });
      if (renewed.count === 0) throw new Error("CONCURRENCY_CONFLICT");

      const renewalNumber = loan.renewalCount + 1;
      await tx.bookHistory.create({
        data: {
          bookCopyId: loan.bookCopy.id,
          action: HistoryAction.RENEWED,
          actorId: actor.id,
          actorRole: actor.role,
          previousState: CopyStatus.BORROWED,
          newState: CopyStatus.BORROWED,
          notes: `Loan renewed by ${actor.firstName} ${actor.lastName} (${actor.role}): due ${loan.dueDate.toISOString().slice(0, 10)} → ${newDueDate.toISOString().slice(0, 10)} (renewal ${renewalNumber}).`,
        },
      });

      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.LOAN,
          entityId: loan.id,
          action: "RENEW",
          actorId: actor.id,
          actorRole: actor.role,
          beforeState: { dueDate: loan.dueDate.toISOString(), renewalCount: loan.renewalCount },
          afterState: { dueDate: newDueDate.toISOString(), renewalCount: renewalNumber },
        },
      });

      return { loanId: loan.id, bookTitle: loan.bookCopy.book.title, dueDate: newDueDate, renewalCount: renewalNumber };
    });
  }
}

export type LoanForRenewal = NonNullable<Awaited<ReturnType<LoanRepository["findLoanForRenewal"]>>>;
