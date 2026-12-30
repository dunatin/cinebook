import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const item = await withDbTransaction((db) => {
    const f = db.foodItems.find((x) => x.id === params.id);
    if (!f) return null;
    if (body.name !== undefined) f.name = String(body.name);
    if (body.price !== undefined) f.price = Number(body.price);
    if (body.description !== undefined) f.description = String(body.description);
    if (body.isAvailable !== undefined) f.isAvailable = Boolean(body.isAvailable);
    return f;
  });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ item });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await withDbTransaction((db) => {
    db.foodItems = db.foodItems.filter((f) => f.id !== params.id);
  });
  return NextResponse.json({ ok: true });
}
