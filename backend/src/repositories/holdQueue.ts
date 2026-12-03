import { CopyStatus, HistoryAction, Prisma, ReservationStatus } from "@prisma/client";

/** Service principal recorded when a returned copy is set aside for the next reader in line. */
export const HOLD_QUEUE_ACTOR = "hold-queue";

/** Days a waitlisted reader has to collect a copy once it is set aside for them. */
export const WAITLIST_PICKUP_DAYS = 3;

/** A waitlist entry that is never served lapses after this many days. */
export const WAITLIST_HORIZON_DAYS = 60;

/** Bound on candidates inspected per offer, so one call never does unbounded work. */
const MAX_CANDIDATES = 10;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface OfferableCopy {
  id: string;
  bookId: string;
}

export interface WaitlistOffer {
  reservationId: string;
  studentId: string;
  pickupDeadline: Date;
}

/**
 * Offers a copy that has just become AVAILABLE to the oldest live waitlist entry for its title.
 *
 * Runs inside the caller's transaction, right after the transition that freed the copy, so the
 * copy is never visible on the shelf while readers are waiting for it. Every step is guarded:
 * the entry is claimed only while still WAITING and the copy only while still AVAILABLE; if the
 * copy was taken in between, the entry is restored and nothing is offered.
 */
export async function offerCopyToWaitlist(
  tx: Prisma.TransactionClient,
  copy: OfferableCopy,
  now: Date = new Date(),
): Promise<WaitlistOffer | null> {
  const candidates = await tx.reservation.findMany({
    where: {
      bookId: copy.bookId,
      status: ReservationStatus.WAITING,
      expiresAt: { gt: now },
      student: { isActive: true },
    },
    orderBy: { createdAt: "asc" },
    take: MAX_CANDIDATES,
    select: { id: true, studentId: true, expiresAt: true },
  });

  const pickupDeadline = new Date(now.getTime() + WAITLIST_PICKUP_DAYS * DAY_MS);

  for (const entry of candidates) {
    const promoted = await tx.reservation.updateMany({
      where: { id: entry.id, status: ReservationStatus.WAITING },
      data: { status: ReservationStatus.PENDING, bookCopyId: copy.id, expiresAt: pickupDeadline },
    });
    if (promoted.count === 0) continue; // Cancelled or served concurrently: try the next reader.

    const claimed = await tx.bookCopy.updateMany({
      where: { id: copy.id, status: CopyStatus.AVAILABLE },
      data: { status: CopyStatus.RESERVED, currentHolderId: entry.studentId, version: { increment: 1 } },
    });

    if (claimed.count === 0) {
      // The copy is no longer on the shelf; keep the reader's place in line.
      await tx.reservation.update({
        where: { id: entry.id },
        data: { status: ReservationStatus.WAITING, bookCopyId: null, expiresAt: entry.expiresAt },
      });
      return null;
    }

    await tx.bookHistory.create({
      data: {
        bookCopyId: copy.id,
        action: HistoryAction.RESERVED,
        actorType: "SYSTEM",
        systemActor: HOLD_QUEUE_ACTOR,
        previousState: CopyStatus.AVAILABLE,
        newState: CopyStatus.RESERVED,
        notes: `Set aside for the next reader on the waitlist (reservation ${entry.id}). Pickup by ${pickupDeadline.toISOString()}.`,
      },
    });

    return { reservationId: entry.id, studentId: entry.studentId, pickupDeadline };
  }

  return null;
}

/** 1-based place in line of a WAITING entry, counting only live entries ahead of it. */
export async function waitlistPosition(
  client: Prisma.TransactionClient,
  entry: { bookId: string; createdAt: Date },
  now: Date = new Date(),
): Promise<number> {
  const ahead = await client.reservation.count({
    where: {
      bookId: entry.bookId,
      status: ReservationStatus.WAITING,
      expiresAt: { gt: now },
      createdAt: { lt: entry.createdAt },
    },
  });
  return ahead + 1;
}

export function waitlistHorizon(now: Date = new Date()): Date {
  return new Date(now.getTime() + WAITLIST_HORIZON_DAYS * DAY_MS);
}
