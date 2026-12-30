import type { Booking, Cinema, City, DatabaseSchema, Movie, NotificationLog, Screen, Showtime } from "./types";
import { formatCurrency, formatShortDate, formatShowtime } from "./utils";
import { generateId } from "./db";

interface TicketContext {
  booking: Booking;
  movie: Movie;
  cinema: Cinema;
  city: City;
  screen: Screen;
  showtime: Showtime;
}

function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

export function buildBookingEmailHtml(ctx: TicketContext): string {
  const ticketUrl = `${getAppUrl()}/tickets/${ctx.booking.verificationToken}`;
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>CINEBOOK Ticket Confirmation</title></head>
<body style="margin:0;padding:0;background:#080B14;font-family:Inter,Segoe UI,Arial,sans-serif;color:#FFFFFF;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#080B14;padding:32px 16px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#111827;border-radius:20px;border:1px solid #1f2937;overflow:hidden;">
        <tr>
          <td style="background:linear-gradient(135deg,#F84464,#9333EA);padding:24px 32px;">
            <div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#fff;">CINEBOOK</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.85);margin-top:4px;">Your Movie. Your Seat. Your Experience.</div>
          </td>
        </tr>
        <tr>
          <td style="padding:32px;">
            <h1 style="margin:0 0 8px;font-size:24px;color:#fff;">Booking Confirmed! 🎬</h1>
            <p style="margin:0 0 24px;color:#A0AEC0;font-size:14px;">Hello ${ctx.booking.customerName}, your tickets are ready. Present your digital QR code at the cinema entrance.</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#182235;border-radius:16px;padding:20px;border:1px solid rgba(255,255,255,0.08);">
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Booking ID</td><td style="padding:6px 0;color:#F84464;font-weight:700;text-align:right;">${ctx.booking.bookingCode}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Movie</td><td style="padding:6px 0;color:#fff;font-weight:600;text-align:right;">${ctx.movie.title}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">City</td><td style="padding:6px 0;color:#fff;text-align:right;">${ctx.city.name}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Theatre</td><td style="padding:6px 0;color:#fff;text-align:right;">${ctx.cinema.name}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Screen</td><td style="padding:6px 0;color:#fff;text-align:right;">${ctx.screen.name}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Date & Time</td><td style="padding:6px 0;color:#fff;text-align:right;">${formatShortDate(ctx.showtime.startsAt)} • ${formatShowtime(ctx.showtime.startsAt)}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Seats</td><td style="padding:6px 0;color:#22C55E;font-weight:700;text-align:right;">${ctx.booking.seatCodes.join(", ")}</td></tr>
              <tr><td style="padding:6px 0;color:#A0AEC0;font-size:13px;">Total Paid</td><td style="padding:6px 0;color:#fff;font-weight:700;text-align:right;">${formatCurrency(ctx.booking.finalAmount)} (${ctx.booking.paymentStatus.toUpperCase()})</td></tr>
            </table>
            <div style="text-align:center;margin-top:28px;">
              <a href="${ticketUrl}" style="display:inline-block;background:#F84464;color:#fff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700;font-size:14px;">Open Digital Ticket & QR Code</a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 32px;background:#0d1322;color:#64748B;font-size:11px;text-align:center;">
            This ticket link contains a secure verification token. Do not share publicly.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function buildWhatsAppMessage(ctx: TicketContext): string {
  const ticketUrl = `${getAppUrl()}/tickets/${ctx.booking.verificationToken}`;
  return [
    "🎬 CINEBOOK – BOOKING CONFIRMED!",
    "",
    `Hello ${ctx.booking.customerName}!`,
    "",
    "Your movie tickets have been successfully booked.",
    "",
    `🎥 Movie: ${ctx.movie.title}`,
    `📍 City: ${ctx.city.name}`,
    `🏢 Theatre: ${ctx.cinema.name}`,
    `🖥 Screen: ${ctx.screen.name}`,
    `📅 Date: ${formatShortDate(ctx.showtime.startsAt)}`,
    `⏰ Showtime: ${formatShowtime(ctx.showtime.startsAt)}`,
    `💺 Seats: ${ctx.booking.seatCodes.join(", ")}`,
    `🎟 Booking ID: ${ctx.booking.bookingCode}`,
    `💰 Amount: ₹${ctx.booking.finalAmount}`,
    "",
    `Your digital ticket is ready: ${ticketUrl}`,
    "",
    "Thank you for choosing CINEBOOK ❤️",
  ].join("\n");
}

export async function dispatchBookingNotifications(
  db: DatabaseSchema,
  booking: Booking,
  event: "confirmed" | "cancelled" | "failed" = "confirmed"
): Promise<NotificationLog[]> {
  const movie = db.movies.find((m) => m.id === booking.movieId);
  const cinema = db.cinemas.find((c) => c.id === booking.cinemaId);
  const city = db.cities.find((c) => c.id === booking.cityId);
  const screen = db.screens.find((s) => s.id === booking.screenId);
  const showtime = db.showtimes.find((s) => s.id === booking.showtimeId);
  if (!movie || !cinema || !city || !screen || !showtime) return [];

  const ctx: TicketContext = { booking, movie, cinema, city, screen, showtime };
  const logs: NotificationLog[] = [];
  const now = new Date().toISOString();

  // 1. Email via Resend API (or clearly labelled dev mock mode)
  const emailSubject =
    event === "confirmed"
      ? "CINEBOOK – Your Movie Tickets Are Confirmed!"
      : event === "cancelled"
      ? `CINEBOOK – Booking ${booking.bookingCode} Cancelled & Refund Initiated`
      : `CINEBOOK – Payment Failed for ${booking.bookingCode}`;

  const emailLog: NotificationLog = {
    id: generateId("notif"),
    bookingId: booking.id,
    userId: booking.userId,
    channel: "email",
    recipient: booking.customerEmail,
    subject: emailSubject,
    messagePreview:
      event === "confirmed"
        ? `${movie.title} • ${cinema.name} • Seats ${booking.seatCodes.join(", ")}`
        : event === "cancelled"
        ? `Cancelled booking ${booking.bookingCode}. Refund: ₹${booking.refundAmount ?? 0}.`
        : `Payment unsuccessful for ${booking.bookingCode}.`,
    status: "queued",
    attempts: 1,
    createdAt: now,
    updatedAt: now,
  };

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || "CINEBOOK <tickets@cinebook.example>",
          to: [booking.customerEmail],
          subject: emailSubject,
          html: buildBookingEmailHtml(ctx),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        emailLog.status = "sent";
        emailLog.providerMessageId = data.id;
      } else {
        emailLog.status = "failed";
        emailLog.errorMessage = `Resend HTTP ${res.status}`;
      }
    } catch (err) {
      emailLog.status = "failed";
      emailLog.errorMessage = err instanceof Error ? err.message : "Email dispatch failed";
    }
  } else {
    emailLog.status = "mocked";
    emailLog.providerMessageId = `dev_mock_email_${Date.now()}`;
  }
  db.notifications.unshift(emailLog);
  logs.push(emailLog);

  // 2. WhatsApp via Meta WhatsApp Cloud API (if opted in and phone exists)
  if (event === "confirmed" && booking.whatsappOptIn && booking.customerPhone) {
    const waMessage = buildWhatsAppMessage(ctx);
    const waLog: NotificationLog = {
      id: generateId("notif"),
      bookingId: booking.id,
      userId: booking.userId,
      channel: "whatsapp",
      recipient: booking.customerPhone,
      messagePreview: waMessage.slice(0, 140),
      status: "queued",
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    };

    if (process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
      try {
        const phoneDigits = booking.customerPhone.replace(/\D/g, "");
        const res = await fetch(
          `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_API_TOKEN}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: phoneDigits,
              type: "text",
              text: { body: waMessage },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          waLog.status = "sent";
          waLog.providerMessageId = data?.messages?.[0]?.id;
        } else {
          waLog.status = "failed";
          waLog.errorMessage = `WhatsApp Cloud API HTTP ${res.status}`;
        }
      } catch (err) {
        waLog.status = "failed";
        waLog.errorMessage = err instanceof Error ? err.message : "WhatsApp dispatch failed";
      }
    } else {
      waLog.status = "mocked";
      waLog.providerMessageId = `dev_mock_wa_${Date.now()}`;
    }
    db.notifications.unshift(waLog);
    logs.push(waLog);
  }

  return logs;
}
