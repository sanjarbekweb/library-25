-- Waitlist, renewals, "Want to read" shelf and purchase suggestions (2026-12-03).
-- Additive only: new enum values, one defaulted column, two new tables. No existing row changes.
-- Re-runnable: every statement is guarded with IF NOT EXISTS.
-- Note: ALTER TYPE ... ADD VALUE cannot be used in the same transaction that adds it on PG < 12;
-- run this file in autocommit mode (psql default) on PostgreSQL 12+.

DO $$ BEGIN
  CREATE TYPE "SuggestionStatus" AS ENUM ('PENDING', 'ORDERED', 'ADDED', 'DECLINED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TYPE "ReservationStatus" ADD VALUE IF NOT EXISTS 'WAITING';
ALTER TYPE "HistoryAction" ADD VALUE IF NOT EXISTS 'RENEWED';
ALTER TYPE "DomainEntityType" ADD VALUE IF NOT EXISTS 'PURCHASE_SUGGESTION';

ALTER TABLE "loans" ADD COLUMN IF NOT EXISTS "renewalCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "saved_books" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_books_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "saved_books_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "saved_books_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "saved_books_studentId_bookId_key" ON "saved_books"("studentId", "bookId");
CREATE INDEX IF NOT EXISTS "saved_books_studentId_createdAt_idx" ON "saved_books"("studentId", "createdAt");
CREATE INDEX IF NOT EXISTS "saved_books_bookId_idx" ON "saved_books"("bookId");

CREATE TABLE IF NOT EXISTS "purchase_suggestions" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "note" TEXT,
    "status" "SuggestionStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedById" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "purchase_suggestions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "purchase_suggestions_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "purchase_suggestions_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "purchase_suggestions_status_createdAt_idx" ON "purchase_suggestions"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "purchase_suggestions_studentId_createdAt_idx" ON "purchase_suggestions"("studentId", "createdAt");

-- Waitlist order: oldest WAITING entry per title is served first.
CREATE INDEX IF NOT EXISTS "reservations_waitlist_idx" ON "reservations"("bookId", "createdAt") WHERE "status" = 'WAITING';
