import { test } from "node:test";
import assert from "node:assert/strict";
import { bookImportRequestSchema, bookImportRowSchema, normalizeIsbn } from "../src/schemas/bookImport.schema";

test("book import: normalizes ISBNs and fills sensible defaults", () => {
  const row = bookImportRowSchema.parse({ title: " Dune ", author: "Frank Herbert", isbn: "978-0-441-17271-9", category: "", copies: "3" });
  assert.equal(row.title, "Dune");
  assert.equal(row.isbn, "9780441172719");
  assert.equal(row.category, "General");
  assert.equal(row.copies, 3);
  assert.equal(row.condition, "GOOD");
  assert.equal(row.coverImageUrl, undefined);
  assert.equal(normalizeIsbn(" 044117271x "), "044117271X");
  assert.equal(normalizeIsbn("   "), undefined);
});

test("book import: blank optional cells are ignored, bad cells are reported", () => {
  assert.equal(bookImportRowSchema.parse({ title: "Dune", author: "Herbert", isbn: "", publicationYear: undefined }).isbn, undefined);
  assert.equal(bookImportRowSchema.safeParse({ title: "", author: "Herbert" }).success, false);
  assert.equal(bookImportRowSchema.safeParse({ title: "Dune", author: "Herbert", isbn: "12345" }).success, false);
  assert.equal(bookImportRowSchema.safeParse({ title: "Dune", author: "Herbert", copies: 0 }).success, false);
  assert.equal(bookImportRowSchema.safeParse({ title: "Dune", author: "Herbert", copies: 51 }).success, false);
  assert.equal(bookImportRowSchema.safeParse({ title: "Dune", author: "Herbert", coverImageUrl: "javascript:alert(1)" }).success, false);
  assert.equal(bookImportRowSchema.safeParse({ title: "Dune", author: "Herbert", publicationYear: new Date().getFullYear() + 5 }).success, false);
});

test("book import: request caps the batch size and defaults to a real import", () => {
  assert.equal(bookImportRequestSchema.parse({ rows: [{ title: "Dune" }] }).dryRun, false);
  assert.equal(bookImportRequestSchema.safeParse({ rows: [] }).success, false);
  assert.equal(bookImportRequestSchema.safeParse({ rows: Array.from({ length: 501 }, () => ({})) }).success, false);
});
