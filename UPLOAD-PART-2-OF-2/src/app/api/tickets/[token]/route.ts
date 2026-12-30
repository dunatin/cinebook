import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const db = readDb();
  const booking = db.bookings.find((b) => b.verificationToken === params.token);
  if (!booking) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }
  const movie = db.movies.find((m) => m.id === booking.movieId);
  const cinema = db.cinemas.find((c) => c.id === booking.cinemaId);
  const city = db.cities.find((ct) => ct.id === booking.cityId);
  const screen = db.screens.find((sc) => sc.id === booking.screenId);
  const showtime = db.showtimes.find((s) => s.id === booking.showtimeId);
  return NextResponse.json({ booking, movie, cinema, city, screen, showtime });
}
