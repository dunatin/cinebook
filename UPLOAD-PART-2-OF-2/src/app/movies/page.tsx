import { readDb } from "@/lib/db";
import MoviesClient from "@/components/MoviesClient";

export const dynamic = "force-dynamic";

export default function MoviesPage({ searchParams }: { searchParams: { status?: string } }) {
  const db = readDb();
  return <MoviesClient movies={db.movies} initialStatus={searchParams.status} />;
}
