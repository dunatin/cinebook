"use client";

import { useState } from "react";
import { CheckCircle2, Calendar, MapPin, Ticket } from "lucide-react";
import type { EventItem } from "@/lib/types";
import { formatCurrency, formatFullDate } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

export default function EventBookClient({ event, cityName }: { event: EventItem; cityName: string }) {
  const { user, toast } = useApp();
  const [qty, setQty] = useState(1);
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState<{ bookingCode: string; verificationToken: string } | null>(null);

  const available = Math.max(0, event.totalTickets - event.soldTickets);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/events/${event.id}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: qty, customerName: name || user?.fullName, customerEmail: email || user?.email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not book event pass.", "error");
        return;
      }
      setConfirmed(data.booking);
      toast("Event pass confirmed!", "success");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="glass-card overflow-hidden grid grid-cols-1 md:grid-cols-12">
        <div className="md:col-span-7 relative min-h-[320px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.imageUrl} alt={event.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/40 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 space-y-2">
            <span className="inline-block rounded-lg bg-purple-600 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
              {event.category}
            </span>
            <h1 className="font-display text-3xl font-extrabold text-white">{event.title}</h1>
            <p className="text-sm text-slate-300 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-accent" /> {event.venue} • {cityName}
            </p>
            <p className="text-xs text-slate-300 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-accent" /> {formatFullDate(event.eventDate)}
            </p>
          </div>
        </div>

        <div className="md:col-span-5 p-6 space-y-5">
          <p className="text-sm text-slate-300 leading-relaxed">{event.description}</p>
          <div className="text-xs text-slate-400">
            <strong className="text-white">{available}</strong> passes available out of {event.totalTickets}
          </div>

          {confirmed ? (
            <div className="rounded-2xl border border-success/40 bg-success/10 p-5 space-y-2">
              <div className="flex items-center gap-2 text-success font-bold">
                <CheckCircle2 className="h-5 w-5" /> Event Pass Confirmed!
              </div>
              <p className="text-xs text-slate-200">Pass ID: <strong>{confirmed.bookingCode}</strong></p>
              <p className="text-[11px] text-slate-400 break-all">Token: {confirmed.verificationToken}</p>
            </div>
          ) : (
            <form onSubmit={handleBook} className="space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Full Name"
                className="input-dark"
                required
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="input-dark"
                required
              />
              <div className="flex items-center justify-between rounded-xl bg-[#0D1322] border border-white/10 px-4 py-2.5 text-sm">
                <span className="text-slate-300">Quantity</span>
                <input
                  type="number"
                  min={1}
                  max={Math.min(10, available)}
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value))}
                  className="w-16 bg-transparent text-right font-bold text-white outline-none"
                />
              </div>
              <button type="submit" disabled={busy || available === 0} className="btn-primary w-full !py-3">
                <Ticket className="h-4 w-4" />
                {busy ? "Booking..." : `Book Passes • ${formatCurrency(event.price * qty)}`}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
