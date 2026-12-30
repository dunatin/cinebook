import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import BookingClient from "@/components/BookingClient";

export const dynamic = "force-dynamic";

export default function BookShowtimePage({ params }: { params: { showtimeId: string } }) {
  const db = readDb();
  const showtime = db.showtimes.find((s) => s.id === params.showtimeId && s.isActive);
  if (!showtime) notFound();

  const movie = db.movies.find((m) => m.id === showtime.movieId);
  const cinema = db.cinemas.find((c) => c.id === showtime.cinemaId);
  const city = cinema ? db.cities.find((ct) => ct.id === cinema.cityId) : undefined;
  const screen = db.screens.find((sc) => sc.id === showtime.screenId);
  if (!movie || !cinema || !city || !screen) notFound();

  const foodItems = db.foodItems.filter(
    (f) => f.isAvailable && (f.cinemaId === null || f.cinemaId === cinema.id)
  );

  return (
    <BookingClient
      showtime={showtime}
      movie={movie}
      cinema={cinema}
      city={city}
      screen={screen}
      foodItems={foodItems}
      convenienceFeePercent={db.settings.convenienceFeePercent}
      gstPercent={db.settings.gstPercent}
    />
  );
}
