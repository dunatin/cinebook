import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { canAccessCinema, requireRole } from "@/lib/server-auth";
import { getIntegrationModes } from "@/lib/supabase";
import { csvEscape } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const user = requireRole(["super_admin", "theatre_manager"]);
  if (!user) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = readDb();
  const scope = req.nextUrl.searchParams.get("scope");
  const format = req.nextUrl.searchParams.get("format");

  const visibleBookings =
    user.role === "super_admin" && scope !== "cinema"
      ? db.bookings
      : db.bookings.filter((b) => canAccessCinema(user, b.cinemaId));

  const confirmedBookings = visibleBookings.filter((b) => b.bookingStatus === "confirmed");

  if (format === "csv") {
    const header = [
      "BookingCode",
      "CustomerName",
      "CustomerEmail",
      "City",
      "Cinema",
      "Movie",
      "Seats",
      "FinalAmount",
      "PaymentStatus",
      "BookingStatus",
      "CreatedAt",
    ].join(",");
    const rows = visibleBookings.map((b) => {
      const city = db.cities.find((c) => c.id === b.cityId)?.name || "";
      const cinema = db.cinemas.find((c) => c.id === b.cinemaId)?.name || "";
      const movie = db.movies.find((m) => m.id === b.movieId)?.title || "";
      return [
        b.bookingCode,
        b.customerName,
        b.customerEmail,
        city,
        cinema,
        movie,
        b.seatCodes.join(" "),
        b.finalAmount,
        b.paymentStatus,
        b.bookingStatus,
        b.createdAt,
      ]
        .map(csvEscape)
        .join(",");
    });
    return new NextResponse([header, ...rows].join("\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cinebook-bookings-report.csv"',
      },
    });
  }

  const totalRevenue = confirmedBookings.reduce((sum, b) => sum + b.finalAmount, 0);
  const totalTicketsSold = confirmedBookings.reduce((sum, b) => sum + b.seatCodes.length, 0);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todaysBookings = confirmedBookings.filter((b) => b.createdAt.slice(0, 10) === todayStr).length;

  // City-wise revenue
  const cityRevenueMap = new Map<string, { city: string; revenue: number; bookings: number }>();
  for (const b of confirmedBookings) {
    const cityName = db.cities.find((c) => c.id === b.cityId)?.name || b.cityId;
    const entry = cityRevenueMap.get(cityName) || { city: cityName, revenue: 0, bookings: 0 };
    entry.revenue += b.finalAmount;
    entry.bookings += 1;
    cityRevenueMap.set(cityName, entry);
  }

  // Movie popularity
  const movieMap = new Map<string, { movie: string; revenue: number; tickets: number }>();
  for (const b of confirmedBookings) {
    const title = db.movies.find((m) => m.id === b.movieId)?.title || "Movie";
    const entry = movieMap.get(title) || { movie: title, revenue: 0, tickets: 0 };
    entry.revenue += b.finalAmount;
    entry.tickets += b.seatCodes.length;
    movieMap.set(title, entry);
  }

  // Daily trend (last 7 days)
  const dailyMap = new Map<string, { date: string; revenue: number; bookings: number }>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(5, 10);
    dailyMap.set(d.toISOString().slice(0, 10), { date: key, revenue: 0, bookings: 0 });
  }
  for (const b of confirmedBookings) {
    const key = b.createdAt.slice(0, 10);
    const entry = dailyMap.get(key);
    if (entry) {
      entry.revenue += b.finalAmount;
      entry.bookings += 1;
    }
  }

  return NextResponse.json({
    kpis: {
      totalRevenue,
      totalBookings: visibleBookings.length,
      confirmedBookings: confirmedBookings.length,
      totalCustomers: db.users.filter((u) => u.role === "customer").length,
      totalMovies: db.movies.length,
      totalCinemas:
        user.role === "super_admin" ? db.cinemas.length : user.assignedCinemaIds.length,
      totalTicketsSold,
      todaysBookings,
    },
    cityRevenue: Array.from(cityRevenueMap.values()).sort((a, b) => b.revenue - a.revenue),
    moviePopularity: Array.from(movieMap.values()).sort((a, b) => b.tickets - a.tickets),
    dailyTrend: Array.from(dailyMap.values()),
    integrations: getIntegrationModes(),
  });
}
