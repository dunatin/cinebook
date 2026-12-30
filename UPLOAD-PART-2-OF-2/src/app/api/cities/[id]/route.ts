import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const updated = await withDbTransaction((db) => {
    const city = db.cities.find((c) => c.id === params.id);
    if (!city) return null;
    if (body.name !== undefined) city.name = String(body.name).trim();
    if (body.state !== undefined) city.state = String(body.state).trim();
    if (body.isPopular !== undefined) city.isPopular = Boolean(body.isPopular);
    if (body.isActive !== undefined) city.isActive = Boolean(body.isActive);
    return city;
  });
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ city: updated });
}
