import { PublicLibraryStats, StatsRepository } from "../repositories/StatsRepository";

const STATS_TTL_MS = 60_000;

/** Serves public collection counts from a 60-second in-process cache (landing-page freshness goal). */
export class StatsService {
  private cached: { value: PublicLibraryStats; expiresAt: number } | null = null;
  private inFlight: Promise<PublicLibraryStats> | null = null;

  constructor(private repository: StatsRepository = new StatsRepository()) {}

  async getPublicStats(): Promise<PublicLibraryStats> {
    const now = Date.now();
    if (this.cached && this.cached.expiresAt > now) return this.cached.value;

    // Collapse concurrent cache misses into one set of count queries.
    this.inFlight ??= this.repository
      .getPublicStats()
      .then((value) => {
        this.cached = { value, expiresAt: Date.now() + STATS_TTL_MS };
        return value;
      })
      .finally(() => {
        this.inFlight = null;
      });
    return this.inFlight;
  }
}
