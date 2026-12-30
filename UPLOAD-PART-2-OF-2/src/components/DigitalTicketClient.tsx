"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Printer,
  Share2,
  Ticket as TicketIcon,
} from "lucide-react";
import type { Booking, Cinema, City, Movie, Screen, Showtime } from "@/lib/types";
import { formatCurrency, formatShortDate, formatShowtime } from "@/lib/utils";
import PerspectiveCard from "./PerspectiveCard";
import CinebookLogo from "./CinebookLogo";
import { useApp } from "./AppProvider";

export default function DigitalTicketClient({
  booking,
  movie,
  cinema,
  city,
  screen,
  showtime,
}: {
  booking: Booking;
  movie?: Movie;
  cinema?: Cinema;
  city?: City;
  screen?: Screen;
  showtime?: Showtime;
}) {
  const { toast } = useApp();
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(booking.verificationToken, {
      margin: 1,
      width: 240,
      color: { dark: "#080B14", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [booking.verificationToken]);

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast("Secure digital ticket link copied!", "success");
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="no-print text-center mb-8 space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-success/40 bg-success/10 px-4 py-1.5 text-xs font-bold text-success">
          <CheckCircle2 className="h-4 w-4" />
          Booking {booking.bookingStatus.toUpperCase()} • {booking.paymentStatus.toUpperCase()}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
          Your Digital Cinema Pass
        </h1>
        <p className="text-sm text-slate-400">
          Hover to inspect in 3D. Present this QR code at the theatre entrance for one-time check-in.
        </p>
      </div>

      {/* 3D Holographic Digital Ticket */}
      <PerspectiveCard maxTilt={6}>
        <div className="print-ticket ticket-holo overflow-hidden rounded-3xl border border-white/15 bg-[#111827] shadow-cinema">
          {/* Header Ribbon */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#F84464] via-[#E11D48] to-[#9333EA] px-6 py-4">
            <CinebookLogo />
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-widest text-white/80">
                Booking ID
              </div>
              <div className="font-display text-lg font-extrabold tracking-wider text-white">
                {booking.bookingCode}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Info */}
            <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="flex gap-4">
                {movie?.posterUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={movie.posterUrl}
                    alt={movie.title}
                    className="h-28 w-20 rounded-xl object-cover border border-white/15 shrink-0"
                  />
                )}
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {movie?.title || "Movie"}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {showtime?.language} • {showtime?.format} • {movie?.certification}
                  </p>
                  <p className="text-sm text-slate-200 mt-2 font-medium">{cinema?.name}</p>
                  <p className="text-xs text-slate-400">{city?.name} • {screen?.name}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 rounded-2xl bg-[#182235] border border-white/[0.08] p-4 text-sm">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Date</div>
                  <div className="font-semibold text-white mt-0.5">
                    {showtime ? formatShortDate(showtime.startsAt) : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Showtime</div>
                  <div className="font-semibold text-white mt-0.5">
                    {showtime ? formatShowtime(showtime.startsAt) : "-"}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Seats</div>
                  <div className="font-display font-bold text-success mt-0.5">
                    {booking.seatCodes.join(", ")}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Guest</div>
                  <div className="font-medium text-white mt-0.5 truncate">{booking.customerName}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Amount Paid</div>
                  <div className="font-bold text-accent mt-0.5">{formatCurrency(booking.finalAmount)}</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Check-In</div>
                  <div className="font-semibold text-slate-200 mt-0.5">
                    {booking.checkedInAt ? "Used" : "Ready"}
                  </div>
                </div>
              </div>

              {booking.foodItems.length > 0 && (
                <div className="text-xs text-slate-300">
                  <strong className="text-white">Snacks Pre-Ordered:</strong>{" "}
                  {booking.foodItems.map((f) => `${f.name} ×${f.quantity}`).join(", ")}
                </div>
              )}
            </div>

            {/* Perforated Divider + Right QR */}
            <div className="md:col-span-4 border-t md:border-t-0 md:border-l border-dashed border-white/20 p-6 flex flex-col items-center justify-center gap-3 bg-[#0D1322]">
              <div className="rounded-2xl bg-white p-3 shadow-lg">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrDataUrl} alt="Ticket QR Code" className="h-40 w-40" />
                ) : (
                  <div className="h-40 w-40 bg-slate-200 animate-pulse rounded-lg" />
                )}
              </div>
              <div className="text-center">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Secure Scan Token
                </div>
                <code className="text-[11px] text-slate-300 break-all">
                  {booking.verificationToken.slice(0, 18)}…
                </code>
              </div>
              {booking.checkedInAt && (
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-[10px] font-bold text-amber-300">
                  Checked In
                </span>
              )}
            </div>
          </div>
        </div>
      </PerspectiveCard>

      {/* Actions */}
      <div className="no-print mt-8 flex flex-wrap items-center justify-center gap-3">
        <a
          href={`/api/tickets/${booking.verificationToken}/pdf`}
          className="btn-primary"
        >
          <Download className="h-4 w-4" /> Download PDF Ticket
        </a>
        <button onClick={() => window.print()} className="btn-secondary">
          <Printer className="h-4 w-4" /> Print Ticket
        </button>
        <button onClick={handleShare} className="btn-secondary">
          <Share2 className="h-4 w-4" /> Share Link
        </button>
        <Link href="/dashboard" className="btn-secondary">
          <TicketIcon className="h-4 w-4" /> My Bookings
        </Link>
        <Link href={`/verify?token=${encodeURIComponent(booking.verificationToken)}`} className="btn-secondary text-xs">
          <ExternalLink className="h-3.5 w-3.5" /> Test Staff QR Verify
        </Link>
      </div>
    </div>
  );
}
