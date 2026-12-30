import { NextRequest, NextResponse } from "next/server";
import { getOrCreateSeatSessionKey } from "@/lib/auth";
import { withDbTransaction } from "@/lib/db";

export async function POST(req: NextRequest) {
  const sessionKey = getOrCreateSeatSessionKey();
  const { showtimeId } = await req.json().catch(() => ({}));
  await withDbTransaction((db) => {
    db.seatLocks = db.seatLocks.filter(
      (l) => l.sessionKey !== sessionKey || (showtimeId && l.showtimeId !== showtimeId)
    );
  });
  return NextResponse.json({ ok: true });
}
