import { prisma } from "../utils/prisma";
import { CopyStatus, DomainEntityType, HistoryAction, LoanStatus, ReservationStatus, User } from "@prisma/client";
import { CreateReservationInput, CancelReservationInput } from "../schemas/reservation.schema";
import { expireLapsedHolds } from "./holdExpiry";
import { offerCopyToWaitlist, waitlistHorizon, waitlistPosition } from "./holdQueue";

/** A student may hold at most this many titles at once (prevents shelf hoarding). */
export const MAX_ACTIVE_HOLDS_PER_STUDENT = 5;

/** Holds that count against the cap: ready for pickup, or waiting in a title's line. */
export const ACTIVE_HOLD_STATUSES: ReservationStatus[] = [ReservationStatus.PENDING, ReservationStatus.WAITING];

export class ReservationRepository {
  async findStudentById(studentId: string) {
    return prisma.user.findUnique({
      where: { id: studentId },
    });
  }

  /** The student's live hold or waitlist entry for a title, if any. */
  async findActiveHoldForStudentAndBook(studentId: string, bookId: string) {
    return prisma.reservation.findFirst({
      where: {
        bookId,
        studentId,
        status: { in: ACTIVE_HOLD_STATUSES },
        expiresAt: { gt: new Date() },
      },
    });
  }

  async bookExists(bookId: string) {
    const book = await prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    return book !== null;
  }

  /** Returns copies held by lapsed holds on this title to the shelf before allocation. */
  async releaseLapsedHoldsForBook(bookId: string) {
    return prisma.$transaction((tx) => expireLapsedHolds(tx, { bookId }));
  }

  async findAvailableCopy(bookId: string, copyId?: string) {
    if (copyId) {
      return prisma.bookCopy.findFirst({
        where: {
          id: copyId,
          bookId,
          status: CopyStatus.AVAILABLE,
        },
        select: { id: true, barcode: true, version: true },
      });
    }

    return prisma.bookCopy.findFirst({
      where: {
        bookId,
        status: CopyStatus.AVAILABLE,
      },
      orderBy: { barcode: "asc" },
      select: { id: true, barcode: true, version: true },
    });
  }

  async executeCreateReservation(
    targetCopy: { id: string; barcode: string; version: number },
    student: User,
    input: CreateReservationInput,
    expiresAt: Date
  ) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      // Serialize this student's hold placements so the active-hold cap cannot be
      // exceeded by parallel requests for different titles.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"student_holds:" + student.id}))`;

      const activeHolds = await tx.reservation.count({
        where: {
          studentId: student.id,
          status: { in: ACTIVE_HOLD_STATUSES },
          expiresAt: { gt: now },
        },
      });
      if (activeHolds >= MAX_ACTIVE_HOLDS_PER_STUDENT) {
        throw new Error("HOLD_LIMIT_REACHED");
      }

      // In-transaction verification of existing active hold
      const inTxExisting = await tx.reservation.findFirst({
        where: {
          bookId: input.bookId,
          studentId: student.id,
          status: { in: ACTIVE_HOLD_STATUSES },
          expiresAt: { gt: now },
        },
      });

      if (inTxExisting) {
        throw new Error("RESERVATION_EXISTS");
      }

      // Conditional copy claim with optimistic lock
      const claimed = await tx.bookCopy.updateMany({
        where: {
          id: targetCopy.id,
          status: CopyStatus.AVAILABLE,
          version: input.expectedVersion !== undefined ? input.expectedVersion : targetCopy.version,
        },
        data: {
          status: CopyStatus.RESERVED,
          currentHolderId: student.id,
          version: { increment: 1 },
        },
      });

      if (claimed.count === 0) {
        throw new Error("COPY_CONCURRENTLY_RESERVED");
      }

      // Create Reservation
      const reservation = await tx.reservation.create({
        data: {
          bookId: input.bookId,
          bookCopyId: targetCopy.id,
          studentId: student.id,
          status: ReservationStatus.PENDING,
          expiresAt,
        },
      });

      // Immutable Audit Log
      await tx.bookHistory.create({
        data: {
          bookCopyId: targetCopy.id,
          action: HistoryAction.RESERVED,
          actorId: student.id,
          actorRole: student.role,
          previousState: CopyStatus.AVAILABLE,
          newState: CopyStatus.RESERVED,
          notes: `Online reservation placed by student ${student.firstName} ${student.lastName} (${student.email}). Hold expires ${expiresAt.toISOString()}.`,
        },
      });

