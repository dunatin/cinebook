import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = readDb();
  const cinema = db.cinemas.find((c) => c.id === params.id || c.slug === params.id);
  if (!cinema) return NextResponse.json({ error: "Cinema not found" }, { status: 404 });
  const screens = db.screens.filter((s) => s.cinemaId === cinema.id && s.isActive);
  const showtimes = db.showtimes.filter((s) => s.cinemaId === cinema.id && s.isActive);
  const city = db.cities.find((c) => c.id === cinema.cityId);
  return NextResponse.json({ cinema, city, screens, showtimes });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();

  const updated = await withDbTransaction((db) => {
    const cinema = db.cinemas.find((c) => c.id === params.id);
    if (!cinema) return null;
    if (body.name !== undefined) cinema.name = String(body.name).trim();
    if (body.address !== undefined) cinema.address = String(body.address).trim();
    if (body.cityId !== undefined) cinema.cityId = String(body.cityId);
    if (body.isActive !== undefined) cinema.isActive = Boolean(body.isActive);
    if (body.popularityScore !== undefined) cinema.popularityScore = Number(body.popularityScore);
    if (Array.isArray(body.facilities)) cinema.facilities = body.facilities;
    return cinema;
  });
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ cinema: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const ok = await withDbTransaction((db) => {
    const idx = db.cinemas.findIndex((c) => c.id === params.id);
    if (idx === -1) return false;
    db.cinemas.splice(idx, 1);
    return true;
  });
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
