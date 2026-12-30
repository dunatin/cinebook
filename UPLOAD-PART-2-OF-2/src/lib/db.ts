import fs from "fs";
import path from "path";
import crypto from "crypto";
import { createSeedDatabase } from "./seed";
import type { DatabaseSchema, Showtime } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "cinebook-db.json");

// Simple in-process async mutex to serialize atomic read-modify-write transactions
let mutexChain: Promise<void> = Promise.resolve();

function ensureDbFile(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw) as DatabaseSchema;
}

function writeDbAtomic(db: DatabaseSchema) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString("hex")}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

function pruneExpiredLocksInPlace(db: DatabaseSchema): boolean {
  const now = Date.now();
  const before = db.seatLocks.length;
  db.seatLocks = db.seatLocks.filter((l) => new Date(l.expiresAt).getTime() > now);
  return db.seatLocks.length !== before;
}

export function readDb(): DatabaseSchema {
  const db = ensureDbFile();
  const changed = pruneExpiredLocksInPlace(db);
  if (changed) {
    try {
      writeDbAtomic(db);
    } catch {
      // ignore concurrent read-only prune write collision
    }
  }
  return db;
}

export async function withDbTransaction<T>(
  mutator: (db: DatabaseSchema) => T | Promise<T>
): Promise<T> {
  let release!: () => void;
  const previous = mutexChain;
  mutexChain = new Promise<void>((resolve) => {
    release = resolve;
  });

  await previous;
  try {
    const db = ensureDbFile();
    pruneExpiredLocksInPlace(db);
    const result = await mutator(db);
    writeDbAtomic(db);
    return result;
  } finally {
    release();
  }
}

export function hasShowtimeOverlap(
  showtimes: Showtime[],
  screenId: string,
  startsAtIso: string,
  endsAtIso: string,
  excludeId?: string
): Showtime | null {
  const start = new Date(startsAtIso).getTime();
  const end = new Date(endsAtIso).getTime();
  for (const s of showtimes) {
    if (!s.isActive || s.screenId !== screenId || s.id === excludeId) continue;
    const sStart = new Date(s.startsAt).getTime();
    const sEnd = new Date(s.endsAt).getTime();
    if (start < sEnd && end > sStart) return s;
  }
  return null;
}

export function generateBookingCode(citySlug: string): string {
  const prefix = citySlug.slice(0, 3).toUpperCase();
  const digits = crypto.randomInt(10000, 99999);
  return `CBK-${prefix}-${digits}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(6).toString("hex")}`;
}
