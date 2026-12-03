import { test } from "node:test";
import assert from "node:assert/strict";
import { createSuggestionSchema, reviewSuggestionSchema, suggestionQuerySchema } from "../src/schemas/suggestion.schema";
import { renewLoanSchema } from "../src/schemas/loan.schema";
import { joinWaitlistSchema } from "../src/schemas/reservation.schema";
import { savedBookParamsSchema } from "../src/schemas/savedBook.schema";

test("suggestion: trims input, accepts ISBN-10/13 with hyphens, treats blank ISBN as none", () => {
  const parsed = createSuggestionSchema.parse({ title: "  Dune ", author: " Frank Herbert ", isbn: "978-0-441-17271-9" });
  assert.equal(parsed.title, "Dune");
  assert.equal(parsed.author, "Frank Herbert");
  assert.equal(parsed.isbn, "978-0-441-17271-9");
  assert.equal(createSuggestionSchema.parse({ title: "Dune", author: "Frank Herbert", isbn: "" }).isbn, undefined);
  assert.equal(createSuggestionSchema.parse({ title: "Dune", author: "Frank Herbert", isbn: "044117271X" }).isbn, "044117271X");
});

test("suggestion: rejects malformed ISBNs, one-letter titles and oversized notes", () => {
  assert.equal(createSuggestionSchema.safeParse({ title: "Dune", author: "Frank Herbert", isbn: "12345" }).success, false);
  assert.equal(createSuggestionSchema.safeParse({ title: "D", author: "Frank Herbert" }).success, false);
  assert.equal(createSuggestionSchema.safeParse({ title: "Dune", author: "Frank Herbert", note: "x".repeat(501) }).success, false);
});

test("suggestion review: declining requires a reason; pending is not a review outcome", () => {
  assert.equal(reviewSuggestionSchema.safeParse({ status: "DECLINED" }).success, false);
  assert.equal(reviewSuggestionSchema.safeParse({ status: "DECLINED", reviewNote: "Out of print" }).success, true);
  assert.equal(reviewSuggestionSchema.safeParse({ status: "PENDING" }).success, false);
  assert.equal(reviewSuggestionSchema.safeParse({ status: "ORDERED" }).success, true);
});

test("suggestion query: coerces paging and caps the page size", () => {
  assert.deepEqual(suggestionQuerySchema.parse({ page: "2", limit: "10" }), { page: 2, limit: 10 });
  assert.equal(suggestionQuerySchema.safeParse({ limit: "500" }).success, false);
  assert.equal(suggestionQuerySchema.safeParse({ status: "LOST" }).success, false);
});

test("ids: renewal, waitlist and saved-book ids are trimmed and length-capped", () => {
  assert.equal(renewLoanSchema.parse({ loanId: " abc " }).loanId, "abc");
  assert.equal(renewLoanSchema.safeParse({ loanId: "x".repeat(65) }).success, false);
  assert.equal(joinWaitlistSchema.safeParse({ bookId: "" }).success, false);
  assert.equal(savedBookParamsSchema.safeParse({ bookId: "x".repeat(65) }).success, false);
});
