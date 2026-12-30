"use client";

import Link from "next/link";
import { Clock, Star, Ticket } from "lucide-react";
import type { Movie } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import PerspectiveCard from "./PerspectiveCard";

export default function MovieCard({
  movie,
  compact = false,
}: {
  movie: Movie;
  compact?: boolean;
}) {
  return (
    <PerspectiveCard maxTilt={7} className="h-full">
      <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#182235]/85 shadow-cinema transition-colors hover:border-accent/40">
        <Link
          href={`/movies/${movie.slug}`}
          className="relative block aspect-[2/3] w-full overflow-hidden bg-[#0D1322]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={movie.posterUrl}
            alt={movie.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-transparent to-black/20" />

          {/* Floating Rating & Certification badges */}
          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#080B14]/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md border border-white/10">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {movie.rating.toFixed(1)}
            </span>
            <span className="rounded-lg bg-white/15 px-2 py-1 text-[10px] font-bold tracking-wide text-white backdrop-blur-md border border-white/20">
              {movie.certification}
            </span>
          </div>

          {/* Bottom overlay format badge */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <span className="rounded-md bg-accent/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {movie.status === "coming_soon" ? "Coming Soon" : movie.formats[0] || "2D"}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-200 bg-black/50 px-2 py-0.5 rounded-md backdrop-blur-sm">
              <Clock className="h-3 w-3" /> {formatDuration(movie.durationMinutes)}
            </span>
          </div>
        </Link>

        <div className="flex flex-1 flex-col p-4">
          <Link href={`/movies/${movie.slug}`}>
            <h3 className="font-display text-base font-bold text-white group-hover:text-accent transition-colors line-clamp-1">
              {movie.title}
            </h3>
          </Link>
          <p className="mt-1 text-xs text-slate-400 line-clamp-1">
            {movie.genres.slice(0, 2).join(" • ")}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-1">
            {movie.languages.slice(0, 3).join(", ")}
          </p>

          {!compact && (
            <div className="mt-auto pt-3.5">
              <Link
                href={`/movies/${movie.slug}`}
                className="btn-primary w-full !py-2 text-xs"
              >
                <Ticket className="h-3.5 w-3.5" />
                {movie.status === "coming_soon" ? "View Details" : "Book Tickets"}
              </Link>
            </div>
          )}
        </div>
      </div>
    </PerspectiveCard>
  );
}
