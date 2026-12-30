import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";
import { slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const cityId = req.nextUrl.searchParams.get("cityId");
  const category = req.nextUrl.searchParams.get("category");
  const db = readDb();
  let events = db.events.filter((e) => e.isActive);
  if (cityId) events = events.filter((e) => e.cityId === cityId);
  if (category && category !== "All") events = events.filter((e) => e.category === category);
  return NextResponse.json({
    events: events.map((e) => ({
      ...e,
      cityName: db.cities.find((c) => c.id === e.cityId)?.name || "",
      availableTickets: Math.max(0, e.totalTickets - e.soldTickets),
    })),
  });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.title || !body.cityId || !body.venue) {
    return NextResponse.json({ error: "Title, city, and venue required." }, { status: 400 });
  }
  const event = await withDbTransaction((db) => {
    const id = generateId("evt");
    const e = {
      id,
      slug: `${slugify(body.title)}-${id.slice(-4)}`,
      title: String(body.title).trim(),
      category: (["Music", "Comedy", "Theatre", "Festivals", "Special Screenings"].includes(body.category)
        ? body.category
        : "Music") as "Music" | "Comedy" | "Theatre" | "Festivals" | "Special Screenings",
      cityId: String(body.cityId),
      venue: String(body.venue).trim(),
      address: String(body.address || body.venue).trim(),
      description: String(body.description || "").trim(),
      imageUrl: String(body.imageUrl || "/images/poster-starlight-rhapsody.svg"),
      eventDate: String(body.eventDate || new Date(Date.now() + 7 * 86400000).toISOString()),
      price: Number(body.price || 499),
      totalTickets: Number(body.totalTickets || 200),
      soldTickets: 0,
      isActive: true,
    };
    db.events.unshift(e);
    return e;
  });
  return NextResponse.json({ event }, { status: 201 });
}
