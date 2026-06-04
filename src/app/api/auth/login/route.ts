import { NextResponse } from "next/server";
import { loginUser } from "@/lib/auth";
import { buildSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = body.username?.trim();
    const password = body.password ?? "";

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required." }, { status: 400 });
    }

    const token = await loginUser(username, password);
    if (!token) {
      return NextResponse.json({ error: "Invalid username or password." }, { status: 401 });
    }

    return NextResponse.json(
      { ok: true, username },
      {
        headers: {
          "Set-Cookie": buildSessionCookie(token),
        },
      },
    );
  } catch (error) {
    console.error("[api/auth/login]", error);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
