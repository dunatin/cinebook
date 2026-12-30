import { readDb } from "@/lib/db";
import CinemasClient from "@/components/CinemasClient";

export const dynamic = "force-dynamic";

export default function CinemasPage() {
  const db = readDb();
  return (
    <CinemasClient
      cinemas={db.cinemas.filter((c) => c.isActive)}
      cities={db.cities.filter((c) => c.isActive)}
      screens={db.screens.filter((s) => s.isActive)}
    />
  );
}
