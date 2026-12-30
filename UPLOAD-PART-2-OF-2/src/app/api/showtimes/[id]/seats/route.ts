import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSeatSessionKey } from "@/lib/auth";
import { readDb } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const sessionKey = getOrCreateSeatSessionKey();
  const db = readDb();
  const showtime = db.showtimes.find((s) => s.id === params.id && s.isActive);
  if (!showtime) return NextResponse.json({ error: "Showtime not found" }, { status: 404 });

  const screen = db.screens.find((sc) => sc.id === showtime.screenId);
  if (!screen) return NextResponse.json({ error: "Screen not found" }, { status: 404 });

  const bookedSeats = db.bookedSeats
    .filter((b) => b.showtimeId === showtime.id)
    .map((b) => b.seatCode);

  const now = Date.now();
  const activeLocks = db.seatLocks.filter(
    (l) => l.showtimeId === showtime.id && new Date(l.expiresAt).getTime() > now
  );

  const lockedByOthers = activeLocks
    .filter((l) => l.sessionKey !== sessionKey)
    .map((l) => l.seatCode);

  const myLocks = activeLocks.filter((l) => l.sessionKey === sessionKey);
  const myLockedSeats = myLocks.map((l) => l.seatCode);
  const myLockExpiresAt = myLocks.length > 0 ? myLocks[0].expiresAt : null;

  return NextResponse.json({
    showtimeId: showtime.id,
    totalSeats: screen.totalSeats,
    bookedSeats,
    lockedByOthers,
    myLockedSeats,
    myLockExpiresAt,
    maxSeats: db.settings.maxSeatsPerBooking,
    lockDurationSeconds: db.settings.seatLockSeconds,
    serverTime: new Date().toISOString(),
  });
}
