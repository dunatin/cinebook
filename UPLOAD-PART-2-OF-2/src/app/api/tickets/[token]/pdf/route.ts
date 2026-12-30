import { NextRequest, NextResponse } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { readDb } from "@/lib/db";
import { formatShortDate, formatShowtime } from "@/lib/utils";

export async function GET(_req: NextRequest, { params }: { params: { token: string } }) {
  const db = readDb();
  const booking = db.bookings.find((b) => b.verificationToken === params.token);
  if (!booking) return NextResponse.json({ error: "Ticket not found." }, { status: 404 });

  const movie = db.movies.find((m) => m.id === booking.movieId);
  const cinema = db.cinemas.find((c) => c.id === booking.cinemaId);
  const city = db.cities.find((ct) => ct.id === booking.cityId);
  const screen = db.screens.find((sc) => sc.id === booking.screenId);
  const showtime = db.showtimes.find((s) => s.id === booking.showtimeId);

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([420, 640]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Dark cinema background
  page.drawRectangle({ x: 0, y: 0, width: 420, height: 640, color: rgb(0.03, 0.043, 0.08) });
  // Header accent bar
  page.drawRectangle({ x: 0, y: 555, width: 420, height: 85, color: rgb(0.97, 0.266, 0.392) });

  page.drawText("CINEBOOK", { x: 28, y: 600, size: 26, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("Your Movie. Your Seat. Your Experience.", {
    x: 28,
    y: 578,
    size: 10,
    font: fontRegular,
    color: rgb(1, 0.92, 0.94),
  });
  page.drawText(booking.bookingStatus.toUpperCase(), {
    x: 318,
    y: 600,
    size: 11,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  // Main card
  page.drawRectangle({ x: 24, y: 24, width: 372, height: 506, color: rgb(0.094, 0.133, 0.208) });

  const drawRow = (label: string, value: string, y: number, highlight = false) => {
    page.drawText(label, { x: 42, y, size: 9, font: fontRegular, color: rgb(0.62, 0.68, 0.75) });
    page.drawText(value.slice(0, 42), {
      x: 42,
      y: y - 16,
      size: 12,
      font: fontBold,
      color: highlight ? rgb(0.97, 0.266, 0.392) : rgb(1, 1, 1),
    });
  };

  drawRow("MOVIE", movie?.title || "Movie", 502);
  drawRow("BOOKING ID", booking.bookingCode, 456, true);
  drawRow("CINEMA", cinema?.name || "Cinema", 410);
  drawRow("CITY & SCREEN", `${city?.name || ""}  |  ${screen?.name || ""}`, 364);
  drawRow(
    "DATE & SHOWTIME",
    showtime ? `${formatShortDate(showtime.startsAt)} at ${formatShowtime(showtime.startsAt)}` : "-",
    318
  );
  drawRow("SEATS", booking.seatCodes.join(", "), 272);
  drawRow("GUEST", booking.customerName, 226);
  drawRow("TOTAL PAID", `INR ${booking.finalAmount} (${booking.paymentStatus.toUpperCase()})`, 180);

  // QR code
  const qrDataUrl = await QRCode.toDataURL(booking.verificationToken, {
    margin: 1,
    width: 180,
    color: { dark: "#080B14", light: "#FFFFFF" },
  });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64");
  const qrImg = await pdfDoc.embedPng(qrBytes);
  page.drawRectangle({ x: 256, y: 158, width: 122, height: 122, color: rgb(1, 1, 1) });
  page.drawImage(qrImg, { x: 263, y: 165, width: 108, height: 108 });

  page.drawText("Present this QR code at the cinema entrance for single-use check-in.", {
    x: 42,
    y: 66,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.62, 0.68, 0.75),
  });
  page.drawText(`Token: ${booking.verificationToken.slice(0, 26)}...`, {
    x: 42,
    y: 48,
    size: 7.5,
    font: fontRegular,
    color: rgb(0.4, 0.45, 0.55),
  });

  const pdfBytes = await pdfDoc.save();
  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="CINEBOOK-${booking.bookingCode}.pdf"`,
    },
  });
}
