import { NextRequest, NextResponse } from "next/server";
import { generateId, readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  const cityId = req.nextUrl.searchParams.get("cityId");
  const all = req.nextUrl.searchParams.get("all") === "1";
  const db = readDb();
  const coupons = db.coupons.filter(
    (c) =>
      (all || c.isActive) &&
      (!cityId || c.cityIds.length === 0 || c.cityIds.includes(cityId))
  );
  return NextResponse.json({ coupons });
}

export async function POST(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.code || !body.discountValue) {
    return NextResponse.json({ error: "Code and discountValue required." }, { status: 400 });
  }
  const created = await withDbTransaction((db) => {
    const c = {
      id: generateId("cpn"),
      code: String(body.code).toUpperCase().trim(),
      title: String(body.title || body.code).trim(),
      description: String(body.description || "").trim(),
      discountType: (body.discountType === "percentage" ? "percentage" : "fixed") as "percentage" | "fixed",
      discountValue: Number(body.discountValue),
      minBookingAmount: Number(body.minBookingAmount || 0),
      maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : undefined,
      cityIds: Array.isArray(body.cityIds) ? body.cityIds : [],
      usageLimit: Number(body.usageLimit || 1000),
      usedCount: 0,
      expiresAt: String(body.expiresAt || "2027-12-31T23:59:59.000Z"),
      isActive: true,
    };
    db.coupons.unshift(c);
    return c;
  });
  return NextResponse.json({ coupon: created }, { status: 201 });
}
