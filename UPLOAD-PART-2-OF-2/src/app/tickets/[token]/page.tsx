import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import DigitalTicketClient from "@/components/DigitalTicketClient";

export const dynamic = "force-dynamic";

export default function TicketPage({ params }: { params: { token: string } }) {
  const db = readDb();
  const booking = db.bookings.find((b) => b.verificationToken === params.token);
  if (!booking) notFound();

  return (
    <DigitalTicketClient
      booking={booking}
      movie={db.movies.find((m) => m.id === booking.movieId)}
      cinema={db.cinemas.find((c) => c.id === booking.cinemaId)}
      city={db.cities.find((ct) => ct.id === booking.cityId)}
      screen={db.screens.find((sc) => sc.id === booking.screenId)}
      showtime={db.showtimes.find((s) => s.id === booking.showtimeId)}
    />
  );
}
