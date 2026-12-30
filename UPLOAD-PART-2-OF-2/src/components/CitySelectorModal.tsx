"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, LocateFixed, MapPin, Search, Sparkles, X } from "lucide-react";
import type { City } from "@/lib/types";
import { haversineKm } from "@/lib/utils";

interface CitySelectorModalProps {
  open: boolean;
  onClose: () => void;
  cities: City[];
  selectedCity: City | null;
  onSelect: (city: City) => void;
}

export default function CitySelectorModal({
  open,
  onClose,
  cities,
  selectedCity,
  onSelect,
}: CitySelectorModalProps) {
  const [query, setQuery] = useState("");
  const [detecting, setDetecting] = useState(false);
  const [suggestedCity, setSuggestedCity] = useState<City | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const popularCities = useMemo(() => cities.filter((c) => c.isPopular), [cities]);

  const groupedByState = useMemo(() => {
    const q = query.toLowerCase().trim();
    const filtered = cities.filter(
      (c) => !q || c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
    const map = new Map<string, City[]>();
    for (const c of filtered) {
      const arr = map.get(c.state) || [];
      arr.push(c);
      map.set(c.state, arr);
    }
    return Array.from(map.entries());
  }, [cities, query]);

  const handleDetectLocation = () => {
    if (!("geolocation" in navigator)) {
      setLocationNotice("Geolocation is not supported in this browser. Please select manually.");
      return;
    }
    setDetecting(true);
    setLocationNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        const { latitude, longitude } = pos.coords;
        let closest: City | null = null;
        let bestDist = Infinity;
        for (const c of cities) {
          const d = haversineKm(latitude, longitude, c.latitude, c.longitude);
          if (d < bestDist) {
            bestDist = d;
            closest = c;
          }
        }
        if (closest) {
          setSuggestedCity(closest);
          setLocationNotice(`Nearest supported city detected: ${closest.name} (~${Math.round(bestDist)} km away).`);
        }
      },
      () => {
        setDetecting(false);
        setLocationNotice("Location permission declined. You can always select your city manually below.");
      },
      { timeout: 8000 }
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className="relative w-full max-w-2xl max-h-[86vh] overflow-hidden rounded-3xl border border-white/15 bg-[#0E1525]/95 shadow-cinema backdrop-blur-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
              <div>
                <div className="flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-widest">
                  <Compass className="h-3.5 w-3.5" /> Multi-City Cinema Network
                </div>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  Choose Your City
                </h2>
              </div>
              <button
                onClick={onClose}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
                aria-label="Close city selector"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search + Detect */}
            <div className="px-6 pt-5 pb-3 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search 15 cities across India..."
                    className="input-dark pl-10"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detecting}
                  className="btn-secondary whitespace-nowrap"
                >
                  <LocateFixed className={`h-4 w-4 text-accent ${detecting ? "animate-spin" : ""}`} />
                  {detecting ? "Detecting..." : "Detect My Location"}
                </button>
              </div>

              {locationNotice && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-xs text-slate-200">
                  <span>{locationNotice}</span>
                  {suggestedCity && suggestedCity.id !== selectedCity?.id && (
                    <button
                      onClick={() => onSelect(suggestedCity)}
                      className="rounded-lg bg-accent px-3 py-1 font-semibold text-white hover:bg-accent-hover"
                    >
                      Switch to {suggestedCity.name}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="overflow-y-auto px-6 pb-6 space-y-6">
              {/* Popular */}
              {!query && (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                    <Sparkles className="h-3.5 w-3.5 text-accent" /> Popular Cities
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {popularCities.map((city) => {
                      const active = selectedCity?.id === city.id;
                      return (
                        <button
                          key={city.id}
                          onClick={() => onSelect(city)}
                          className={`group flex flex-col items-center justify-center gap-1 rounded-2xl border p-3.5 transition-all duration-200 ${
                            active
                              ? "border-accent bg-accent/15 text-white shadow-glow-soft"
                              : "border-white/10 bg-[#182235]/70 text-slate-200 hover:border-accent/50 hover:bg-[#1E2B42]"
                          }`}
                        >
                          <MapPin className={`h-5 w-5 transition-transform group-hover:-translate-y-0.5 ${active ? "text-accent" : "text-slate-400 group-hover:text-accent"}`} />
                          <span className="text-sm font-semibold text-center leading-tight">{city.name}</span>
                          <span className="text-[10px] text-slate-400">{city.state}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Grouped by State */}
              <div className="space-y-4">
                {groupedByState.map(([state, list]) => (
                  <div key={state}>
                    <h3 className="text-xs font-bold uppercase tracking-widest text-accent/90 mb-2">
                      {state}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {list.map((city) => {
                        const active = selectedCity?.id === city.id;
                        return (
                          <button
                            key={city.id}
                            onClick={() => onSelect(city)}
                            className={`rounded-xl border px-3.5 py-2 text-sm font-medium transition-all ${
                              active
                                ? "border-accent bg-accent text-white shadow-glow-soft"
                                : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-accent/40 hover:bg-white/[0.09]"
                            }`}
                          >
                            {city.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {groupedByState.length === 0 && (
                  <p className="text-center text-sm text-slate-400 py-8">
                    No cities matched &ldquo;{query}&rdquo;.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
