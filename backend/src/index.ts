import type { Express } from "express";
import { createApp } from "./createApp";

/**
 * Vercel entrypoint: Vercel detects src/index.ts (it must import "express" itself)
 * and serves the default-exported Express app on Vercel Functions. Local and
 * long-running hosts use src/main.ts, which listens on PORT and drains on shutdown.
 */
const app: Express = createApp();

export default app;
