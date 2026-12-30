import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { getCurrentUser } from "@/lib/server-auth";

export async function GET() {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ favorites: [] });
  const db = readDb();
  return NextResponse.json({
    favorites: db.favorites.filter((f) => f.userId === user.id),
  });
}

export async function POST(req: NextRequest) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please log in to save favourites." }, { status: 401 });
  const { itemType, itemId } = await req.json();
  if (!["movie", "cinema"].includes(itemType) || !itemId) {
    return NextResponse.json({ error: "Invalid favorite item." }, { status: 400 });
  }
  const result = await withDbTransaction((db) => {
    const idx = db.favorites.findIndex(
      (f) => f.userId === user.id && f.itemType === itemType && f.itemId === itemId
    );
    if (idx !== -1) {
      db.favorites.splice(idx, 1);
      return { saved: false };
    }
    db.favorites.push({
      id: generateId("fav"),
      userId: user.id,
      itemType,
      itemId,
      createdAt: new Date().toISOString(),
    });
    return { saved: true };
  });
  return NextResponse.json(result);
}
