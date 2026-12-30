import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";
import { slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const cityId = sp.get("cityId");
  const status = sp.get("status");
  const language = sp.get("language");
  const genre = sp.get("genre");
  const q = sp.get("q")?.toLowerCase().trim();

  const db = readDb();
  let movies = [...db.movies];

  if (status) movies = movies.filter((m) => m.status === status);
  if (language) movies = movies.filter((m) => m.languages.includes(language));
  if (genre) movies = movies.filter((m) => m.genres.includes(genre));
  if (q) {
    movies = movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.genres.some((g) => g.toLowerCase().includes(q)) ||
        m.languages.some((l) => l.toLowerCase().includes(q)) ||
        m.director.toLowerCase().includes(q)
    );
  }
  if (cityId && status === "now_showing") {
    const cityCinemaIds = new Set(
      db.cinemas.filter((c) => c.cityId === cityId && c.isActive).map((c) => c.id)
    );
    const availableMovieIds = new Set(
      db.showtimes
        .filter((s) => s.isActive && cityCinemaIds.has(s.cinemaId))
        .map((s) => s.movieId)
    );
    movies = movies.filter((m) => availableMovieIds.has(m.id));
  }

  return NextResponse.json({ movies });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!body.title || !body.description) {
    return NextResponse.json({ error: "Title and description are required." }, { status: 400 });
  }

  const movie = await withDbTransaction((db) => {
    const id = generateId("mov");
    const slug = `${slugify(body.title)}-${id.slice(-4)}`;
    const newMovie = {
      id,
      slug,
      title: String(body.title).trim(),
      tagline: String(body.tagline || "").trim(),
      posterUrl: String(body.posterUrl || "/images/poster-crimson-echo.svg"),
      bannerUrl: String(body.bannerUrl || body.posterUrl || "/images/banner-neon-horizon.jpg"),
      description: String(body.description).trim(),
      trailerUrl: String(body.trailerUrl || "https://www.youtube.com/embed/aqz-KE-bpKQ"),
      director: String(body.director || "TBD").trim(),
      cast: Array.isArray(body.cast) ? body.cast : [],
      genres: Array.isArray(body.genres) ? body.genres : String(body.genres || "Drama").split(",").map((s: string) => s.trim()).filter(Boolean),
      languages: Array.isArray(body.languages) ? body.languages : String(body.languages || "Malayalam").split(",").map((s: string) => s.trim()).filter(Boolean),
      formats: Array.isArray(body.formats) ? body.formats : String(body.formats || "2D").split(",").map((s: string) => s.trim()).filter(Boolean),
      durationMinutes: Number(body.durationMinutes || 130),
      releaseDate: String(body.releaseDate || new Date().toISOString().slice(0, 10)),
      certification: String(body.certification || "UA"),
      rating: Number(body.rating || 8.0),
      status: (body.status === "coming_soon" || body.status === "ended" ? body.status : "now_showing") as "now_showing" | "coming_soon" | "ended",
      isFeatured: Boolean(body.isFeatured),
      isTrending: Boolean(body.isTrending),
      isRecommended: Boolean(body.isRecommended),
      isDemoListing: true,
      createdAt: new Date().toISOString(),
    };
    db.movies.unshift(newMovie);
    return newMovie;
  });

  return NextResponse.json({ movie }, { status: 201 });
}
