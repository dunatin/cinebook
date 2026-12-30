import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const coupon = await withDbTransaction((db) => {
    const c = db.coupons.find((x) => x.id === params.id);
    if (!c) return null;
    if (body.isActive !== undefined) c.isActive = Boolean(body.isActive);
    if (body.title !== undefined) c.title = String(body.title);
    if (body.discountValue !== undefined) c.discountValue = Number(body.discountValue);
    return c;
  });
  if (!coupon) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ coupon });
}
