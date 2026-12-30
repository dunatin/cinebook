import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";
import { slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const includeAll = req.nextUrl.searchParams.get("all") === "1";
  const db = readDb();
  const cities = db.cities
    .filter((c) => includeAll || c.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  return NextResponse.json({ cities });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  if (!body.name || !body.state) {
    return NextResponse.json({ error: "City name and state are required." }, { status: 400 });
  }
  const slug = slugify(body.name);
  const city = await withDbTransaction((db) => {
    const newCity = {
      id: `city-${slug}`,
      name: String(body.name).trim(),
      slug,
      state: String(body.state).trim(),
      isPopular: Boolean(body.isPopular),
      isActive: true,
      latitude: Number(body.latitude || 10),
      longitude: Number(body.longitude || 76),
      displayOrder: db.cities.length + 1,
    };
    db.cities.push(newCity);
    return newCity;
  });
  return NextResponse.json({ city }, { status: 201 });
}
