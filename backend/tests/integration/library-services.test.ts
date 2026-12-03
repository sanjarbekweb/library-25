import "./setup-integration";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { User } from "@prisma/client";
import { prisma, disconnectDatabase } from "../../src/utils/prisma";
import { ReservationService } from "../../src/services/ReservationService";
import { CirculationService } from "../../src/services/CirculationService";
import { LoanService, MAX_RENEWALS, RENEWAL_DAYS } from "../../src/services/LoanService";
import { SavedBookService } from "../../src/services/SavedBookService";
import { SuggestionService } from "../../src/services/SuggestionService";
import { AccountService } from "../../src/services/AccountService";
import { ReservationRepository } from "../../src/repositories/ReservationRepository";
import { HOLD_QUEUE_ACTOR, WAITLIST_PICKUP_DAYS } from "../../src/repositories/holdQueue";
import { ApiError } from "../../src/utils/ApiError";

/*
 * Real-PostgreSQL tests for the waitlist, renewals, "Want to read" shelf, purchase suggestions
 * and the account summary. Fixtures are uniquely named per run and never deleted (audit rows are
 * append-only); the test database is disposable.
 */

const run = randomUUID().slice(0, 8);
const reservations = new ReservationService();
const reservationRepository = new ReservationRepository();
const circulation = new CirculationService();
const loans = new LoanService();
const saved = new SavedBookService();
const suggestions = new SuggestionService();
const account = new AccountService();
let seq = 0;

async function makeUser(role: "STUDENT" | "ASSISTANT" | "ADMIN"): Promise<User> {
  seq += 1;
  return prisma.user.create({
    data: {
      clerkId: `svc_${run}_${role.toLowerCase()}_${seq}`,
      email: `svc.${role.toLowerCase()}.${run}.${seq}@test.invalid`,
      firstName: role,
      lastName: `${run}-${seq}`,
      role,
    },
  });
}

async function makeBook(copies: number) {
  seq += 1;
  const n = seq;
  return prisma.book.create({
    data: {
      title: `Library Services Fixture ${run}-${n}`,
      author: "Fixture Author",
      category: "Test",
      copies: { create: Array.from({ length: copies }, (_, i) => ({ barcode: `S-${run}-${n}-${i}` })) },
    },
    include: { copies: true },
  });
}

async function expectApiError(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (err: unknown) => {
    assert.ok(err instanceof ApiError, `expected ApiError ${code}, got ${String(err)}`);
    assert.equal(err.code, code);
    return true;
  });
}

let assistant: User;

before(async () => {
  assistant = await makeUser("ASSISTANT");
});

after(async () => {
  await disconnectDatabase();
});

