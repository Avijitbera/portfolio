import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

export const OWNER_SESSION_COOKIE = "portfolio_owner_session";
export const OWNER_TAB_HEADER = "x-owner-tab-id";

const MAX_SESSION_AGE_MS = 12 * 60 * 60 * 1000;

interface SessionPayload {
  email: string;
  tabId: string;
  iat: number;
}

function getAuthSecret(): string | null {
  const secret = process.env.AUTH_SECRET?.trim();
  return secret && secret.length >= 16 ? secret : null;
}

function signPayload(encodedPayload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, "hex");
  const actual = scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function generateTabSessionId(): string {
  return randomUUID();
}

export function createOwnerSessionToken(
  email: string,
  tabId: string,
): string {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error(
      "AUTH_SECRET is missing or shorter than 16 characters. Set AUTH_SECRET in .env.local.",
    );
  }

  const payload: SessionPayload = {
    email: email.toLowerCase(),
    tabId,
    iat: Date.now(),
  };

  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encoded, secret);
  return `${encoded}.${signature}`;
}

export function verifyOwnerSessionToken(
  token: string | undefined | null,
  headerTabId: string | undefined | null,
): { authenticated: true; email: string } | { authenticated: false } {
  const secret = getAuthSecret();
  if (!secret || !token || !headerTabId) {
    return { authenticated: false };
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) {
    return { authenticated: false };
  }

  const encoded = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  const expectedSig = signPayload(encoded, secret);

  if (!safeEqualStrings(providedSig, expectedSig)) {
    return { authenticated: false };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;

    if (
      typeof parsed.email !== "string" ||
      typeof parsed.tabId !== "string" ||
      typeof parsed.iat !== "number"
    ) {
      return { authenticated: false };
    }

    if (Date.now() - parsed.iat > MAX_SESSION_AGE_MS) {
      return { authenticated: false };
    }

    if (!safeEqualStrings(parsed.tabId, headerTabId.trim())) {
      return { authenticated: false };
    }

    return { authenticated: true, email: parsed.email };
  } catch {
    return { authenticated: false };
  }
}

export function parseCookieValue(
  cookieHeader: string | null,
  name: string,
): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(eqIndex + 1).trim());
    }
  }
  return undefined;
}

export function verifyOwnerFromRequest(
  request: Request,
): { authenticated: true; email: string } | { authenticated: false } {
  const cookieHeader = request.headers.get("cookie");
  const token = parseCookieValue(cookieHeader, OWNER_SESSION_COOKIE);
  const tabId = request.headers.get(OWNER_TAB_HEADER);
  return verifyOwnerSessionToken(token, tabId);
}

// Intentionally omits `maxAge` and `expires` so the browser drops it at session end,
// while `x-owner-tab-id` (stored only in sessionStorage) invalidates it on tab close.
export function getOwnerSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
}
