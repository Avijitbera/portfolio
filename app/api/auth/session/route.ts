import { NextResponse } from "next/server";
import { verifyOwnerFromRequest } from "@/lib/auth";

export async function GET(request: Request) {
  const session = verifyOwnerFromRequest(request);

  return NextResponse.json(
    session.authenticated
      ? { authenticated: true, email: session.email }
      : { authenticated: false },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
