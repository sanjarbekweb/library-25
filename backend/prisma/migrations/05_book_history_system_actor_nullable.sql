-- Align book_history.actorId with schema.prisma (2026-12-03).
-- The schema declares actorId optional: SYSTEM-attributed audits (hold expiry, waitlist hand-off)
-- record systemActor and leave actorId NULL. The shared development database was found with
-- actorId NOT NULL (drift found by `prisma migrate diff`), which makes those audit inserts fail and
-- roll back check-ins and hold placements. Relaxing a NOT NULL constraint rewrites no rows.
-- Re-runnable: DROP NOT NULL on an already-nullable column is a no-op.

ALTER TABLE "book_history" ALTER COLUMN "actorId" DROP NOT NULL;