test("waitlist: a returned copy is set aside for the first reader in line, and the line moves up", async () => {
  const book = await makeBook(1);
  const [borrower, first, second] = await Promise.all([makeUser("STUDENT"), makeUser("STUDENT"), makeUser("STUDENT")]);
  const copyId = book.copies[0].id;
  await circulation.checkoutBookCopy({ copyId, studentId: borrower.id, dueDays: 14 }, assistant.id);

  const firstEntry = await reservations.joinWaitlist({ bookId: book.id }, first);
  const secondEntry = await reservations.joinWaitlist({ bookId: book.id }, second);
  assert.equal(firstEntry.status, "WAITING");
  assert.equal(firstEntry.queuePosition, 1);
  assert.equal(secondEntry.queuePosition, 2);

  const before = Date.now();
  const checkin = await circulation.checkinBookCopy({ copyId }, assistant.id);
  assert.equal(checkin.setAsideForWaitlist, true);
  assert.equal(checkin.newStatus, "RESERVED");

  const copy = await prisma.bookCopy.findUniqueOrThrow({ where: { id: copyId } });
  assert.equal(copy.status, "RESERVED");
  assert.equal(copy.currentHolderId, first.id);

  const served = await prisma.reservation.findUniqueOrThrow({ where: { id: firstEntry.id } });
  assert.equal(served.status, "PENDING");
  assert.equal(served.bookCopyId, copyId);
  const pickupDays = (served.expiresAt.getTime() - before) / 86_400_000;
  assert.ok(pickupDays > WAITLIST_PICKUP_DAYS - 0.1 && pickupDays < WAITLIST_PICKUP_DAYS + 0.1);

  const audit = await prisma.bookHistory.findFirstOrThrow({ where: { bookCopyId: copyId, action: "RESERVED" } });
  assert.equal(audit.actorType, "SYSTEM");
  assert.equal(audit.systemActor, HOLD_QUEUE_ACTOR);

  const secondView = await reservations.getReservationForBook(book.id, second.id);
  assert.equal(secondView.hold?.queuePosition, 1);
  assert.equal(secondView.waitingCount, 1);

  // The reader in line, not someone else, can now borrow the set-aside copy.
  await expectApiError(circulation.checkoutBookCopy({ copyId, studentId: second.id, dueDays: 14 }, assistant.id), "COPY_RESERVED_OTHER");
  await circulation.checkoutBookCopy({ copyId, studentId: first.id, dueDays: 14 }, assistant.id);
  assert.equal((await prisma.reservation.findUniqueOrThrow({ where: { id: firstEntry.id } })).status, "FULFILLED");
});

test("waitlist: joining is refused while a copy is on the shelf, twice for the same title, or while borrowing it", async () => {
  const shelved = await makeBook(1);
  const reader = await makeUser("STUDENT");
  await expectApiError(reservations.joinWaitlist({ bookId: shelved.id }, reader), "COPIES_AVAILABLE");

  const book = await makeBook(1);
  const borrower = await makeUser("STUDENT");
  await circulation.checkoutBookCopy({ copyId: book.copies[0].id, studentId: borrower.id, dueDays: 14 }, assistant.id);
  await expectApiError(reservations.joinWaitlist({ bookId: book.id }, borrower), "ALREADY_BORROWING");

  const outcomes = await Promise.allSettled([1, 2, 3].map(() => reservations.joinWaitlist({ bookId: book.id }, reader)));
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal(await prisma.reservation.count({ where: { bookId: book.id, studentId: reader.id, status: "WAITING" } }), 1);
});

test("waitlist: an uncollected copy passes to the next reader when the pickup deadline lapses", async () => {
  const book = await makeBook(1);
  const [borrower, first, second] = await Promise.all([makeUser("STUDENT"), makeUser("STUDENT"), makeUser("STUDENT")]);
  const copyId = book.copies[0].id;
  await circulation.checkoutBookCopy({ copyId, studentId: borrower.id, dueDays: 14 }, assistant.id);
  const firstEntry = await reservations.joinWaitlist({ bookId: book.id }, first);
  await reservations.joinWaitlist({ bookId: book.id }, second);
  await circulation.checkinBookCopy({ copyId }, assistant.id);

  await prisma.reservation.update({ where: { id: firstEntry.id }, data: { expiresAt: new Date(Date.now() - 60_000) } });
  await reservationRepository.releaseLapsedHoldsForBook(book.id);

  assert.equal((await prisma.reservation.findUniqueOrThrow({ where: { id: firstEntry.id } })).status, "EXPIRED");
  const copy = await prisma.bookCopy.findUniqueOrThrow({ where: { id: copyId } });
  assert.equal(copy.status, "RESERVED");
  assert.equal(copy.currentHolderId, second.id);
});

