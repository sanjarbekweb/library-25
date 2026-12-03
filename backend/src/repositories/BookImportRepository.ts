import { randomBytes } from "node:crypto";
import { CopyStatus, DomainEntityType, HistoryAction, type User } from "@prisma/client";
import { prisma } from "../utils/prisma";
import type { BookImportRow } from "../schemas/bookImport.schema";
import { offerCopyToWaitlist } from "./holdQueue";

function generateBarcode() {
  return `BC-${randomBytes(6).toString("hex").toUpperCase()}`;
}

export interface ExistingTitle {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
}

/** Writes for the bulk book import: match existing titles, create new ones, add copies — each audited. */
export class BookImportRepository {
  /** Find a title by ISBN (with or without hyphens) or, failing that, by exact title + author. */
  async findExisting(row: Pick<BookImportRow, "isbn" | "title" | "author">): Promise<ExistingTitle | null> {
    const select = { id: true, title: true, author: true, isbn: true } as const;
    if (row.isbn) {
      const byIsbn = await prisma.book.findFirst({ where: { isbn: row.isbn }, select });
      if (byIsbn) return byIsbn;
      // Older records may keep the hyphenated form; compare digits only.
      const [loose] = await prisma.$queryRaw<ExistingTitle[]>`
        SELECT id, title, author, isbn FROM books
        WHERE upper(replace(replace(isbn, '-', ''), ' ', '')) = ${row.isbn} LIMIT 1`;
      if (loose) return loose;
    }
    return prisma.book.findFirst({
      where: { title: { equals: row.title, mode: "insensitive" }, author: { equals: row.author, mode: "insensitive" } },
      select,
    });
  }

  /** New title with its copies, a BOOK audit tagged with the import batch, and a history row per copy. */
  async createTitle(row: BookImportRow, actor: User, batchId: string) {
    const { copies, condition, ...bookData } = row;
    return prisma.$transaction(async (tx) => {
      const book = await tx.book.create({
        data: {
          ...bookData,
          copies: {
            create: Array.from({ length: copies }, () => ({ barcode: generateBarcode(), condition, status: CopyStatus.AVAILABLE })),
          },
        },
        include: { copies: { select: { id: true, barcode: true } } },
      });
      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.BOOK,
          entityId: book.id,
          action: "CREATE",
          actorId: actor.id,
          actorRole: actor.role,
          correlationId: batchId,
          afterState: { source: "bulk-import", title: book.title, author: book.author, isbn: book.isbn, category: book.category, copies: copies },
        },
      });
      await tx.bookHistory.createMany({
        data: book.copies.map((copy) => ({
          bookCopyId: copy.id,
          action: HistoryAction.CREATED,
          actorId: actor.id,
          actorRole: actor.role,
          newState: CopyStatus.AVAILABLE,
          notes: `Copy ${copy.barcode} added by bulk import in ${condition} condition.`,
        })),
      });
      return { bookId: book.id, copiesAdded: book.copies.length };
    });
  }

  /** Extra copies of a title already in the catalog; each new copy serves the waitlist first. */
  async addCopies(bookId: string, count: number, condition: BookImportRow["condition"], actor: User, batchId: string) {
    return prisma.$transaction(async (tx) => {
      const created: { id: string; barcode: string }[] = [];
      for (let i = 0; i < count; i += 1) {
        const copy = await tx.bookCopy.create({
          data: { bookId, barcode: generateBarcode(), condition, status: CopyStatus.AVAILABLE },
          select: { id: true, barcode: true },
        });
        await tx.bookHistory.create({
          data: {
            bookCopyId: copy.id,
            action: HistoryAction.CREATED,
            actorId: actor.id,
            actorRole: actor.role,
            newState: CopyStatus.AVAILABLE,
            notes: `Copy ${copy.barcode} added by bulk import in ${condition} condition.`,
          },
        });
        await offerCopyToWaitlist(tx, { id: copy.id, bookId });
        created.push(copy);
      }
      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.BOOK,
          entityId: bookId,
          action: "COPIES_ADDED",
          actorId: actor.id,
          actorRole: actor.role,
          correlationId: batchId,
          afterState: { source: "bulk-import", copiesAdded: count, barcodes: created.map((copy) => copy.barcode) },
        },
      });
      return { bookId, copiesAdded: created.length };
    }, { timeout: 30_000 });
  }
}
