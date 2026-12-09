import { describe, expect, it } from "vitest";
import {
  RATE_LIMIT_PRUNE_THRESHOLD,
  createRateLimiter,
  getClientIp,
} from "@/lib/rate-limit";

describe("createRateLimiter", () => {
  it("allows requests up to the configured limit and blocks the next with 429 metadata", () => {
    const limiter = createRateLimiter({ maxRequests: 3, windowMs: 60_000 });
    const now = 1_000_000;

    const r1 = limiter.check("203.0.113.10", now);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);

    const r2 = limiter.check("203.0.113.10", now + 1_000);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);

    const r3 = limiter.check("203.0.113.10", now + 2_000);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);

    const r4 = limiter.check("203.0.113.10", now + 3_000);
    expect(r4.allowed).toBe(false);
    expect(r4.remaining).toBe(0);
    expect(r4.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("tracks separate IPs independently and resets after window expiration", () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 10_000 });
    const start = 50_000;

    expect(limiter.check("198.51.100.1", start).allowed).toBe(true);
    expect(limiter.check("198.51.100.1", start + 1_000).allowed).toBe(false);

    // Different IP is unaffected
    expect(limiter.check("198.51.100.2", start + 1_000).allowed).toBe(true);

    // Original IP is allowed again once window expires
    expect(limiter.check("198.51.100.1", start + 10_000).allowed).toBe(true);
  });

  it("prunes expired keys and evicts oldest entries beyond 500 keys", () => {
    const limiter = createRateLimiter({ maxRequests: 1, windowMs: 1_000 });
    const start = 10_000;

    for (let i = 0; i <= RATE_LIMIT_PRUNE_THRESHOLD + 10; i += 1) {
      limiter.check(`192.0.2.${i}`, start);
    }

    // Oldest evicted key is allowed again immediately when store is bounded
    expect(limiter.check("192.0.2.0", start).allowed).toBe(true);
    // Most recent key remains tracked within window
    expect(
      limiter.check(`192.0.2.${RATE_LIMIT_PRUNE_THRESHOLD + 10}`, start).allowed
    ).toBe(false);
  });
});

describe("getClientIp", () => {
  it("extracts the first IP from x-forwarded-for or falls back to x-real-ip", () => {
    const forwardedRequest = new Request("http://localhost:3000/api/audit", {
      headers: { "x-forwarded-for": "192.0.2.44, 10.0.0.1" },
    });
    expect(getClientIp(forwardedRequest)).toBe("192.0.2.44");

    const realIpRequest = new Request("http://localhost:3000/api/audit", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(getClientIp(realIpRequest)).toBe("198.51.100.7");

    const anonymousRequest = new Request("http://localhost:3000/api/audit");
    expect(getClientIp(anonymousRequest)).toBe("unknown");
  });
});
