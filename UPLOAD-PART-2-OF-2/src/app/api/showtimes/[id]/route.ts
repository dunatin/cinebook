import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = readDb();
  const showtime = db.showtimes.find((s) => s.id === params.id);
  if (!showtime) return NextResponse.json({ error: "Showtime not found" }, { status: 404 });
  const movie = db.movies.find((m) => m.id === showtime.movieId);
  const cinema = db.cinemas.find((c) => c.id === showtime.cinemaId);
  const city = cinema ? db.cities.find((ct) => ct.id === cinema.cityId) : undefined;
  const screen = db.screens.find((sc) => sc.id === showtime.screenId);
  return NextResponse.json({ showtime, movie, cinema, city, screen });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();

  const existing = readDb().showtimes.find((s) => s.id === params.id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessCinema(user, existing.cinemaId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await withDbTransaction((db) => {
    const s = db.showtimes.find((x) => x.id === params.id);
    if (!s) return null;
    if (body.priceRegular !== undefined) s.priceRegular = Number(body.priceRegular);
    if (body.pricePremium !== undefined) s.pricePremium = Number(body.pricePremium);
    if (body.priceRecliner !== undefined) s.priceRecliner = Number(body.priceRecliner);
    if (body.isActive !== undefined) s.isActive = Boolean(body.isActive);
    if (body.language !== undefined) s.language = String(body.language);
    if (body.format !== undefined) s.format = String(body.format);
    return s;
  });

  return NextResponse.json({ showtime: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const existing = readDb().showtimes.find((s) => s.id === params.id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!canAccessCinema(user, existing.cinemaId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await withDbTransaction((db) => {
    const s = db.showtimes.find((x) => x.id === params.id);
    if (s) s.isActive = false;
  });
  return NextResponse.json({ ok: true });
}
