import { NextRequest, NextResponse } from "next/server";
import { withDbTransaction } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";

export async function POST(req: NextRequest) {
  const staff = requireRole(["super_admin", "theatre_manager", "verification_staff"]);
  if (!staff) {
    return NextResponse.json(
      { error: "Authorized staff login required to verify tickets." },
      { status: 403 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const rawToken = String(body.token || "").trim();
  const commitCheckIn = body.checkIn !== false;
  if (!rawToken) {
    return NextResponse.json({ status: "invalid", message: "Please provide a QR verification token." }, { status: 400 });
  }

  // Extract token if full URL was scanned
  const token = rawToken.includes("/tickets/")
    ? rawToken.split("/tickets/")[1].split(/[?#]/)[0]
    : rawToken;

  const result = await withDbTransaction((db) => {
    const booking = db.bookings.find((b) => b.verificationToken === token);
    if (!booking) {
      return {
        status: "invalid" as const,
        message: "Invalid verification token. No matching ticket found.",
      };
    }

    if (!canAccessCinema(staff, booking.cinemaId)) {
      return {
        status: "unauthorized" as const,
        message: "This ticket belongs to a cinema outside your assigned venues.",
      };
    }

    const movie = db.movies.find((m) => m.id === booking.movieId);
    const cinema = db.cinemas.find((c) => c.id === booking.cinemaId);
    const screen = db.screens.find((sc) => sc.id === booking.screenId);
    const showtime = db.showtimes.find((s) => s.id === booking.showtimeId);

    const details = {
      bookingCode: booking.bookingCode,
      customerName: booking.customerName,
      movieTitle: movie?.title || "Movie",
      cinemaName: cinema?.name || "Cinema",
      screenName: screen?.name || "Screen",
      startsAt: showtime?.startsAt,
      seatCodes: booking.seatCodes,
      bookingStatus: booking.bookingStatus,
      paymentStatus: booking.paymentStatus,
      finalAmount: booking.finalAmount,
      checkedInAt: booking.checkedInAt,
    };

    if (booking.bookingStatus !== "confirmed" || booking.paymentStatus !== "paid") {
      return {
        status: "invalid" as const,
        message: `Ticket status is ${booking.bookingStatus.toUpperCase()} (${booking.paymentStatus.toUpperCase()}). Entry denied.`,
        details,
      };
    }

    if (booking.checkedInAt) {
      return {
        status: "already_checked_in" as const,
        message: "Ticket has ALREADY been checked in. Duplicate entry prevented.",
        details,
      };
    }

    if (commitCheckIn) {
      booking.checkedInAt = new Date().toISOString();
      booking.checkedInBy = staff.id;
      booking.updatedAt = new Date().toISOString();
      details.checkedInAt = booking.checkedInAt;
    }

    return {
      status: "valid" as const,
      message: commitCheckIn
        ? "Valid ticket! Guest checked in successfully."
        : "Valid ticket ready for check-in.",
      details,
    };
  });

  return NextResponse.json(result);
}
