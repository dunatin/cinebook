import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.toLowerCase().trim() || "";
  const cityId = req.nextUrl.searchParams.get("cityId") || "";
  const language = req.nextUrl.searchParams.get("language") || "";
  const genre = req.nextUrl.searchParams.get("genre") || "";

  const db = readDb();
  const match = (text: string) => !q || text.toLowerCase().includes(q);

  const movies = db.movies.filter(
    (m) =>
      (!language || m.languages.includes(language)) &&
      (!genre || m.genres.includes(genre)) &&
      (match(m.title) ||
        match(m.director) ||
        m.genres.some(match) ||
        m.languages.some(match) ||
        m.cast.some((c) => match(c.name)))
  );

  const cinemas = db.cinemas.filter(
    (c) =>
      c.isActive &&
      (!cityId || c.cityId === cityId) &&
      (match(c.name) || match(c.address) || c.facilities.some(match))
  );

  const cities = db.cities.filter((c) => c.isActive && (match(c.name) || match(c.state)));
  const events = db.events.filter(
    (e) =>
      e.isActive &&
      (!cityId || e.cityId === cityId) &&
      (match(e.title) || match(e.category) || match(e.venue))
  );

  return NextResponse.json({ movies, cinemas, cities, events });
}
