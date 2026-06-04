import { NextResponse } from "next/server";
import { verifyPassword } from "@/lib/db";
import {
  createSessionToken,
  getTokenFromCookie,
  parseBasicAuthHeader,
  verifySessionToken,
} from "@/lib/session";

export interface AuthUser {
  username: string;
  method: "session" | "basic";
}

export async function authenticateRequest(request: Request): Promise<AuthUser | null> {
  const cookieToken = getTokenFromCookie(request.headers.get("cookie"));
  if (cookieToken) {
    const session = await verifySessionToken(cookieToken);
    if (session) {
      return { username: session.username, method: "session" };
    }
  }

  const basic = parseBasicAuthHeader(request.headers.get("authorization"));
  if (basic && verifyPassword(basic.username, basic.password)) {
    return { username: basic.username, method: "basic" };
  }

  return null;
}

export async function requireAuth(request: Request): Promise<AuthUser | NextResponse> {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="SpaceShip Logistics"' },
      },
    );
  }
  return user;
}

export async function loginUser(username: string, password: string): Promise<string | null> {
  if (!verifyPassword(username, password)) return null;
  return createSessionToken(username);
}
