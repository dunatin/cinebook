import { readDb } from "@/lib/db";
import HomeClient from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();
  return (
    <HomeClient
      movies={db.movies}
      cinemas={db.cinemas.filter((c) => c.isActive)}
      coupons={db.coupons.filter((c) => c.isActive)}
      events={db.events.filter((e) => e.isActive)}
      reviews={db.reviews.filter((r) => r.isApproved)}
    />
  );
}
