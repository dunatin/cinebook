import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { canAccessCinema, getCurrentUser } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = readDb();
  const scope = req.nextUrl.searchParams.get("scope");

  let bookings = db.bookings;
  if (user.role === "super_admin" && scope === "all") {
    bookings = db.bookings;
  } else if ((user.role === "theatre_manager" || user.role === "verification_staff") && scope === "cinema") {
    bookings = db.bookings.filter((b) => canAccessCinema(user, b.cinemaId));
  } else {
    bookings = db.bookings.filter(
      (b) => b.userId === user.id || b.customerEmail.toLowerCase() === user.email.toLowerCase()
    );
  }

  const enriched = bookings.map((b) => {
    const movie = db.movies.find((m) => m.id === b.movieId);
    const cinema = db.cinemas.find((c) => c.id === b.cinemaId);
    const city = db.cities.find((ct) => ct.id === b.cityId);
    const screen = db.screens.find((sc) => sc.id === b.screenId);
    const showtime = db.showtimes.find((s) => s.id === b.showtimeId);
    return {
      ...b,
      movieTitle: movie?.title || "Movie",
      moviePoster: movie?.posterUrl || "",
      cinemaName: cinema?.name || "Cinema",
      cityName: city?.name || "",
      screenName: screen?.name || "",
      startsAt: showtime?.startsAt || b.createdAt,
      format: showtime?.format || "2D",
    };
  });

  return NextResponse.json({ bookings: enriched });
}
