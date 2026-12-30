import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const db = readDb();
  const movie = db.movies.find((m) => m.id === params.id || m.slug === params.id);
  if (!movie) return NextResponse.json({ error: "Movie not found" }, { status: 404 });
  const reviews = db.reviews.filter((r) => r.movieId === movie.id && r.isApproved);
  return NextResponse.json({ movie, reviews });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();

  const updated = await withDbTransaction((db) => {
    const movie = db.movies.find((m) => m.id === params.id);
    if (!movie) return null;
    Object.assign(movie, {
      ...(body.title !== undefined && { title: String(body.title).trim() }),
      ...(body.tagline !== undefined && { tagline: String(body.tagline).trim() }),
      ...(body.description !== undefined && { description: String(body.description).trim() }),
      ...(body.posterUrl !== undefined && { posterUrl: String(body.posterUrl) }),
      ...(body.bannerUrl !== undefined && { bannerUrl: String(body.bannerUrl) }),
      ...(body.trailerUrl !== undefined && { trailerUrl: String(body.trailerUrl) }),
      ...(body.director !== undefined && { director: String(body.director) }),
      ...(body.durationMinutes !== undefined && { durationMinutes: Number(body.durationMinutes) }),
      ...(body.certification !== undefined && { certification: String(body.certification) }),
      ...(body.rating !== undefined && { rating: Number(body.rating) }),
      ...(body.status !== undefined && { status: body.status }),
      ...(body.isFeatured !== undefined && { isFeatured: Boolean(body.isFeatured) }),
      ...(body.isTrending !== undefined && { isTrending: Boolean(body.isTrending) }),
      ...(body.isRecommended !== undefined && { isRecommended: Boolean(body.isRecommended) }),
      ...(Array.isArray(body.genres) && { genres: body.genres }),
      ...(Array.isArray(body.languages) && { languages: body.languages }),
      ...(Array.isArray(body.formats) && { formats: body.formats }),
    });
    return movie;
  });

  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ movie: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const deleted = await withDbTransaction((db) => {
    const idx = db.movies.findIndex((m) => m.id === params.id);
    if (idx === -1) return false;
    db.movies.splice(idx, 1);
    return true;
  });
  if (!deleted) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
