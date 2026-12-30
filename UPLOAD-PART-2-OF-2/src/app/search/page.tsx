"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Building2, Calendar, Film, MapPin, Search } from "lucide-react";
import type { Cinema, City, EventItem, Movie } from "@/lib/types";
import MovieCard from "@/components/MovieCard";
import { useApp } from "@/components/AppProvider";

function SearchInner() {
  const sp = useSearchParams();
  const initialQ = sp.get("q") || "";
  const { setSelectedCity, toast } = useApp();
  const [query, setQuery] = useState(initialQ);
  const [language, setLanguage] = useState("");
  const [genre, setGenre] = useState("");
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<{
    movies: Movie[];
    cinemas: Cinema[];
    cities: City[];
    events: EventItem[];
  }>({ movies: [], cinemas: [], cities: [], events: [] });

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (language) params.set("language", language);
      if (genre) params.set("genre", genre);
      fetch(`/api/search?${params.toString()}`)
        .then((r) => r.json())
        .then((d) => setResults(d))
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [query, language, genre]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Global Search
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Search across movies, directors, cast, cinemas, cities, genres, languages, and events.
        </p>
      </div>

      <div className="glass-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try 'Neon', 'Lulu', 'Kochi', 'Malayalam', 'Jazz'..."
            className="input-dark pl-10"
            autoFocus
          />
        </div>
        <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-dark">
          <option value="">All Languages</option>
          {["Malayalam", "Tamil", "Telugu", "Hindi", "English", "Kannada"].map((l) => (
            <option key={l} value={l}>{l}</option>
          ))}
        </select>
        <select value={genre} onChange={(e) => setGenre(e.target.value)} className="input-dark">
          <option value="">All Genres</option>
          {["Action", "Comedy", "Drama", "Thriller", "Romance", "Horror", "Sci-Fi", "Adventure", "Fantasy", "Animation"].map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-64" />)}
        </div>
      ) : (
        <div className="space-y-10">
          {results.movies.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2 mb-4">
                <Film className="h-5 w-5 text-accent" /> Movies ({results.movies.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                {results.movies.map((m) => <MovieCard key={m.id} movie={m} />)}
              </div>
            </section>
          )}

          {results.cinemas.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2 mb-4">
                <Building2 className="h-5 w-5 text-accent" /> Cinemas ({results.cinemas.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.cinemas.map((c) => (
                  <Link key={c.id} href={`/cinemas/${c.slug}`} className="glass-card p-4 hover:border-accent/40 transition">
                    <div className="font-display font-bold text-white">{c.name}</div>
                    <div className="text-xs text-slate-400 mt-1">{c.address}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.cities.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2 mb-4">
                <MapPin className="h-5 w-5 text-accent" /> Cities ({results.cities.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {results.cities.map((ct) => (
                  <button
                    key={ct.id}
                    onClick={() => {
                      setSelectedCity(ct);
                      toast(`Selected ${ct.name}`, "success");
                    }}
                    className="rounded-xl bg-[#182235] border border-white/10 px-4 py-2 text-sm text-white hover:border-accent"
                  >
                    {ct.name} <span className="text-xs text-slate-400">({ct.state})</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {results.events.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2 mb-4">
                <Calendar className="h-5 w-5 text-accent" /> Events ({results.events.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {results.events.map((e) => (
                  <Link key={e.id} href={`/events/${e.slug}`} className="glass-card p-4 hover:border-accent/40 transition">
                    <span className="text-[10px] font-bold uppercase text-purple-400">{e.category}</span>
                    <div className="font-display font-bold text-white mt-0.5">{e.title}</div>
                    <div className="text-xs text-slate-400 mt-1">{e.venue}</div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12"><div className="skeleton h-64" /></div>}>
      <SearchInner />
    </Suspense>
  );
}
