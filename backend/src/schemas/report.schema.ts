import { z } from "zod";

export const REPORT_PERIODS = ["day", "week", "month", "year"] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

/** GET /reports/circulation?period=month&date=2026-12-03 — date anchors the period (defaults to today). */
export const circulationReportQuerySchema = z.object({
  period: z.enum(REPORT_PERIODS).default("month"),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD")
    .refine((value) => {
      // Round-trip so impossible dates such as 2026-02-30 are rejected instead of rolling over.
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }, "Choose a real calendar date")
    .optional(),
});

export type CirculationReportQuery = z.infer<typeof circulationReportQuerySchema>;
