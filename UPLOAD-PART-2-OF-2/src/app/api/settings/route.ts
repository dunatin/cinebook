import { NextRequest, NextResponse } from "next/server";
import { readDb, withDbTransaction } from "@/lib/db";
import { requireRole } from "@/lib/server-auth";

export async function GET() {
  const db = readDb();
  return NextResponse.json({ settings: db.settings });
}

export async function PATCH(req: NextRequest) {
  const admin = requireRole(["super_admin"]);
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  const settings = await withDbTransaction((db) => {
    Object.assign(db.settings, {
      ...(body.brandName !== undefined && { brandName: String(body.brandName) }),
      ...(body.tagline !== undefined && { tagline: String(body.tagline) }),
      ...(body.supportEmail !== undefined && { supportEmail: String(body.supportEmail) }),
      ...(body.supportPhone !== undefined && { supportPhone: String(body.supportPhone) }),
      ...(body.convenienceFeePercent !== undefined && { convenienceFeePercent: Number(body.convenienceFeePercent) }),
      ...(body.gstPercent !== undefined && { gstPercent: Number(body.gstPercent) }),
      ...(body.seatLockSeconds !== undefined && { seatLockSeconds: Number(body.seatLockSeconds) }),
      ...(body.maxSeatsPerBooking !== undefined && { maxSeatsPerBooking: Number(body.maxSeatsPerBooking) }),
      ...(body.cancellationWindowHours !== undefined && { cancellationWindowHours: Number(body.cancellationWindowHours) }),
      ...(body.cancellationRefundPercent !== undefined && { cancellationRefundPercent: Number(body.cancellationRefundPercent) }),
      ...(body.heroNotice !== undefined && { heroNotice: String(body.heroNotice) }),
    });
    return db.settings;
  });
  return NextResponse.json({ settings });
}
