import { test } from "node:test";
import assert from "node:assert/strict";
import { resolvePeriod, todayRange } from "../src/services/reportPeriod";
import { circulationReportQuerySchema } from "../src/schemas/report.schema";

// 2026-12-03 10:00 in Tashkent (UTC+5) — a Thursday.
const NOW = new Date("2026-12-03T05:00:00Z");

test("report period: day starts at local midnight (UTC+5) and buckets by hour", () => {
  const range = resolvePeriod("day", undefined, NOW);
  assert.equal(range.start.toISOString(), "2026-12-02T19:00:00.000Z");
  assert.equal(range.end.toISOString(), "2026-12-03T19:00:00.000Z");
  assert.equal(range.firstDay, "2026-12-03");
  assert.equal(range.lastDay, "2026-12-03");
  assert.equal(range.bucket, "hour");
});

test("report period: late evening UTC already counts as the next local day", () => {
  const range = resolvePeriod("day", undefined, new Date("2026-12-03T20:30:00Z"));
  assert.equal(range.firstDay, "2026-12-04");
});

test("report period: weeks run Monday to Sunday", () => {
  const range = resolvePeriod("week", undefined, NOW);
  assert.equal(range.firstDay, "2026-11-30");
  assert.equal(range.lastDay, "2026-12-06");
  assert.equal(range.bucket, "day");
  const sunday = resolvePeriod("week", "2026-12-06");
  assert.equal(sunday.firstDay, "2026-11-30");
});

test("report period: month and year cover whole calendar units", () => {
  const month = resolvePeriod("month", "2026-02-14");
  assert.equal(month.firstDay, "2026-02-01");
  assert.equal(month.lastDay, "2026-02-28");
  const december = resolvePeriod("month", "2026-12-31");
  assert.equal(december.lastDay, "2026-12-31");
  assert.equal(december.end.toISOString(), "2026-12-31T19:00:00.000Z");
  const year = resolvePeriod("year", "2026-06-01");
  assert.equal(year.firstDay, "2026-01-01");
  assert.equal(year.lastDay, "2026-12-31");
  assert.equal(year.bucket, "month");
});

test("report period: todayRange spans exactly 24 hours", () => {
  const { start, end } = todayRange(NOW);
  assert.equal(end.getTime() - start.getTime(), 24 * 60 * 60 * 1000);
});

test("report query: defaults to month, rejects malformed or impossible dates", () => {
  assert.deepEqual(circulationReportQuerySchema.parse({}), { period: "month" });
  assert.equal(circulationReportQuerySchema.parse({ period: "week", date: "2026-12-03" }).date, "2026-12-03");
  assert.equal(circulationReportQuerySchema.safeParse({ period: "decade" }).success, false);
  assert.equal(circulationReportQuerySchema.safeParse({ date: "03.12.2026" }).success, false);
  assert.equal(circulationReportQuerySchema.safeParse({ date: "2026-13-01" }).success, false);
  assert.equal(circulationReportQuerySchema.safeParse({ date: "2026-02-30" }).success, false);
});
