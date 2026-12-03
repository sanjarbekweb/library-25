-- Catalog search performance (2026-11-27).
-- Catalog search uses ILIKE '%term%' (Prisma `contains` + mode: insensitive) on title/author/isbn.
-- B-tree indexes cannot serve leading-wildcard ILIKE; trigram GIN indexes can.
-- Safe to run on a live database: CONCURRENTLY avoids long write locks (run outside a transaction).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_title_trgm
ON books USING gin (title gin_trgm_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_books_author_trgm
ON books USING gin (author gin_trgm_ops);

-- Redundant indexes: these columns are already covered by their UNIQUE constraint index.
-- Dropping them only removes duplicate write cost; no query plan loses an index.
-- Names follow Prisma's default "<table>_<column>_idx" convention — verify with \di before running.
DROP INDEX CONCURRENTLY IF EXISTS "users_clerkId_idx";
DROP INDEX CONCURRENTLY IF EXISTS "users_email_idx";
DROP INDEX CONCURRENTLY IF EXISTS "books_isbn_idx";
DROP INDEX CONCURRENTLY IF EXISTS "book_copies_barcode_idx";
