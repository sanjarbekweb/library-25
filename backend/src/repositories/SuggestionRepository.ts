import { prisma } from "../utils/prisma";
import { DomainEntityType, SuggestionStatus, User } from "@prisma/client";
import { CreateSuggestionInput, ReviewSuggestionInput, SuggestionQuery } from "../schemas/suggestion.schema";

const studentSelect = { id: true, firstName: true, lastName: true, email: true } as const;

export class SuggestionRepository {
  async countPending(studentId: string) {
    return prisma.purchaseSuggestion.count({ where: { studentId, status: SuggestionStatus.PENDING } });
  }

  async findPendingDuplicate(studentId: string, title: string) {
    return prisma.purchaseSuggestion.findFirst({
      where: { studentId, status: SuggestionStatus.PENDING, title: { equals: title, mode: "insensitive" } },
      select: { id: true },
    });
  }

  /** A catalog title with this ISBN or the same title and author, if the library already holds it. */
  async findCatalogMatch(input: CreateSuggestionInput) {
    const digits = input.isbn?.replace(/[^0-9Xx]/g, "");
    return prisma.book.findFirst({
      where: {
        OR: [
          ...(digits ? [{ isbn: { contains: digits.slice(-9) } }] : []),
          { title: { equals: input.title, mode: "insensitive" as const }, author: { equals: input.author, mode: "insensitive" as const } },
        ],
      },
      select: { id: true, title: true },
    });
  }

  async create(input: CreateSuggestionInput, student: User) {
    return prisma.$transaction(async (tx) => {
      const suggestion = await tx.purchaseSuggestion.create({
        data: { studentId: student.id, title: input.title, author: input.author, isbn: input.isbn, note: input.note },
      });
      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.PURCHASE_SUGGESTION,
          entityId: suggestion.id,
          action: "CREATE",
          actorId: student.id,
          actorRole: student.role,
          afterState: { title: suggestion.title, author: suggestion.author, isbn: suggestion.isbn, status: suggestion.status },
        },
      });
      return suggestion;
    });
  }

  async listForStudent(studentId: string) {
    return prisma.purchaseSuggestion.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { id: true, title: true, author: true, isbn: true, note: true, status: true, reviewNote: true, reviewedAt: true, createdAt: true },
    });
  }

  async listForStaff(query: SuggestionQuery) {
    const where = query.status ? { status: query.status } : {};
    const [items, total, pending] = await Promise.all([
      prisma.purchaseSuggestion.findMany({
        where,
        orderBy: [{ createdAt: "desc" }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: {
          student: { select: studentSelect },
          reviewedBy: { select: { firstName: true, lastName: true } },
        },
      }),
      prisma.purchaseSuggestion.count({ where }),
      prisma.purchaseSuggestion.count({ where: { status: SuggestionStatus.PENDING } }),
    ]);
    return { items, total, pending, page: query.page, limit: query.limit };
  }

  async findById(id: string) {
    return prisma.purchaseSuggestion.findUnique({ where: { id } });
  }

  /** Applies a librarian's decision, guarded on the status they reviewed. */
  async review(id: string, expectedStatus: SuggestionStatus, input: ReviewSuggestionInput, reviewer: User) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      const updated = await tx.purchaseSuggestion.updateMany({
        where: { id, status: expectedStatus },
        data: { status: input.status, reviewNote: input.reviewNote ?? null, reviewedById: reviewer.id, reviewedAt: now },
      });
      if (updated.count === 0) throw new Error("CONCURRENCY_CONFLICT");

      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.PURCHASE_SUGGESTION,
          entityId: id,
          action: "REVIEW",
          actorId: reviewer.id,
          actorRole: reviewer.role,
          beforeState: { status: expectedStatus },
          afterState: { status: input.status, reviewNote: input.reviewNote ?? null },
        },
      });
      return tx.purchaseSuggestion.findUniqueOrThrow({ where: { id } });
    });
  }
}
