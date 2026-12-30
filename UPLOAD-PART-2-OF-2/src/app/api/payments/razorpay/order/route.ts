import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateSecureToken, getOrCreateSeatSessionKey, signRazorpayOrder } from "@/lib/auth";
import { generateBookingCode, generateId, withDbTransaction } from "@/lib/db";
import { calculateBookingTotals } from "@/lib/pricing";
import { getCurrentUser } from "@/lib/server-auth";

const orderSchema = z.object({
  showtimeId: z.string().min(1),
  seatCodes: z.array(z.string().min(1)).min(1).max(10),
  foodSelections: z
    .array(z.object({ foodId: z.string(), quantity: z.number().int().min(0).max(20) }))
    .default([]),
  couponCode: z.string().optional(),
  customerName: z.string().min(2).max(100),
  customerEmail: z.string().email(),
  customerPhone: z.string().max(24).optional(),
  whatsappOptIn: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const sessionKey = getOrCreateSeatSessionKey();
  const user = getCurrentUser();
  const body = await req.json();
  const parsed = orderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please complete all required checkout fields.", issues: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const uniqueSeats = Array.from(new Set(data.seatCodes.map((s) => s.toUpperCase().trim())));

  const result = await withDbTransaction((db) => {
    const showtime = db.showtimes.find((s) => s.id === data.showtimeId && s.isActive);
    if (!showtime) return { status: 404, error: "Showtime not found." };
    const cinema = db.cinemas.find((c) => c.id === showtime.cinemaId);
    const city = cinema ? db.cities.find((ct) => ct.id === cinema.cityId) : undefined;
    const screen = db.screens.find((sc) => sc.id === showtime.screenId);
    if (!cinema || !city || !screen) return { status: 404, error: "Venue configuration missing." };

    const now = Date.now();

    // Ensure seats are not already booked
    const bookedConflict = db.bookedSeats.filter(
      (b) => b.showtimeId === showtime.id && uniqueSeats.includes(b.seatCode)
    );
    if (bookedConflict.length > 0) {
      return {
        status: 409,
        error: `Seats already booked: ${bookedConflict.map((b) => b.seatCode).join(", ")}`,
      };
    }

    // Ensure seats are not locked by another session
    const otherLocks = db.seatLocks.filter(
      (l) =>
        l.showtimeId === showtime.id &&
        uniqueSeats.includes(l.seatCode) &&
        l.sessionKey !== sessionKey &&
        new Date(l.expiresAt).getTime() > now
    );
    if (otherLocks.length > 0) {
      return {
        status: 409,
        error: `Seats held by another guest: ${otherLocks.map((l) => l.seatCode).join(", ")}`,
      };
    }

    // Server-side authoritative pricing
    const totals = calculateBookingTotals(
      db,
      showtime,
      screen,
      uniqueSeats,
      data.foodSelections,
      city.id,
      data.couponCode,
      user?.id
    );
    if (!totals.ok) return { status: 400, error: totals.error || "Pricing calculation failed." };

    const lockExpiresAt = new Date(now + db.settings.seatLockSeconds * 1000).toISOString();

    // Refresh locks for this session during payment
    db.seatLocks = db.seatLocks.filter(
      (l) => !(l.showtimeId === showtime.id && l.sessionKey === sessionKey)
    );
    for (const code of uniqueSeats) {
      db.seatLocks.push({
        id: generateId("lck"),
        showtimeId: showtime.id,
        seatCode: code,
        userId: user?.id,
        sessionKey,
        expiresAt: lockExpiresAt,
      });
    }

    const razorpayOrderId = `order_${generateSecureToken(10).replace(/[^a-zA-Z0-9]/g, "").slice(0, 14)}`;
    const bookingId = generateId("bkg");
    const booking = {
      id: bookingId,
      bookingCode: generateBookingCode(city.slug),
      userId: user?.id,
      showtimeId: showtime.id,
      cityId: city.id,
      cinemaId: cinema.id,
      movieId: showtime.movieId,
      screenId: screen.id,
      seatCodes: uniqueSeats,
      seatDetails: totals.seatDetails,
      foodItems: totals.foodItems,
      ticketAmount: totals.ticketAmount,
      foodAmount: totals.foodAmount,
      convenienceFee: totals.convenienceFee,
      taxAmount: totals.taxAmount,
      discountAmount: totals.discountAmount,
      finalAmount: totals.finalAmount,
      couponCode: totals.appliedCoupon?.code,
      paymentStatus: "pending" as const,
      bookingStatus: "pending" as const,
      razorpayOrderId,
      verificationToken: `tk_${generateSecureToken(18)}`,
      customerName: data.customerName.trim(),
      customerEmail: data.customerEmail.toLowerCase().trim(),
      customerPhone: data.customerPhone?.trim(),
      whatsappOptIn: Boolean(data.whatsappOptIn && data.customerPhone?.trim()),
      lockExpiresAt,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.bookings.unshift(booking);

    const sandboxPaymentId = `pay_sbx_${generateSecureToken(8).replace(/[^a-zA-Z0-9]/g, "").slice(0, 12)}`;
    const sandboxSignature = signRazorpayOrder(razorpayOrderId, sandboxPaymentId);

    return {
      status: 201,
      booking,
      razorpayOrderId,
      amountPaise: booking.finalAmount * 100,
      currency: "INR",
      mode: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ? "live" : "sandbox-sim",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_cinebook_demo",
      // Only exposed in sandbox simulation mode so our client test modal can submit a real server-verified HMAC signature
      ...(process.env.RAZORPAY_KEY_SECRET
        ? {}
        : { sandboxPayload: { paymentId: sandboxPaymentId, signature: sandboxSignature } }),
    };
  });

  if (result.status !== 201) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json(result, { status: 201 });
}
