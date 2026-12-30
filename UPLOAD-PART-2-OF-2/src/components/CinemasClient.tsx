"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ExternalLink, Heart, MapPin, Search } from "lucide-react";
import type { Cinema, City, Screen } from "@/lib/types";
import { getGoogleMapsUrl } from "@/lib/utils";
import { useApp } from "./AppProvider";

export default function CinemasClient({
  cinemas,
  cities,
  screens,
}: {
  cinemas: Cinema[];
  cities: City[];
  screens: Screen[];
}) {
  const { selectedCity, setSelectedCity, favoriteCinemaIds, toggleFavorite } = useApp();
  const [cityFilter, setCityFilter] = useState<string>(selectedCity?.id || "all");
  const [query, setQuery] = useState("");
  const [facility, setFacility] = useState("All");
  const [sort, setSort] = useState("popularity");

  const facilities = ["All", "IMAX", "Dolby Atmos", "Recliner", "4K Laser", "Parking", "Wheelchair Access", "Food Court"];

  const filtered = useMemo(() => {
    let list = [...cinemas];
    if (cityFilter !== "all") list = list.filter((c) => c.cityId === cityFilter);
    if (facility !== "All") list = list.filter((c) => c.facilities.includes(facility));
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((c) => c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q));
    }
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => b.popularityScore - a.popularityScore);
    return list;
  }, [cinemas, cityFilter, facility, query, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
            <Building2 className="h-3.5 w-3.5" /> Multi-City Venues
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Cinemas & Theatres
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            10 initial Kochi venue records plus clearly labelled demo cinemas across 14 additional Indian cities.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search theatre or locality..."
            className="input-dark pl-10"
          />
        </div>
      </div>

      <div className="glass-card p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={cityFilter}
            onChange={(e) => {
              setCityFilter(e.target.value);
              const found = cities.find((c) => c.id === e.target.value);
              if (found) setSelectedCity(found);
            }}
            className="input-dark"
          >
            <option value="all">All 15 Cities</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.state})
              </option>
            ))}
          </select>

          <select value={facility} onChange={(e) => setFacility(e.target.value)} className="input-dark">
            {facilities.map((f) => (
              <option key={f} value={f}>
                Facility: {f}
              </option>
            ))}
          </select>

          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-dark">
            <option value="popularity">Sort: Popularity</option>
            <option value="name">Sort: Name A–Z</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c) => {
          const cityName = cities.find((ct) => ct.id === c.cityId)?.name || "";
          const screenCount = screens.filter((s) => s.cinemaId === c.id).length;
          const isFav = favoriteCinemaIds.includes(c.id);
          return (
            <div key={c.id} className="glass-card overflow-hidden flex flex-col hover:border-accent/40 transition">
              <div className="relative h-40 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.imageUrl} alt={c.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#182235] via-[#182235]/30 to-transparent" />
                <button
                  onClick={() => toggleFavorite("cinema", c.id)}
                  className="absolute top-3 left-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white hover:text-accent"
                  aria-label="Save cinema"
                >
                  <Heart className={`h-4 w-4 ${isFav ? "fill-accent text-accent" : ""}`} />
                </button>
                <span className="absolute top-3 right-3 rounded-lg bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold text-slate-200 backdrop-blur-md">
                  {cityName} • {screenCount} screen{screenCount === 1 ? "" : "s"} (demo)
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5 space-y-3">
                <h2 className="font-display text-lg font-bold text-white">{c.name}</h2>
                <p className="text-xs text-slate-400 flex items-start gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                  {c.address}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {c.facilities.map((f) => (
                    <span key={f} className="rounded-md bg-white/[0.06] border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                      {f}
                    </span>
                  ))}
                </div>
                <div className="mt-auto pt-3 flex items-center gap-2">
                  <Link href={`/cinemas/${c.slug}`} className="btn-primary flex-1 !py-2 text-xs">
                    View Showtimes
                  </Link>
                  <a
                    href={getGoogleMapsUrl(c.latitude, c.longitude, c.name)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary !py-2 !px-3 text-xs"
                    title="Open in Google Maps"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
