import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

const DB_DIR = process.env.SQLITE_DATA_DIR ?? path.join(process.cwd(), "data");

export async function GET() {
  const authSecretSet = Boolean(process.env.AUTH_SECRET?.trim());
  let dbWritable = false;
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.accessSync(DB_DIR, fs.constants.W_OK);
    dbWritable = true;
  } catch {
    dbWritable = false;
  }

  const ok = authSecretSet && dbWritable;

  return NextResponse.json(
    {
      ok,
      checks: {
        authSecretSet,
        dbWritable,
        nodeEnv: process.env.NODE_ENV ?? "development",
      },
    },
    { status: ok ? 200 : 503 },
  );
}
