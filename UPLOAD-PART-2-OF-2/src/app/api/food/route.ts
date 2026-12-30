import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  const cinemaId = req.nextUrl.searchParams.get("cinemaId");
  const all = req.nextUrl.searchParams.get("all") === "1";
  const db = readDb();
  const items = db.foodItems.filter(
    (f) => (all || f.isAvailable) && (!cinemaId || f.cinemaId === null || f.cinemaId === cinemaId)
  );
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.name || body.price === undefined) {
    return NextResponse.json({ error: "Name and price required." }, { status: 400 });
  }
  const item = await withDbTransaction((db) => {
    const f = {
      id: generateId("food"),
      cinemaId: body.cinemaId || null,
      name: String(body.name).trim(),
      category: (["Popcorn", "Snacks", "Beverages", "Combos"].includes(body.category)
        ? body.category
        : "Snacks") as "Popcorn" | "Snacks" | "Beverages" | "Combos",
      description: String(body.description || "").trim(),
      price: Number(body.price),
      isVeg: body.isVeg !== false,
      isAvailable: true,
      accentColor: String(body.accentColor || "#F84464"),
    };
    db.foodItems.push(f);
    return f;
  });
  return NextResponse.json({ item }, { status: 201 });
}
