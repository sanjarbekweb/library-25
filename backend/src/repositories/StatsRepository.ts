import { CopyStatus, UserRole } from "@prisma/client";
import { prisma } from "../utils/prisma";

export interface PublicLibraryStats {
  titles: number;
  copies: number;
  availableCopies: number;
  readers: number;
  loansLast30Days: number;
}

/** Aggregate, non-personal counts for the public landing page. */
export class StatsRepository {
  async getPublicStats(now: Date = new Date()): Promise<PublicLibraryStats> {
    const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const [titles, copies, availableCopies, readers, loansLast30Days] = await Promise.all([
      prisma.book.count(),
      prisma.bookCopy.count({ where: { status: { not: CopyStatus.LOST } } }),
      prisma.bookCopy.count({ where: { status: CopyStatus.AVAILABLE } }),
      prisma.user.count({ where: { role: UserRole.STUDENT, isActive: true } }),
      prisma.loan.count({ where: { borrowedAt: { gte: since } } }),
    ]);
    return { titles, copies, availableCopies, readers, loansLast30Days };
  }
}
