import { createApp } from "./createApp";

/**
 * Vercel entrypoint: Vercel detects src/index.ts and serves the default-exported
 * Express app on Vercel Functions. Local and long-running hosts use src/main.ts,
 * which listens on PORT and drains connections on shutdown.
 */
const app = createApp();

export default app;
