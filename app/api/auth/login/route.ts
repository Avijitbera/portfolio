import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { ownerUsers } from "@/db/schema";
import {
  OWNER_SESSION_COOKIE,
  createOwnerSessionToken,
  generateTabSessionId,
  getOwnerSessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import {
  checkRateLimit,
  rateLimitExceededResponse,
} from "@/lib/rate-limit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

async function verifyOwnerCredentials(
  email: string,
  password: string,
): Promise<boolean> {
  if (isDatabaseConfigured()) {
    try {
      const db = getDb();
      const [user] = await db
        .select({
          email: ownerUsers.email,
          passwordHash: ownerUsers.passwordHash,
        })
        .from(ownerUsers)
        .where(eq(ownerUsers.email, email))
        .limit(1);

      if (user) {
        return verifyPassword(password, user.passwordHash);
      }
    } catch {
      // Fall through to env check if DB table is not pushed/seeded yet.
    }
  }

  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envEmail || !envPassword) {
    return false;
  }

  return safeEqualText(email, envEmail) && safeEqualText(password, envPassword);
}

export async function POST(request: Request) {
  const rateLimit = checkRateLimit(request, {
    namespace: "auth-login",
    limit: 8,
    windowMs: 15 * 60_000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(
      rateLimit,
      "Too many login attempts. Please try again later.",
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { authenticated: false, error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { authenticated: false, error: "Valid email and password are required." },
      { status: 400 },
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const valid = await verifyOwnerCredentials(email, parsed.data.password);

  if (!valid) {
    return NextResponse.json(
      { authenticated: false, error: "Invalid email or password." },
      { status: 401 },
    );
  }

  try {
    const tabId = generateTabSessionId();
    const token = createOwnerSessionToken(email, tabId);

    const response = NextResponse.json(
      { authenticated: true, email, tabId },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );

    response.cookies.set(
      OWNER_SESSION_COOKIE,
      token,
      getOwnerSessionCookieOptions(),
    );

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        authenticated: false,
        error:
          error instanceof Error
            ? error.message
            : "Authentication configuration error.",
      },
      { status: 500 },
    );
  }
}
