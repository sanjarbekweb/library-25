import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { getEnv } from "./config/env";
import { requestContext } from "./middlewares/requestContext";
import { errorHandler, notFoundHandler } from "./middlewares/errorHandler";
import healthRoutes from "./routes/health.routes";
import bookRoutes from "./routes/book.routes";
import circulationRoutes from "./routes/circulation.routes";
import reservationRoutes from "./routes/reservation.routes";
import userRoutes from "./routes/user.routes";
import feedbackRoutes from "./routes/feedback.routes";
import historyRoutes from "./routes/history.routes";
import analyticsRoutes from "./routes/analytics.routes";
import contactRoutes from "./routes/contact.routes";
import statsRoutes from "./routes/stats.routes";
import loanRoutes from "./routes/loan.routes";
import savedBookRoutes from "./routes/savedBook.routes";
import suggestionRoutes from "./routes/suggestion.routes";
import accountRoutes from "./routes/account.routes";
import reportRoutes from "./routes/report.routes";
import { rateLimit } from "./middlewares/rateLimit";
import { securityHeaders } from "./middlewares/securityHeaders";
import { noStore } from "./middlewares/noStore";

export function createApp() {
  const env = getEnv();
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use(requestContext);
  app.use(securityHeaders);
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true, exposedHeaders: ["X-Request-Id"] }));
  app.use(express.json({ limit: "1mb" }));

  // Probes stay outside authentication. /api/health is kept for existing callers.
  app.use("/api/health", healthRoutes);
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", message: "Library Backend is running" });
  });

  // Generous per-IP ceiling for normal use; tighter limits on unauthenticated writes.
  app.use("/api/v1", rateLimit({ name: "api", windowMs: 60_000, max: 300 }));
  app.use("/api/v1/contact", rateLimit({ name: "contact", windowMs: 10 * 60_000, max: 10 }));

  app.use(clerkMiddleware());

  // Personal and staff routes are never cacheable by shared caches.
  for (const path of ["/api/v1/circulation", "/api/v1/reservations", "/api/v1/users", "/api/v1/history", "/api/v1/analytics", "/api/v1/feedback/admin", "/api/v1/feedback/eligible", "/api/v1/loans", "/api/v1/saved", "/api/v1/suggestions", "/api/v1/account", "/api/v1/reports"]) {
    app.use(path, noStore);
  }

  app.use("/api/v1/books", bookRoutes);
  app.use("/api/v1/circulation", circulationRoutes);
  app.use("/api/v1/reservations", reservationRoutes);
  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/feedback", feedbackRoutes);
  app.use("/api/v1/history", historyRoutes);
  app.use("/api/v1/analytics", analyticsRoutes);
  app.use("/api/v1/contact", contactRoutes);
  app.use("/api/v1/stats", statsRoutes);
  app.use("/api/v1/loans", loanRoutes);
  app.use("/api/v1/saved", savedBookRoutes);
  app.use("/api/v1/suggestions", suggestionRoutes);
  app.use("/api/v1/account", accountRoutes);
  app.use("/api/v1/reports", reportRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
