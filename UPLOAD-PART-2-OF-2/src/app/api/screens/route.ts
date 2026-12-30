import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";
import { countScreenSeats } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const cinemaId = req.nextUrl.searchParams.get("cinemaId");
  const db = readDb();
  const screens = cinemaId
    ? db.screens.filter((s) => s.cinemaId === cinemaId)
    : db.screens;
  return NextResponse.json({ screens });
}

export async function POST(req: NextRequest) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!body.cinemaId || !body.name || !Array.isArray(body.rows)) {
    return NextResponse.json({ error: "cinemaId, name, and rows are required." }, { status: 400 });
  }
  if (!canAccessCinema(user, body.cinemaId)) {
    return NextResponse.json({ error: "Not authorized for this cinema." }, { status: 403 });
  }

  const screen = await withDbTransaction((db) => {
    const newScreen = {
      id: generateId("scr"),
      cinemaId: String(body.cinemaId),
      name: String(body.name).trim(),
      format: String(body.format || "2D / Dolby Atmos"),
      turnaroundMinutes: Math.max(0, Number(body.turnaroundMinutes ?? 20)),
      rows: body.rows,
      totalSeats: countScreenSeats(body.rows),
      isActive: true,
    };
    db.screens.push(newScreen);
    return newScreen;
  });

  return NextResponse.json({ screen }, { status: 201 });
}
