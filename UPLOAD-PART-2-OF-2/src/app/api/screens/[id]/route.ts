import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";
import { countScreenSeats } from "@/lib/utils";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const dbRead = readDb();
  const existing = dbRead.screens.find((s) => s.id === params.id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessCinema(user, existing.cinemaId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const updated = await withDbTransaction((db) => {
    const screen = db.screens.find((s) => s.id === params.id);
    if (!screen) return null;
    if (body.name !== undefined) screen.name = String(body.name).trim();
    if (body.format !== undefined) screen.format = String(body.format).trim();
    if (body.turnaroundMinutes !== undefined) screen.turnaroundMinutes = Math.max(0, Number(body.turnaroundMinutes));
    if (Array.isArray(body.rows)) {
      screen.rows = body.rows;
      screen.totalSeats = countScreenSeats(body.rows);
    }
    if (body.isActive !== undefined) screen.isActive = Boolean(body.isActive);
    return screen;
  });
  return NextResponse.json({ screen: updated });
}
