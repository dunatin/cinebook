"use client";

import { useMemo, useState } from "react";
import { Film, Search } from "lucide-react";
import type { Movie } from "@/lib/types";
import MovieCard from "@/components/MovieCard";

const LANGUAGES = ["All", "Malayalam", "Tamil", "Telugu", "Hindi", "English", "Kannada"];
const GENRES = ["All", "Action", "Comedy", "Drama", "Thriller", "Romance", "Horror", "Sci-Fi", "Adventure", "Fantasy", "Animation"];

export default function MoviesClient({ movies, initialStatus }: { movies: Movie[]; initialStatus?: string }) {
  const [status, setStatus] = useState(initialStatus || "all");
  const [language, setLanguage] = useState("All");
  const [genre, setGenre] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("rating");

  const filtered = useMemo(() => {
    let list = [...movies];
    if (status !== "all") list = list.filter((m) => m.status === status);
    if (language !== "All") list = list.filter((m) => m.languages.includes(language));
    if (genre !== "All") list = list.filter((m) => m.genres.includes(genre));
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.director.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q))
      );
    }
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    else if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    else list.sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
    return list;
  }, [movies, status, language, genre, query, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
            <Film className="h-3.5 w-3.5" /> Cinebook Catalog
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
            Explore Movies
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Filter sample catalog titles by status, language, genre, or rating.
          </p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies or directors..."
            className="input-dark pl-10"
          />
        </div>
      </div>

      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Movies" },
              { id: "now_showing", label: "Now Showing" },
              { id: "coming_soon", label: "Coming Soon" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatus(tab.id)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                  status === tab.id ? "bg-accent text-white" : "bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="input-dark !w-auto text-sm"
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Release Date</option>
            <option value="title">Sort: A–Z</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-2">Language</div>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    language === l ? "bg-white text-[#080B14]" : "bg-[#0D1322] text-slate-300 border border-white/10 hover:border-accent/40"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-2">Genre</div>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((g) => (
                <button
                  key={g}
                  onClick={() => setGenre(g)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    genre === g ? "bg-accent text-white" : "bg-[#0D1322] text-slate-300 border border-white/10 hover:border-accent/40"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card p-14 text-center text-slate-400">
          No movies match your selected filters.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          {filtered.map((m) => (
            <MovieCard key={m.id} movie={m} />
          ))}
        </div>
      )}
    </div>
  );
}
