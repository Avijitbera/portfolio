import { NextResponse } from "next/server";
import { OWNER_SESSION_COOKIE, getOwnerSessionCookieOptions } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json(
    { authenticated: false },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );

  response.cookies.set(OWNER_SESSION_COOKIE, "", {
    ...getOwnerSessionCookieOptions(),
    maxAge: 0,
  });

  return response;
}
