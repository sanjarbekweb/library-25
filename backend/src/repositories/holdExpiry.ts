import { CopyStatus, HistoryAction, Prisma, ReservationStatus } from "@prisma/client";
import { offerCopyToWaitlist } from "./holdQueue";

/** Service principal recorded on audits written by automatic hold expiry. */
export const HOLD_EXPIRY_ACTOR = "hold-expiry";

/** Upper bound on holds closed per call so a request never does unbounded work. */
const DEFAULT_EXPIRY_BATCH = 25;

export interface LapsedHoldScope {
  bookId?: string;
  bookCopyId?: string;
  limit?: number;
}

/**
 * Expires PENDING holds whose pickup deadline has passed and returns their copies to the shelf.
 *
 * Runs inside the caller's transaction. Each transition is guarded (status re-checked in the
 * UPDATE) so concurrent callers never double-expire a hold or release a copy someone else now
 * holds. Audits are attributed to the SYSTEM actor, never to the user whose request triggered
 * the cleanup.
 */
export async function expireLapsedHolds(
  tx: Prisma.TransactionClient,
  scope: LapsedHoldScope,
  now: Date = new Date(),
): Promise<number> {
  const lapsed = await tx.reservation.findMany({
    where: {
      status: ReservationStatus.PENDING,
      expiresAt: { lte: now },
      ...(scope.bookId ? { bookId: scope.bookId } : {}),
      ...(scope.bookCopyId ? { bookCopyId: scope.bookCopyId } : {}),
    },
    select: { id: true, bookId: true, bookCopyId: true, studentId: true, expiresAt: true },
    orderBy: { expiresAt: "asc" },
    take: scope.limit ?? DEFAULT_EXPIRY_BATCH,
  });

  let expiredCount = 0;
  for (const hold of lapsed) {
    const expired = await tx.reservation.updateMany({
      where: { id: hold.id, status: ReservationStatus.PENDING },
      data: { status: ReservationStatus.EXPIRED },
    });
    if (expired.count === 0) continue;
    expiredCount += 1;
    if (!hold.bookCopyId) continue;

    const released = await tx.bookCopy.updateMany({
      where: {
        id: hold.bookCopyId,
        status: CopyStatus.RESERVED,
        currentHolderId: hold.studentId,
      },
      data: {
        status: CopyStatus.AVAILABLE,
        currentHolderId: null,
        version: { increment: 1 },
      },
    });

    if (released.count > 0) {
      await tx.bookHistory.create({
        data: {
          bookCopyId: hold.bookCopyId,
          action: HistoryAction.RESERVATION_EXPIRED,
          actorType: "SYSTEM",
          systemActor: HOLD_EXPIRY_ACTOR,
          previousState: CopyStatus.RESERVED,
          newState: CopyStatus.AVAILABLE,
          notes: `Pickup deadline ${hold.expiresAt.toISOString()} passed; hold expired and the copy returned to the shelf.`,
        },
      });
      // The freed copy goes to the next reader on the waitlist before anyone else can claim it.
      await offerCopyToWaitlist(tx, { id: hold.bookCopyId, bookId: hold.bookId }, now);
    }
  }

  return expiredCount;
}
