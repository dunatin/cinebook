import { NextRequest, NextResponse } from "next/server";
import { generateId, hasShowtimeOverlap, readDb, withDbTransaction } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";
import { getDateKey } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const movieId = sp.get("movieId");
  const cinemaId = sp.get("cinemaId");
  const cityId = sp.get("cityId");
  const date = sp.get("date");
  const includeInactive = sp.get("all") === "1";

  const db = readDb();
  let list = db.showtimes.filter((s) => includeInactive || s.isActive);
  if (movieId) list = list.filter((s) => s.movieId === movieId);
  if (cinemaId) list = list.filter((s) => s.cinemaId === cinemaId);
  if (cityId) {
    const cinemaIds = new Set(db.cinemas.filter((c) => c.cityId === cityId).map((c) => c.id));
    list = list.filter((s) => cinemaIds.has(s.cinemaId));
  }
  if (date) list = list.filter((s) => getDateKey(s.startsAt) === date);

  list.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

  const enriched = list.map((s) => {
    const screen = db.screens.find((sc) => sc.id === s.screenId);
    const cinema = db.cinemas.find((c) => c.id === s.cinemaId);
    const movie = db.movies.find((m) => m.id === s.movieId);
    const bookedCount = db.bookedSeats.filter((b) => b.showtimeId === s.id).length;
    const lockedCount = db.seatLocks.filter((l) => l.showtimeId === s.id).length;
    const totalSeats = screen?.totalSeats ?? 0;
    const availableSeats = Math.max(0, totalSeats - bookedCount - lockedCount);
    return {
      ...s,
      screenName: screen?.name || "",
      cinemaName: cinema?.name || "",
      cinemaAddress: cinema?.address || "",
      cinemaFacilities: cinema?.facilities || [],
      cityId: cinema?.cityId || "",
      movieTitle: movie?.title || "",
      moviePoster: movie?.posterUrl || "",
      totalSeats,
      bookedCount,
      availableSeats,
    };
  });

  return NextResponse.json({ showtimes: enriched });
}

export async function POST(req: NextRequest) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!body.movieId || !body.cinemaId || !body.screenId || !body.startsAt) {
    return NextResponse.json({ error: "movieId, cinemaId, screenId, and startsAt are required." }, { status: 400 });
  }
  if (!canAccessCinema(user, body.cinemaId)) {
    return NextResponse.json({ error: "Not authorized to manage showtimes for this theatre." }, { status: 403 });
  }

  const result = await withDbTransaction((db) => {
    const movie = db.movies.find((m) => m.id === body.movieId);
    const screen = db.screens.find((s) => s.id === body.screenId && s.cinemaId === body.cinemaId);
    if (!movie || !screen) return { error: "Invalid movie or screen selection." };

    const startMs = new Date(body.startsAt).getTime();
    if (Number.isNaN(startMs)) return { error: "Invalid start time." };
    const endsAtIso = new Date(
      startMs + (movie.durationMinutes + screen.turnaroundMinutes) * 60 * 1000
    ).toISOString();

    const overlap = hasShowtimeOverlap(db.showtimes, screen.id, body.startsAt, endsAtIso);
    if (overlap) {
      return {
        error: `Showtime overlaps with an existing show on ${screen.name} (including ${screen.turnaroundMinutes} min turnaround buffer).`,
      };
    }

    const showtime = {
      id: generateId("shw"),
      movieId: movie.id,
      cinemaId: body.cinemaId,
      screenId: screen.id,
      language: String(body.language || movie.languages[0] || "Malayalam"),
      format: String(body.format || movie.formats[0] || "2D"),
      startsAt: new Date(startMs).toISOString(),
      endsAt: endsAtIso,
      priceRegular: Number(body.priceRegular || 180),
      pricePremium: Number(body.pricePremium || 280),
      priceRecliner: Number(body.priceRecliner || 420),
      isActive: true,
    };
    db.showtimes.push(showtime);
    return { showtime };
  });

  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json({ showtime: result.showtime }, { status: 201 });
}
