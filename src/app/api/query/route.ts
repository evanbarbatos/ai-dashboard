import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { runQuery } from "@/lib/orchestrator";

export async function POST(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const question = body.question?.trim();

    if (!question) {
      return NextResponse.json({ error: "Question is required." }, { status: 400 });
    }

    const response = await runQuery(question);
    return NextResponse.json(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Query failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
