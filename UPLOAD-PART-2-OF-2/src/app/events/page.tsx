"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, MapPin, Sparkles } from "lucide-react";
import type { EventItem } from "@/lib/types";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

const CATS = ["All", "Music", "Comedy", "Theatre", "Festivals", "Special Screenings"];

export default function EventsPage() {
  const { selectedCity } = useApp();
  const [cat, setCat] = useState("All");
  const [events, setEvents] = useState<Array<EventItem & { cityName?: string; availableTickets?: number }>>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (cat !== "All") params.set("category", cat);
    fetch(`/api/events?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setEvents(d.events || []));
  }, [cat]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
          <Sparkles className="h-3.5 w-3.5" /> Live Experiences • {selectedCity?.name || "India"}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Events & Special Screenings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Event inventory is managed separately from cinema auditorium seating.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
              cat === c ? "bg-accent text-white" : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((e) => (
          <Link
            key={e.id}
            href={`/events/${e.slug}`}
            className="group glass-card overflow-hidden hover:border-accent/40 transition-all hover:-translate-y-1 flex flex-col"
          >
            <div className="relative h-48 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.imageUrl} alt={e.title} className="h-full w-full object-cover group-hover:scale-105 transition duration-500" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#182235] via-transparent to-black/20" />
              <span className="absolute top-3 left-3 rounded-lg bg-purple-600/90 px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                {e.category}
              </span>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h2 className="font-display text-lg font-bold text-white group-hover:text-accent">{e.title}</h2>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-accent" /> {e.venue} ({e.cityName})
              </p>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-accent" /> {formatShortDate(e.eventDate)}
              </p>
              <div className="mt-auto pt-4 flex items-center justify-between">
                <span className="font-display text-lg font-bold text-white">{formatCurrency(e.price)}</span>
                <span className="text-xs text-success font-semibold">{e.availableTickets} passes left</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