test("waitlist: leaving the line is audited, and a new copy serves the line before the shelf", async () => {
  const book = await makeBook(1);
  const [borrower, leaver, stayer] = await Promise.all([makeUser("STUDENT"), makeUser("STUDENT"), makeUser("STUDENT")]);
  await circulation.checkoutBookCopy({ copyId: book.copies[0].id, studentId: borrower.id, dueDays: 14 }, assistant.id);
  const leaving = await reservations.joinWaitlist({ bookId: book.id }, leaver);
  await reservations.joinWaitlist({ bookId: book.id }, stayer);

  await reservations.cancelReservation({ reservationId: leaving.id }, leaver);
  assert.equal((await prisma.reservation.findUniqueOrThrow({ where: { id: leaving.id } })).status, "CANCELLED");
  const audit = await prisma.domainAudit.findFirstOrThrow({ where: { entityId: leaving.id, action: "WAITLIST_LEAVE" } });
  assert.equal(audit.actorId, leaver.id);

  const { BookRepository } = await import("../../src/repositories/BookRepository");
  const added = await new BookRepository().addCopy(book.id, { condition: "GOOD" }, assistant);
  assert.equal(added.status, "RESERVED");
  assert.equal(added.currentHolderId, stayer.id);
});

test("renewal: extends the due date, is audited, and stops at the limit", async () => {
  const book = await makeBook(1);
  const student = await makeUser("STUDENT");
  const checkout = await circulation.checkoutBookCopy({ copyId: book.copies[0].id, studentId: student.id, dueDays: 14 }, assistant.id);
  const loanId = checkout.loan.id;
  const originalDue = checkout.loan.dueDate;

  const first = await loans.renewLoan({ loanId }, student);
  assert.equal(first.renewalCount, 1);
  assert.equal(first.renewalsLeft, MAX_RENEWALS - 1);
  assert.equal(first.dueDate.getTime() - originalDue.getTime(), RENEWAL_DAYS * 86_400_000);
  assert.equal(await prisma.bookHistory.count({ where: { bookCopyId: book.copies[0].id, action: "RENEWED", actorId: student.id } }), 1);
  assert.equal(await prisma.domainAudit.count({ where: { entityId: loanId, action: "RENEW" } }), 1);

  for (let i = 1; i < MAX_RENEWALS; i += 1) await loans.renewLoan({ loanId }, student);
  await expectApiError(loans.renewLoan({ loanId }, student), "RENEWAL_LIMIT_REACHED");
});

