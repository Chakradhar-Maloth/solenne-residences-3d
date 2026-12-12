/**
 * Tiny in-memory sliding-window rate limiter. Good enough for a single
 * instance; swap for Redis if you run several replicas.
 */
export function createRateLimiter(windowMs: number, max: number) {
  const hits = new Map<string, number[]>();

  // Periodically drop stale keys so the map cannot grow without bound.
  const sweep = setInterval(() => {
    const cutoff = Date.now() - windowMs;
    for (const [key, times] of hits) {
      const fresh = times.filter((t) => t > cutoff);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
  }, windowMs);
  sweep.unref?.();

  return {
    /** Returns seconds to wait if the key is over the limit, otherwise 0 and records the hit. */
    check(key: string): number {
      const now = Date.now();
      const cutoff = now - windowMs;
      const times = (hits.get(key) ?? []).filter((t) => t > cutoff);
      if (times.length >= max) {
        const oldest = times[0] ?? now;
        return Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      }
      times.push(now);
      hits.set(key, times);
      return 0;
    },
  };
}
