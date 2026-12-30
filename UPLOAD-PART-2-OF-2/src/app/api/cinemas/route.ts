import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";
import { countScreenSeats, slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const cityId = sp.get("cityId");
  const facility = sp.get("facility");
  const q = sp.get("q")?.toLowerCase().trim();
  const sort = sp.get("sort") || "popularity";

  const db = readDb();
  let cinemas = db.cinemas.filter((c) => c.isActive || sp.get("all") === "1");
  if (cityId) cinemas = cinemas.filter((c) => c.cityId === cityId);
  if (facility) cinemas = cinemas.filter((c) => c.facilities.includes(facility));
  if (q) {
    cinemas = cinemas.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.facilities.some((f) => f.toLowerCase().includes(q))
    );
  }
  if (sort === "name") cinemas.sort((a, b) => a.name.localeCompare(b.name));
  else cinemas.sort((a, b) => b.popularityScore - a.popularityScore);

  const enriched = cinemas.map((c) => {
    const screens = db.screens.filter((s) => s.cinemaId === c.id && s.isActive);
    const city = db.cities.find((ct) => ct.id === c.cityId);
    const showCount = db.showtimes.filter((sh) => sh.cinemaId === c.id && sh.isActive).length;
    return {
      ...c,
      cityName: city?.name || "",
      screenCount: screens.length,
      showCount,
    };
  });

  return NextResponse.json({ cinemas: enriched });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.name || !body.cityId || !body.address) {
    return NextResponse.json({ error: "Name, city, and address are required." }, { status: 400 });
  }

  const created = await withDbTransaction((db) => {
    const city = db.cities.find((c) => c.id === body.cityId);
    const id = generateId("cin");
    const cinema = {
      id,
      slug: `${slugify(body.name)}-${id.slice(-4)}`,
      name: String(body.name).trim(),
      cityId: String(body.cityId),
      address: String(body.address).trim(),
      landmark: body.landmark ? String(body.landmark).trim() : undefined,
      state: city?.state || String(body.state || "Kerala"),
      latitude: Number(body.latitude || city?.latitude || 9.9312),
      longitude: Number(body.longitude || city?.longitude || 76.2673),
      contactPhone: String(body.contactPhone || "+91 484 000 0000"),
      contactEmail: String(body.contactEmail || "venue@cinebook.example"),
      imageUrl: String(body.imageUrl || "/images/cinema-luxury.jpg"),
      facilities: Array.isArray(body.facilities)
        ? body.facilities
        : String(body.facilities || "Dolby Atmos,M-Ticket,Parking")
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean),
      popularityScore: Number(body.popularityScore || 80),
      isDemoVenue: Boolean(body.isDemoVenue ?? true),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.cinemas.push(cinema);

    // Create default configurable Screen 1
    const defaultRows = [
      { row: "A", category: "regular" as const, leftSeats: 2, centerSeats: 6, rightSeats: 2 },
      { row: "B", category: "regular" as const, leftSeats: 2, centerSeats: 6, rightSeats: 2 },
      { row: "C", category: "premium" as const, leftSeats: 3, centerSeats: 6, rightSeats: 3 },
      { row: "D", category: "premium" as const, leftSeats: 3, centerSeats: 6, rightSeats: 3 },
      { row: "E", category: "recliner" as const, leftSeats: 2, centerSeats: 6, rightSeats: 2 },
    ];
    db.screens.push({
      id: `scr-${id}-1`,
      cinemaId: id,
      name: "SCREEN 1",
      format: "4K Laser / Dolby Atmos",
      turnaroundMinutes: 20,
      rows: defaultRows,
      totalSeats: countScreenSeats(defaultRows),
      isActive: true,
    });
    return cinema;
  });

  return NextResponse.json({ cinema: created }, { status: 201 });
}