test("renewal: parallel requests apply once; other readers, overdue loans and waitlists are refused", async () => {
  const book = await makeBook(1);
  const [student, stranger, waiter] = await Promise.all([makeUser("STUDENT"), makeUser("STUDENT"), makeUser("STUDENT")]);
  const checkout = await circulation.checkoutBookCopy({ copyId: book.copies[0].id, studentId: student.id, dueDays: 14 }, assistant.id);
  const loanId = checkout.loan.id;

  const raced = await Promise.allSettled([1, 2, 3].map(() => loans.renewLoan({ loanId }, student)));
  assert.equal(raced.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal((await prisma.loan.findUniqueOrThrow({ where: { id: loanId } })).renewalCount, 1);

  await expectApiError(loans.renewLoan({ loanId }, stranger), "FORBIDDEN");

  await reservations.joinWaitlist({ bookId: book.id }, waiter);
  await expectApiError(loans.renewLoan({ loanId }, student), "RENEWAL_BLOCKED_BY_WAITLIST");

  const overdueBook = await makeBook(1);
  const late = await circulation.checkoutBookCopy({ copyId: overdueBook.copies[0].id, studentId: student.id, dueDays: 1 }, assistant.id);
  await prisma.loan.update({ where: { id: late.loan.id }, data: { dueDate: new Date(Date.now() - 86_400_000) } });
  await expectApiError(loans.renewLoan({ loanId: late.loan.id }, student), "LOAN_OVERDUE");

  // Librarians can renew on a reader's behalf; the audit names the librarian.
  const deskBook = await makeBook(1);
  const desk = await circulation.checkoutBookCopy({ copyId: deskBook.copies[0].id, studentId: student.id, dueDays: 7 }, assistant.id);
  await loans.renewLoan({ loanId: desk.loan.id }, assistant);
  const audit = await prisma.domainAudit.findFirstOrThrow({ where: { entityId: desk.loan.id, action: "RENEW" } });
  assert.equal(audit.actorId, assistant.id);
  assert.equal(audit.actorRole, "ASSISTANT");
});

test("want to read: saving is idempotent, lists availability, and removal clears it", async () => {
  const book = await makeBook(2);
  const student = await makeUser("STUDENT");
  await Promise.all([saved.save(student.id, book.id), saved.save(student.id, book.id)]);
  const shelf = await saved.list(student.id);
  assert.equal(shelf.length, 1);
  assert.equal(shelf[0].id, book.id);
  assert.equal(shelf[0].availableCopies, 2);
  assert.equal((await saved.status(student.id, book.id)).saved, true);

  await saved.remove(student.id, book.id);
  assert.equal((await saved.status(student.id, book.id)).saved, false);
  await expectApiError(saved.save(student.id, `missing-${run}`), "BOOK_NOT_FOUND");
});

test("suggestions: duplicates and catalog titles are refused; reviews follow allowed transitions once", async () => {
  const student = await makeUser("STUDENT");
  const librarian = await makeUser("ASSISTANT");
  const title = `Suggested Title ${run}`;

  const created = await suggestions.create({ title, author: "New Author" }, student);
  assert.equal(created.status, "PENDING");
  assert.equal(await prisma.domainAudit.count({ where: { entityId: created.id, action: "CREATE", actorId: student.id } }), 1);
  await expectApiError(suggestions.create({ title: title.toUpperCase(), author: "New Author" }, student), "SUGGESTION_EXISTS");

  const existing = await makeBook(1);
  await expectApiError(suggestions.create({ title: existing.title, author: existing.author }, student), "ALREADY_IN_CATALOG");

  const raced = await Promise.allSettled([
    suggestions.review(created.id, { status: "ORDERED" }, librarian),
    suggestions.review(created.id, { status: "DECLINED", reviewNote: "Out of print" }, assistant),
  ]);
  assert.equal(raced.filter((o) => o.status === "fulfilled").length, 1);

  const decided = await prisma.purchaseSuggestion.findUniqueOrThrow({ where: { id: created.id } });
  if (decided.status === "ORDERED") {
    const added = await suggestions.review(created.id, { status: "ADDED" }, librarian);
    assert.equal(added.status, "ADDED");
  }
  await expectApiError(suggestions.review(created.id, { status: "ORDERED" }, librarian), "INVALID_TRANSITION");
});

test("account summary: counts open loans, due-soon and overdue items, holds ready and places in line", async () => {
  const student = await makeUser("STUDENT");
  const [dueSoonBook, overdueBook, readyBook, waitBook] = await Promise.all([makeBook(1), makeBook(1), makeBook(1), makeBook(1)]);

  await circulation.checkoutBookCopy({ copyId: dueSoonBook.copies[0].id, studentId: student.id, dueDays: 2 }, assistant.id);
  const late = await circulation.checkoutBookCopy({ copyId: overdueBook.copies[0].id, studentId: student.id, dueDays: 1 }, assistant.id);
  await prisma.loan.update({ where: { id: late.loan.id }, data: { dueDate: new Date(Date.now() - 86_400_000) } });
  await reservations.createReservation({ bookId: readyBook.id, holdDays: 2 }, student);
  const other = await makeUser("STUDENT");
  await circulation.checkoutBookCopy({ copyId: waitBook.copies[0].id, studentId: other.id, dueDays: 14 }, assistant.id);
  await reservations.joinWaitlist({ bookId: waitBook.id }, student);
  await saved.save(student.id, readyBook.id);

  const summary = await account.summary(student.id);
  assert.equal(summary.loans.active, 2);
  assert.equal(summary.loans.overdue, 1);
  assert.equal(summary.loans.dueSoon, 1);
  assert.equal(summary.loans.nextDue?.loanId, late.loan.id);
  assert.equal(summary.holds.readyForPickup, 1);
  assert.equal(summary.holds.waiting, 1);
  assert.equal(summary.savedCount, 1);
});
