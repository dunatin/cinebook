import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { evaluateCoupon } from "@/lib/pricing";
import { getCurrentUser } from "@/lib/server-auth";

export async function POST(req: NextRequest) {
  const user = getCurrentUser();
  const body = await req.json().catch(() => ({}));
  const code = String(body.code || "").toUpperCase().trim();
  const subtotal = Number(body.subtotal || 0);
  const cityId = String(body.cityId || "city-kochi");

  const db = readDb();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === code);
  const res = evaluateCoupon(coupon, subtotal, cityId, user?.id);
  return NextResponse.json({ ...res, code });
}
