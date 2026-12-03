import { prisma } from "../utils/prisma";
import { LoanStatus, ReservationStatus, SuggestionStatus } from "@prisma/client";

export class AccountRepository {
  async findOpenLoans(studentId: string) {
    return prisma.loan.findMany({
      where: { studentId, status: { in: [LoanStatus.ACTIVE, LoanStatus.OVERDUE] }, returnedAt: null },
      orderBy: { dueDate: "asc" },
      select: { id: true, dueDate: true, bookCopy: { select: { book: { select: { id: true, title: true } } } } },
    });
  }

  async findLiveHolds(studentId: string, now: Date) {
    return prisma.reservation.findMany({
      where: { studentId, status: { in: [ReservationStatus.PENDING, ReservationStatus.WAITING] }, expiresAt: { gt: now } },
      orderBy: { expiresAt: "asc" },
      select: { id: true, status: true, expiresAt: true, book: { select: { id: true, title: true } } },
    });
  }

  async countSaved(studentId: string) {
    return prisma.savedBook.count({ where: { studentId } });
  }

  async countPendingSuggestions(studentId: string) {
    return prisma.purchaseSuggestion.count({ where: { studentId, status: SuggestionStatus.PENDING } });
  }
}