      return reservation;
    });
  }

  /**
   * Adds the student to the title's waitlist. Serialized per student (same lock as holds) so
   * the shared cap holds under parallel requests. If a copy came back to the shelf between the
   * caller's availability check and this insert, it is offered to the line immediately.
   */
  async executeJoinWaitlist(student: User, bookId: string) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"student_holds:" + student.id}))`;

      const activeHolds = await tx.reservation.count({
        where: { studentId: student.id, status: { in: ACTIVE_HOLD_STATUSES }, expiresAt: { gt: now } },
      });
      if (activeHolds >= MAX_ACTIVE_HOLDS_PER_STUDENT) throw new Error("HOLD_LIMIT_REACHED");

      const existing = await tx.reservation.findFirst({
        where: { bookId, studentId: student.id, status: { in: ACTIVE_HOLD_STATUSES }, expiresAt: { gt: now } },
        select: { id: true },
      });
      if (existing) throw new Error("RESERVATION_EXISTS");

      const borrowing = await tx.loan.findFirst({
        where: { studentId: student.id, status: { in: [LoanStatus.ACTIVE, LoanStatus.OVERDUE] }, bookCopy: { bookId } },
        select: { id: true },
      });
      if (borrowing) throw new Error("ALREADY_BORROWING");

      const entry = await tx.reservation.create({
        data: { bookId, studentId: student.id, status: ReservationStatus.WAITING, expiresAt: waitlistHorizon(now) },
      });

      await tx.domainAudit.create({
        data: {
          entityType: DomainEntityType.RESERVATION,
          entityId: entry.id,
          action: "WAITLIST_JOIN",
          actorId: student.id,
          actorRole: student.role,
          afterState: { bookId, status: ReservationStatus.WAITING, expiresAt: entry.expiresAt.toISOString() },
        },
      });

      const shelfCopy = await tx.bookCopy.findFirst({
        where: { bookId, status: CopyStatus.AVAILABLE },
        select: { id: true },
      });
      if (shelfCopy) await offerCopyToWaitlist(tx, { id: shelfCopy.id, bookId }, now);

      const current = await tx.reservation.findUniqueOrThrow({ where: { id: entry.id } });
      const position = current.status === ReservationStatus.WAITING ? await waitlistPosition(tx, current, now) : null;
      return { ...current, queuePosition: position };
    });
  }

  /** Live waitlist entries for a title (used for "N readers waiting"). */
  async countWaiting(bookId: string) {
    return prisma.reservation.count({
      where: { bookId, status: ReservationStatus.WAITING, expiresAt: { gt: new Date() } },
    });
  }

  async positionInLine(entry: { bookId: string; createdAt: Date }) {
    return waitlistPosition(prisma, entry);
  }

  async findReservationWithCopy(reservationId: string) {
    return prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        bookCopy: true,
        student: true,
      },
    });
  }

  async executeCancelReservation(
    reservation: ReservationWithCopy,
    actor: User,
    input: CancelReservationInput
  ) {
    return prisma.$transaction(async (tx) => {
      const updatedRes = await tx.reservation.updateMany({
        where: {
          id: reservation.id,
          status: { in: ACTIVE_HOLD_STATUSES },
        },
        data: { status: ReservationStatus.CANCELLED },
      });

      if (updatedRes.count === 0) {
        throw new Error("CONCURRENCY_CONFLICT");
      }

      if (reservation.bookCopyId) {
        const releasedCopy = await tx.bookCopy.updateMany({
          where: {
            id: reservation.bookCopyId,
            status: CopyStatus.RESERVED,
            currentHolderId: reservation.studentId,
            ...(input.expectedVersion !== undefined ? { version: input.expectedVersion } : {}),
          },
          data: {
            status: CopyStatus.AVAILABLE,
            currentHolderId: null,
            version: { increment: 1 },
          },
        });

        if (releasedCopy.count > 0) {
          await tx.bookHistory.create({
            data: {
              bookCopyId: reservation.bookCopyId,
              action: HistoryAction.RESERVATION_CANCELLED,
              actorId: actor.id,
              actorRole: actor.role,
              previousState: CopyStatus.RESERVED,
              newState: CopyStatus.AVAILABLE,
              notes: `Reservation cancelled by ${actor.firstName} ${actor.lastName} (${actor.role}). Physical copy restored to AVAILABLE inventory.`,
            },
          });
          await offerCopyToWaitlist(tx, { id: reservation.bookCopyId, bookId: reservation.bookId });
        }
      } else {
        // Waitlist entries hold no copy, so they leave no copy history; record the change here.
        await tx.domainAudit.create({
          data: {
            entityType: DomainEntityType.RESERVATION,
            entityId: reservation.id,
            action: "WAITLIST_LEAVE",
            actorId: actor.id,
            actorRole: actor.role,
            beforeState: { status: reservation.status, bookId: reservation.bookId },
            afterState: { status: ReservationStatus.CANCELLED },
          },
        });
      }

      return { success: true, reservationId: reservation.id };
    });
  }

  async findStudentReservations(studentId: string) {
    const reservations = await prisma.reservation.findMany({
      where: { studentId },
      orderBy: { createdAt: "desc" },
      include: {
        book: {
          select: {
            id: true,
            title: true,
            author: true,
            category: true,
            coverImageUrl: true,
          },
        },
        bookCopy: {
          select: {
            barcode: true,
          },
        },
      },
    });

    const now = new Date();
    return Promise.all(reservations.map(async (r) => {
      const lapsed = (r.status === "PENDING" || r.status === "WAITING") && r.expiresAt <= now;
      const effectiveStatus = lapsed ? "EXPIRED" : r.status;
      const queuePosition = effectiveStatus === "WAITING" ? await waitlistPosition(prisma, r, now) : null;

      return {
        id: r.id,
        bookId: r.book.id,
        bookTitle: r.book.title,
        bookAuthor: r.book.author,
        category: r.book.category,
        coverImageUrl: r.book.coverImageUrl,
        copyBarcode: r.bookCopy?.barcode ?? null,
        status: effectiveStatus,
        queuePosition,
        expiresAt: r.expiresAt,
        createdAt: r.createdAt,
      };
    }));
  }

  async findPendingHolds() {
    return prisma.reservation.findMany({
      where: {
        status: ReservationStatus.PENDING,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      include: {
        book: { select: { id: true, title: true, author: true } },
        bookCopy: { select: { id: true, barcode: true, condition: true } },
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }
}

export type ReservationWithCopy = NonNullable<Awaited<ReturnType<ReservationRepository["findReservationWithCopy"]>>>;
