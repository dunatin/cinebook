import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { dispatchBookingNotifications } from "@/lib/notifications";
import { getCurrentUser } from "@/lib/server-auth";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const user = getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await withDbTransaction(async (db) => {
    const booking = db.bookings.find((b) => b.id === params.id);
    if (!booking) return { status: 404, error: "Booking not found." };

    const isOwner = booking.userId === user.id || booking.customerEmail.toLowerCase() === user.email.toLowerCase();
    if (!isOwner && user.role !== "super_admin") {
      return { status: 403, error: "Forbidden" };
    }
    if (booking.bookingStatus !== "confirmed") {
      return { status: 400, error: "Only confirmed bookings can be cancelled." };
    }
    if (booking.checkedInAt) {
      return { status: 400, error: "Checked-in tickets cannot be cancelled." };
    }

    const showtime = db.showtimes.find((s) => s.id === booking.showtimeId);
    if (showtime && user.role !== "super_admin") {
      const hoursUntil = (new Date(showtime.startsAt).getTime() - Date.now()) / (1000 * 60 * 60);
      if (hoursUntil < db.settings.cancellationWindowHours) {
        return {
          status: 400,
          error: `Cancellations are allowed up to ${db.settings.cancellationWindowHours} hours before showtime.`,
        };
      }
    }

    const refundAmount = Math.round(
      (booking.ticketAmount * db.settings.cancellationRefundPercent) / 100
    );
    booking.bookingStatus = "cancelled";
    booking.paymentStatus = "refunded";
    booking.cancelledAt = new Date().toISOString();
    booking.refundAmount = refundAmount;
    booking.updatedAt = new Date().toISOString();

    // Release seats so others can book them
    db.bookedSeats = db.bookedSeats.filter((bs) => bs.bookingId !== booking.id);
    await dispatchBookingNotifications(db, booking, "cancelled");

    return { status: 200, booking };
  });

  if (result.status !== 200) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
