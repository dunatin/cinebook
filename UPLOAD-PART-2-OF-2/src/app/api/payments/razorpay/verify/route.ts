import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateSeatSessionKey, verifyRazorpaySignature } from "@/lib/auth";
import { generateId, withDbTransaction } from "@/lib/db";
import { dispatchBookingNotifications } from "@/lib/notifications";

const verifySchema = z.object({
  bookingId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  simulateFailure: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const sessionKey = getOrCreateSeatSessionKey();
  const body = await req.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
  }

  const data = parsed.data;
  const result = await withDbTransaction(async (db) => {
    const booking = db.bookings.find(
      (b) => b.id === data.bookingId && b.razorpayOrderId === data.razorpayOrderId
    );
    if (!booking) return { status: 404, error: "Pending booking not found." };

    if (booking.bookingStatus === "confirmed" && booking.paymentStatus === "paid") {
      return { status: 200, booking, alreadyConfirmed: true };
    }

    if (data.simulateFailure) {
      booking.paymentStatus = "failed";
      booking.bookingStatus = "cancelled";
      booking.updatedAt = new Date().toISOString();
      db.seatLocks = db.seatLocks.filter(
        (l) => !(l.showtimeId === booking.showtimeId && l.sessionKey === sessionKey)
      );
      await dispatchBookingNotifications(db, booking, "failed");
      return { status: 402, error: "Payment was declined/cancelled. Seats have been released." };
    }

    // Verify HMAC-SHA256 Razorpay signature
    const validSig = verifyRazorpaySignature(
      data.razorpayOrderId,
      data.razorpayPaymentId,
      data.razorpaySignature
    );
    if (!validSig) {
      return { status: 400, error: "Payment signature verification failed." };
    }

    // Check seat lock / double-booking race condition
    const alreadyBooked = db.bookedSeats.filter(
      (bs) => bs.showtimeId === booking.showtimeId && booking.seatCodes.includes(bs.seatCode)
    );
    if (alreadyBooked.length > 0) {
      booking.paymentStatus = "refunded";
      booking.bookingStatus = "cancelled";
      booking.refundAmount = booking.finalAmount;
      booking.updatedAt = new Date().toISOString();
      return {
        status: 409,
        error: "One or more seats were taken moments ago. Full refund has been flagged.",
      };
    }

    // Atomically commit booked seats
    for (const seatDetail of booking.seatDetails) {
      db.bookedSeats.push({
        id: generateId("bs"),
        showtimeId: booking.showtimeId,
        bookingId: booking.id,
        seatCode: seatDetail.code,
        price: seatDetail.price,
        status: "confirmed",
      });
    }

    // Remove temporary seat locks
    db.seatLocks = db.seatLocks.filter(
      (l) => !(l.showtimeId === booking.showtimeId && booking.seatCodes.includes(l.seatCode))
    );

    // Increment coupon usage
    if (booking.couponCode) {
      const coupon = db.coupons.find(
        (c) => c.code.toUpperCase() === booking.couponCode!.toUpperCase()
      );
      if (coupon) coupon.usedCount += 1;
    }

    booking.razorpayPaymentId = data.razorpayPaymentId;
    booking.razorpaySignature = data.razorpaySignature;
    booking.paymentStatus = "paid";
    booking.bookingStatus = "confirmed";
    booking.updatedAt = new Date().toISOString();

    const notifications = await dispatchBookingNotifications(db, booking, "confirmed");
    return { status: 200, booking, notifications };
  });

  if (result.status !== 200) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result);
}
