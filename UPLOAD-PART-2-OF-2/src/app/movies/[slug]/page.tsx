import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import MovieDetailsClient from "@/components/MovieDetailsClient";

export const dynamic = "force-dynamic";

export default function MovieDetailsPage({ params }: { params: { slug: string } }) {
  const db = readDb();
  const movie = db.movies.find((m) => m.slug === params.slug || m.id === params.slug);
  if (!movie) notFound();

  const reviews = db.reviews.filter((r) => r.movieId === movie.id && r.isApproved);
  return (
    <MovieDetailsClient
      movie={movie}
      initialReviews={reviews}
      allCinemas={db.cinemas.filter((c) => c.isActive)}
      allCities={db.cities.filter((c) => c.isActive)}
    />
  );
}
