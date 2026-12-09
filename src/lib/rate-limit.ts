import {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_PRUNE_THRESHOLD,
  SECONDS_PER_MS,
} from "@/lib/constants";
import type { RateLimitResult, RateLimiterOptions } from "@/types/audit";

export {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  DEFAULT_RATE_LIMIT_WINDOW_MS,
  RATE_LIMIT_PRUNE_THRESHOLD,
};
export type { RateLimitResult, RateLimiterOptions };

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimiterInstance {
  check: (key: string, now?: number) => RateLimitResult;
  reset: () => void;
}

/**
 * Creates a lightweight in-memory fixed-window rate limiter keyed by client IP.
 */
export function createRateLimiter(
  options: RateLimiterOptions = {}
): RateLimiterInstance {
  const maxRequests = options.maxRequests ?? DEFAULT_RATE_LIMIT_MAX_REQUESTS;
  const windowMs = options.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const store = new Map<string, RateLimitEntry>();

  function pruneExpired(now: number): void {
    if (store.size <= RATE_LIMIT_PRUNE_THRESHOLD) {
      return;
    }
    for (const [key, entry] of store.entries()) {
      if (now >= entry.resetAt) {
        store.delete(key);
      }
    }
    // Evict oldest keys if active entries still exceed the bounded threshold.
    while (store.size > RATE_LIMIT_PRUNE_THRESHOLD) {
      const oldestKey = store.keys().next().value;
      if (oldestKey === undefined) {
        break;
      }
      store.delete(oldestKey);
    }
  }

  function check(key: string, now: number = Date.now()): RateLimitResult {
    pruneExpired(now);
    const existing = store.get(key);

    if (!existing || now >= existing.resetAt) {
      const resetAt = now + windowMs;
      store.set(key, { count: 1, resetAt });
      return {
        allowed: true,
        limit: maxRequests,
        remaining: Math.max(0, maxRequests - 1),
        retryAfterSeconds: Math.ceil(windowMs / SECONDS_PER_MS),
      };
    }

    if (existing.count >= maxRequests) {
      return {
        allowed: false,
        limit: maxRequests,
        remaining: 0,
        retryAfterSeconds: Math.max(
          1,
          Math.ceil((existing.resetAt - now) / SECONDS_PER_MS)
        ),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - existing.count),
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAt - now) / SECONDS_PER_MS)
      ),
    };
  }

  function reset(): void {
    store.clear();
  }

  return { check, reset };
}

const auditRateLimiter = createRateLimiter();
const githubFilesRateLimiter = createRateLimiter();

/**
 * Extracts the client IP address from standard proxy headers.
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

/**
 * Checks the shared `/api/audit` rate limit for an incoming request key.
 */
export function checkAuditRateLimit(
  key: string,
  now?: number
): RateLimitResult {
  return auditRateLimiter.check(key, now);
}

/**
 * Resets the shared `/api/audit` rate limiter state (intended for testing).
 */
export function resetAuditRateLimit(): void {
  auditRateLimiter.reset();
}

/**
 * Checks the shared `/api/github-files` rate limit for an incoming request key.
 */
export function checkGithubFilesRateLimit(
  key: string,
  now?: number
): RateLimitResult {
  return githubFilesRateLimiter.check(key, now);
}

/**
 * Resets the shared `/api/github-files` rate limiter state (intended for testing).
 */
export function resetGithubFilesRateLimit(): void {
  githubFilesRateLimiter.reset();
}
