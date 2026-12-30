import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { dispatchBookingNotifications } from "@/lib/notifications";
import { getCurrentUser } from "@/lib/server-auth";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await withDbTransaction(async (db) => {
    const booking = db.bookings.find((b) => b.id === params.id);
    if (!booking) return { status: 404, error: "Not found" };
    const isOwner = booking.userId === user.id || booking.customerEmail.toLowerCase() === user.email.toLowerCase();
    if (!isOwner && user.role !== "super_admin") return { status: 403, error: "Forbidden" };
    const notifications = await dispatchBookingNotifications(db, booking, "confirmed");
    return { status: 200, notifications };
  });

  if (result.status !== 200) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json(result);
}
