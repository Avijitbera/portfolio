import { NextResponse } from "next/server";

interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitConfig {
  /** Unique namespace per endpoint (e.g. "chat", "login"). */
  namespace: string;
  /** Maximum requests allowed within `windowMs`. */
  limit: number;
  /** Sliding window duration in milliseconds. */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetAtSeconds: number;
}

const MAX_STORE_ENTRIES = 5000;
const store = new Map<string, RateLimitBucket>();

function pruneExpiredBuckets(now: number, maxAgeMs: number): void {
  if (store.size < MAX_STORE_ENTRIES) return;
  for (const [key, bucket] of store.entries()) {
    const newest = bucket.timestamps.at(-1) ?? 0;
    if (now - newest > maxAgeMs) {
      store.delete(key);
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  return "local";
}

export function checkRateLimit(
  request: Request,
  config: RateLimitConfig,
): RateLimitResult {
  const now = Date.now();
  const windowStart = now - config.windowMs;
  const ip = getClientIp(request);
  const key = `${config.namespace}:${ip}`;

  pruneExpiredBuckets(now, config.windowMs);

  const bucket = store.get(key) ?? { timestamps: [] };
  const active = bucket.timestamps.filter((ts) => ts > windowStart);

  if (active.length >= config.limit) {
    const oldest = active[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + config.windowMs - now);
    const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
    const resetAtSeconds = Math.ceil((oldest + config.windowMs) / 1000);

    bucket.timestamps = active;
    store.set(key, bucket);

    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      retryAfterSeconds,
      resetAtSeconds,
    };
  }

  active.push(now);
  bucket.timestamps = active;
  store.set(key, bucket);

  const oldest = active[0] ?? now;
  const resetAtSeconds = Math.ceil((oldest + config.windowMs) / 1000);

  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - active.length),
    retryAfterSeconds: 0,
    resetAtSeconds,
  };
}

export function rateLimitExceededResponse(
  result: RateLimitResult,
  message = "Too many requests. Please wait a moment and try again.",
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      retryAfterSeconds: result.retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(result.resetAtSeconds),
        "Cache-Control": "no-store",
      },
    },
  );
}
