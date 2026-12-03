import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSheet, prepareRows, splitRows } from "../../lib/books/import-parser";

test("import parser: Excel paste (tabs) with a header row maps columns by name", () => {
  const sheet = parseSheet("Author\tTitle\tCopies\nHarper Lee\tTo Kill a Mockingbird\t3\nOrwell\t1984\t2\n");
  assert.equal(sheet.headerDetected, true);
  assert.deepEqual(sheet.mapping, ["author", "title", "copies"]);
  const rows = prepareRows(sheet, sheet.mapping);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].payload, { author: "Harper Lee", title: "To Kill a Mockingbird", copies: "3" });
  assert.deepEqual(rows[0].problems, []);
});

test("import parser: CSV with quotes, commas and Uzbek/Russian headers", () => {
  const sheet = parseSheet('Nomi,Muallif,Nusxalar\n"Dune, Part One",Frank Herbert,4\n');
  assert.deepEqual(sheet.mapping, ["title", "author", "copies"]);
  assert.equal(sheet.cells[0][0], "Dune, Part One");
  const ru = parseSheet("Название;Автор;Год\nВойна и мир;Толстой;1869\n");
  assert.deepEqual(ru.mapping, ["title", "author", "publicationYear"]);
});

test("import parser: no header falls back to Title, Author, ISBN, Category, Year, Copies", () => {
  const sheet = parseSheet("Dune\tFrank Herbert\t9780441172719\tFiction\t1965\t2");
  assert.equal(sheet.headerDetected, false);
  const [row] = prepareRows(sheet, sheet.mapping);
  assert.equal(row.payload.isbn, "9780441172719");
  assert.equal(row.payload.copies, "2");
});

test("import parser: flags missing fields and translates condition words", () => {
  const sheet = parseSheet("Title,Author,Condition\nDune,,yangi\n,Herbert,good\n");
  const rows = prepareRows(sheet, sheet.mapping);
  assert.deepEqual(rows[0].problems, ["Author is missing"]);
  assert.equal(rows[0].payload.condition, "MINT");
  assert.deepEqual(rows[1].problems, ["Title is missing"]);
});

test("import parser: blank lines are skipped and escaped quotes survive", () => {
  assert.deepEqual(splitRows('a,"say ""hi"""\n\n\nb,c\n'), [["a", 'say "hi"'], ["b", "c"]]);
});
