import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getTokenFromCookie, verifySessionToken } from "@/lib/session";

const PUBLIC_PATHS = ["/login", "/api/health", "/api/auth/login", "/api/auth/logout"];

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = getTokenFromCookie(request.headers.get("cookie"));
  if (!token) return false;
  const session = await verifySessionToken(token);
  return session !== null;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    if (pathname === "/login" && (await hasValidSession(request))) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  const hasBasicAuth = request.headers.get("authorization")?.startsWith("Basic ");

  if (pathname.startsWith("/api/")) {
    if (hasBasicAuth || (await hasValidSession(request))) {
      return NextResponse.next();
    }
    return NextResponse.json(
      { error: "Authentication required." },
      {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="SpaceShip Logistics"' },
      },
    );
  }

  if (await hasValidSession(request)) {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("from", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/", "/login", "/api/:path*"],
};
