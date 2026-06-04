import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const DB_DIR = process.env.SQLITE_DATA_DIR ?? path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "auth.db");

let db: Database.Database | null = null;

function seedDefaultUser(database: Database.Database) {
  const username = process.env.AUTH_DEFAULT_USER ?? "demo";
  const password = process.env.AUTH_DEFAULT_PASSWORD ?? "spaceship2025";
  const existing = database
    .prepare("SELECT id FROM users WHERE username = ?")
    .get(username);

  if (!existing) {
    const passwordHash = bcrypt.hashSync(password, 10);
    database
      .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
      .run(username, passwordHash);
  }
}

export function getDb(): Database.Database {
  if (db) return db;

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  seedDefaultUser(db);
  return db;
}

export function findUserByUsername(username: string): { id: number; username: string; password_hash: string } | undefined {
  return getDb()
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .get(username) as { id: number; username: string; password_hash: string } | undefined;
}

export function verifyPassword(username: string, password: string): boolean {
  const user = findUserByUsername(username);
  if (!user) return false;
  return bcrypt.compareSync(password, user.password_hash);
}

export function createUser(username: string, password: string): void {
  const passwordHash = bcrypt.hashSync(password, 10);
  getDb()
    .prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)")
    .run(username, passwordHash);
}
