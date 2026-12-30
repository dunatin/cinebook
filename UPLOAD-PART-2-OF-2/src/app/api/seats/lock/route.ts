import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateSeatSessionKey } from "@/lib/auth";
import { generateId, withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";
import { expandRowSeats } from "@/lib/utils";

const lockSchema = z.object({
  showtimeId: z.string().min(1),
  seatCodes: z.array(z.string().min(1)).max(10),
});

export async function POST(req: NextRequest) {
  const sessionKey = getOrCreateSeatSessionKey();
  const user = getCurrentUser();
  const body = await req.json();
  const parsed = lockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid seat selection. Maximum 10 seats allowed per booking." },
      { status: 400 }
    );
  }

  const uniqueSeats = Array.from(new Set(parsed.data.seatCodes.map((s) => s.toUpperCase().trim())));

  const result = await withDbTransaction((db) => {
    const showtime = db.showtimes.find((s) => s.id === parsed.data.showtimeId && s.isActive);
    if (!showtime) return { status: 404, error: "Showtime not found." };
    const screen = db.screens.find((sc) => sc.id === showtime.screenId);
    if (!screen) return { status: 404, error: "Screen not found." };

    if (uniqueSeats.length > db.settings.maxSeatsPerBooking) {
      return {
        status: 400,
        error: `Maximum ${db.settings.maxSeatsPerBooking} seats allowed per booking.`,
      };
    }

    // Validate seat codes exist & are not blocked
    const validSeatMap = new Map<string, string>();
    for (const r of screen.rows) {
      for (const s of expandRowSeats(r)) {
        validSeatMap.set(s.code, s.category);
      }
    }
    const invalid = uniqueSeats.filter((c) => {
      const cat = validSeatMap.get(c);
      return !cat || cat === "blocked";
    });
    if (invalid.length > 0) {
      return { status: 400, error: `Unavailable seat(s): ${invalid.join(", ")}` };
    }

    // Conflict check against confirmed/pending booked seats
    const bookedConflicts = db.bookedSeats
      .filter((b) => b.showtimeId === showtime.id && uniqueSeats.includes(b.seatCode))
      .map((b) => b.seatCode);
    if (bookedConflicts.length > 0) {
      return {
        status: 409,
        error: `Seat(s) already booked: ${bookedConflicts.join(", ")}`,
        conflicts: bookedConflicts,
      };
    }

    // Conflict check against other users' active locks
    const now = Date.now();
    const lockConflicts = db.seatLocks
      .filter(
        (l) =>
          l.showtimeId === showtime.id &&
          uniqueSeats.includes(l.seatCode) &&
          l.sessionKey !== sessionKey &&
          new Date(l.expiresAt).getTime() > now
      )
      .map((l) => l.seatCode);
    if (lockConflicts.length > 0) {
      return {
        status: 409,
        error: `Seat(s) temporarily held by another guest: ${lockConflicts.join(", ")}`,
        conflicts: lockConflicts,
      };
    }

    // Replace this session's previous locks on this showtime
    db.seatLocks = db.seatLocks.filter(
      (l) => !(l.showtimeId === showtime.id && l.sessionKey === sessionKey)
    );

    const ttlMs = db.settings.seatLockSeconds * 1000;
    const expiresAt = new Date(now + ttlMs).toISOString();

    for (const code of uniqueSeats) {
      db.seatLocks.push({
        id: generateId("lck"),
        showtimeId: showtime.id,
        seatCode: code,
        userId: user?.id,
        sessionKey,
        expiresAt,
      });
    }

    return {
      status: 200,
      seats: uniqueSeats,
      expiresAt: uniqueSeats.length > 0 ? expiresAt : null,
    };
  });

  if (result.status !== 200) {
    return NextResponse.json(
      { error: result.error, conflicts: result.conflicts },
      { status: result.status }
    );
  }
  return NextResponse.json({
    ok: true,
    seats: result.seats,
    expiresAt: result.expiresAt,
  });
}
