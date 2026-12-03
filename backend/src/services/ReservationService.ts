import { MAX_ACTIVE_HOLDS_PER_STUDENT, ReservationRepository } from "../repositories/ReservationRepository";
import { CreateReservationInput, CancelReservationInput, JoinWaitlistInput } from "../schemas/reservation.schema";
import { ApiError } from "../utils/ApiError";
import { errorMessage } from "../utils/errors";
import { User, UserRole } from "@prisma/client";

export class ReservationService {
  private repository: ReservationRepository;

  constructor() {
    this.repository = new ReservationRepository();
  }

  async createReservation(input: CreateReservationInput, actor: User) {
    if (!actor.isActive) {
      throw new ApiError(403, "Student account is suspended or inactive", "STUDENT_INACTIVE");
    }

    if (!(await this.repository.bookExists(input.bookId))) {
      throw new ApiError(404, "This title is no longer in the catalog.", "BOOK_NOT_FOUND");
    }

    // Lapsed holds keep copies RESERVED until something expires them; release them first so
    // copies whose pickup deadline passed are offered again.
    await this.repository.releaseLapsedHoldsForBook(input.bookId);

    // Check if student already has a pending reservation for this book
    const existing = await this.repository.findActiveHoldForStudentAndBook(actor.id, input.bookId);
    if (existing) {
      throw new ApiError(409, "You already have an active hold for this book. Find it under Holds.", "RESERVATION_EXISTS");
    }

    // Find available copy
    const targetCopy = await this.repository.findAvailableCopy(input.bookId, input.copyId);
    if (!targetCopy) {
      throw new ApiError(409, "Every copy of this title is on loan or on hold right now. Check back after the expected return date.", "NO_COPIES_AVAILABLE");
    }

    // Calculate expiration instant
    const now = new Date();
    let expiresAt = new Date();
    if (input.holdUntilDate) {
      const customDate = new Date(input.holdUntilDate);
      const maxDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const minDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      if (customDate > maxDate) {
        expiresAt = maxDate;
      } else if (customDate < minDate) {
        expiresAt = minDate;
      } else {
        expiresAt = customDate;
      }
    } else if (input.holdDays) {
      const days = Math.min(Math.max(input.holdDays, 1), 7);
      expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    } else {
      expiresAt.setTime(now.getTime() + 48 * 60 * 60 * 1000);
    }

    try {
      const reservation = await this.repository.executeCreateReservation(targetCopy, actor, input, expiresAt);
      return reservation;
    } catch (err: unknown) {
      if (errorMessage(err) === "RESERVATION_EXISTS") {
        throw new ApiError(409, "You already have an active hold for this book. Find it under Holds.", "RESERVATION_EXISTS");
      }
      if (errorMessage(err) === "HOLD_LIMIT_REACHED") {
        throw new ApiError(
          409,
          `You already have ${MAX_ACTIVE_HOLDS_PER_STUDENT} active holds. Pick up or cancel one before requesting another book.`,
          "HOLD_LIMIT_REACHED"
        );
      }
      if (errorMessage(err) === "COPY_CONCURRENTLY_RESERVED") {
        throw new ApiError(409, "This copy was just reserved. Refresh availability to choose another copy.", "COPY_CONCURRENTLY_RESERVED");
      }
      throw err;
    }
  }

  /** Joins the line for a title whose copies are all on loan or on hold. */
  async joinWaitlist(input: JoinWaitlistInput, actor: User) {
    if (!(await this.repository.bookExists(input.bookId))) {
      throw new ApiError(404, "This title is no longer in the catalog.", "BOOK_NOT_FOUND");
    }

    // Expired holds free copies (and serve the existing line) before we decide anything.
    await this.repository.releaseLapsedHoldsForBook(input.bookId);

    const shelfCopy = await this.repository.findAvailableCopy(input.bookId);
    if (shelfCopy) {
      throw new ApiError(409, "A copy is on the shelf right now. Place a hold instead of joining the waitlist.", "COPIES_AVAILABLE");
    }

    try {
      return await this.repository.executeJoinWaitlist(actor, input.bookId);
    } catch (err: unknown) {
      switch (errorMessage(err)) {
        case "RESERVATION_EXISTS":
          throw new ApiError(409, "You are already on the waitlist or holding this book. Find it under Holds.", "RESERVATION_EXISTS");
        case "HOLD_LIMIT_REACHED":
          throw new ApiError(
            409,
            `You already have ${MAX_ACTIVE_HOLDS_PER_STUDENT} holds and waitlist places. Pick up or cancel one before joining another line.`,
            "HOLD_LIMIT_REACHED"
          );
        case "ALREADY_BORROWING":
          throw new ApiError(409, "You already have a copy of this book on loan.", "ALREADY_BORROWING");
        default:
          throw err;
      }
    }
  }

  async cancelReservation(input: CancelReservationInput, actor: User) {
    const reservation = await this.repository.findReservationWithCopy(input.reservationId);
    if (!reservation) {
      throw new ApiError(404, "Reservation record not found", "RESERVATION_NOT_FOUND");
    }

    // Check authorization: Student can only cancel their own reservation; Assistant/Admin can cancel any
    if (actor.role === UserRole.STUDENT && reservation.studentId !== actor.id) {
      throw new ApiError(403, "You are not authorized to cancel this reservation", "UNAUTHORIZED");
    }

    if (reservation.status !== "PENDING" && reservation.status !== "WAITING") {
      throw new ApiError(409, "This hold is already closed, so there is nothing to cancel.", "INVALID_STATE");
    }

    try {
      const result = await this.repository.executeCancelReservation(reservation, actor, input);
      return result;
    } catch (err: unknown) {
      if (errorMessage(err) === "CONCURRENCY_CONFLICT") {
        throw new ApiError(409, "Reservation was concurrently updated, fulfilled, or cancelled", "CONCURRENCY_CONFLICT");
      }
      throw err;
    }
  }

  async getStudentReservations(studentId: string) {
    return this.repository.findStudentReservations(studentId);
  }

  /** The student's hold or waitlist place for a title, plus how long the line is. */
  async getReservationForBook(bookId: string, studentId: string) {
    const [hold, waitingCount] = await Promise.all([
      this.repository.findActiveHoldForStudentAndBook(studentId, bookId),
      this.repository.countWaiting(bookId),
    ]);
    if (!hold) return { hold: null, waitingCount };
    const queuePosition = hold.status === "WAITING" ? await this.repository.positionInLine(hold) : null;
    return { hold: { ...hold, queuePosition }, waitingCount };
  }

  async getPendingHolds() {
    return this.repository.findPendingHolds();
  }
}
