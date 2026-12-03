import { randomBytes } from 'node:crypto';
import { CopyStatus, DomainEntityType, HistoryAction, Prisma, User } from '@prisma/client';
import { prisma } from '../utils/prisma';
import { AddCopyDto, CreateBookDto, GetBooksQuery } from '../schemas/book.schema';
import { offerCopyToWaitlist } from "./holdQueue";

/** Collision-resistant barcode (Math.random is predictable and collides at scale). */
function generateBarcode() {
  return `BC-${randomBytes(6).toString('hex').toUpperCase()}`;
}

const PUBLIC_COPY_SELECT = { id: true, barcode: true, condition: true, status: true } as const;

export class BookRepository {
  async findAll(query: GetBooksQuery) {
    const { cursor, page, limit, search, category, sort } = query;
    
    const where: Prisma.BookWhereInput = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search.replace(/[\s-]/g, ''), mode: 'insensitive' } },
      ];
    }
    if (category && category !== 'all') {
      where.category = category;
    }

    let orderBy: Prisma.BookOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'title-asc') orderBy = { title: 'asc' };
    if (sort === 'title-desc') orderBy = { title: 'desc' };
    if (sort === 'newest') orderBy = { createdAt: 'desc' };

    const skip = cursor ? 1 : (page - 1) * limit;

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        take: limit,
        skip,
        cursor: cursor ? { id: cursor } : undefined,
        where,
        // Stable ordering so pages never repeat or skip rows with equal sort keys.
        orderBy: [orderBy, { id: 'asc' }],
        select: {
          id: true,
          title: true,
          author: true,
          isbn: true,
          category: true,
          coverImageUrl: true,
          publicationYear: true,
          createdAt: true,
        },
      }),
      prisma.book.count({ where })
    ]);

    // Shelf availability for just this page of titles: one grouped query, bounded by `limit`.
    const counts = books.length
      ? await prisma.bookCopy.groupBy({
          by: ['bookId', 'status'],
          where: { bookId: { in: books.map((book) => book.id) } },
          _count: { _all: true },
        })
      : [];
    const availability = new Map<string, { totalCopies: number; availableCopies: number }>();
    for (const row of counts) {
      const entry = availability.get(row.bookId) ?? { totalCopies: 0, availableCopies: 0 };
      // Lost copies are not part of the lendable collection.
      if (row.status !== CopyStatus.LOST) entry.totalCopies += row._count._all;
      if (row.status === CopyStatus.AVAILABLE) entry.availableCopies += row._count._all;
      availability.set(row.bookId, entry);
    }

    return {
      books: books.map((book) => ({
        ...book,
        ...(availability.get(book.id) ?? { totalCopies: 0, availableCopies: 0 }),
      })),
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  async exists(id: string) {
    return (await prisma.book.count({ where: { id } })) > 0;
  }

  async findById(id: string) {
    return prisma.book.findUnique({
      where: { id },
      // Public endpoint: never expose who currently holds a copy.
      include: {
        copies: { select: PUBLIC_COPY_SELECT },
      }
    });
  }

  /** Creates a title with its initial copies, auditing the title and every copy atomically. */
  async create(data: CreateBookDto, actor: User) {
    const { initialCopyCount, initialCopyCondition, ...bookData } = data;
    return prisma.$transaction(async (tx) => {
      const book = await tx.book.create({
        data: {
          ...bookData,
          copies: {
            create: Array.from({ length: initialCopyCount }).map(() => ({
              barcode: generateBarcode(),
              condition: initialCopyCondition,
              status: CopyStatus.AVAILABLE,
            })),
          },
        },
        include: { copies: true },
      });

      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.BOOK,
          entityId: book.id,
          action: 'CREATE',
          actorId: actor.id,
          actorRole: actor.role,
          afterState: { title: book.title, author: book.author, isbn: book.isbn, category: book.category, copies: book.copies.length },
        },
      });
      await tx.bookHistory.createMany({
        data: book.copies.map((copy) => ({
          bookCopyId: copy.id,
          action: HistoryAction.CREATED,
          actorId: actor.id,
          actorRole: actor.role,
          newState: CopyStatus.AVAILABLE,
          notes: `Copy ${copy.barcode} added to the catalog in ${copy.condition} condition.`,
        })),
      });

      return book;
    });
  }

  /** Adds one physical copy and records its creation in the copy's audit trail. */
  async addCopy(bookId: string, data: AddCopyDto, actor: User) {
    return prisma.$transaction(async (tx) => {
      const copy = await tx.bookCopy.create({
        data: {
          bookId,
          barcode: data.barcode || generateBarcode(),
          condition: data.condition,
          status: CopyStatus.AVAILABLE,
        },
      });
      await tx.bookHistory.create({
        data: {
          bookCopyId: copy.id,
          action: HistoryAction.CREATED,
          actorId: actor.id,
          actorRole: actor.role,
          newState: CopyStatus.AVAILABLE,
          notes: `Copy ${copy.barcode} added to the catalog in ${copy.condition} condition.`,
        },
      });
      // A new copy serves the title's waitlist before it appears on the shelf.
      const offer = await offerCopyToWaitlist(tx, { id: copy.id, bookId });
      return offer ? { ...copy, status: CopyStatus.RESERVED, currentHolderId: offer.studentId } : copy;
    });
  }
}
