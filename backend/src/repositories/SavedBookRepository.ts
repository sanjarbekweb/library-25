import { prisma } from "../utils/prisma";
import { CopyStatus, Prisma } from "@prisma/client";

export class SavedBookRepository {
  async bookExists(bookId: string) {
    return (await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } })) !== null;
  }

  async count(studentId: string) {
    return prisma.savedBook.count({ where: { studentId } });
  }

  async isSaved(studentId: string, bookId: string) {
    const row = await prisma.savedBook.findUnique({
      where: { studentId_bookId: { studentId, bookId } },
      select: { id: true },
    });
    return row !== null;
  }

  /** Idempotent: saving a book twice is not an error. */
  async save(studentId: string, bookId: string) {
    try {
      await prisma.savedBook.create({ data: { studentId, bookId } });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return;
      throw err;
    }
  }

  async remove(studentId: string, bookId: string) {
    await prisma.savedBook.deleteMany({ where: { studentId, bookId } });
  }

  /** The student's shelf, newest first, with live shelf availability per title. */
  async list(studentId: string, limit: number) {
    const rows = await prisma.savedBook.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        createdAt: true,
        book: { select: { id: true, title: true, author: true, isbn: true, category: true, coverImageUrl: true } },
      },
    });

    const bookIds = rows.map((row) => row.book.id);
    const available = bookIds.length
      ? await prisma.bookCopy.groupBy({
          by: ["bookId"],
          where: { bookId: { in: bookIds }, status: CopyStatus.AVAILABLE },
          _count: { _all: true },
        })
      : [];
    const availableByBook = new Map(available.map((row) => [row.bookId, row._count._all]));

    return rows.map((row) => ({
      ...row.book,
      savedAt: row.createdAt,
      availableCopies: availableByBook.get(row.book.id) ?? 0,
    }));
  }
}
