"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  Heart,
  MapPin,
  Play,
  Star,
  Ticket,
  Trash2,
} from "lucide-react";
import type { Cinema, City, Movie, Review } from "@/lib/types";
import {
  formatDuration,
  formatFullDate,
  formatShortDate,
  formatShowtime,
  getAvailabilityLabel,
  getDateKey,
  getGoogleMapsUrl,
} from "@/lib/utils";
import { useApp } from "./AppProvider";
import TrailerModal from "./TrailerModal";

interface ShowtimeItem {
  id: string;
  movieId: string;
  cinemaId: string;
  screenId: string;
  screenName: string;
  cinemaName: string;
  cinemaAddress: string;
  cityId: string;
  language: string;
  format: string;
  startsAt: string;
  priceRegular: number;
  pricePremium: number;
  priceRecliner: number;
  totalSeats: number;
  availableSeats: number;
}

export default function MovieDetailsClient({
  movie,
  initialReviews,
  allCinemas,
  allCities,
}: {
  movie: Movie;
  initialReviews: Review[];
  allCinemas: Cinema[];
  allCities: City[];
}) {
  const { selectedCity, openCityModal, user, toast, favoriteMovieIds, toggleFavorite } = useApp();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [showtimes, setShowtimes] = useState<ShowtimeItem[]>([]);
  const [loadingShows, setLoadingShows] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const isSaved = favoriteMovieIds.includes(movie.id);

  useEffect(() => {
    setLoadingShows(true);
    const cityParam = selectedCity ? `&cityId=${encodeURIComponent(selectedCity.id)}` : "";
    fetch(`/api/showtimes?movieId=${encodeURIComponent(movie.id)}${cityParam}`)
      .then((r) => r.json())
      .then((d) => {
        const list: ShowtimeItem[] = d.showtimes || [];
        setShowtimes(list);
        const dates = Array.from(new Set(list.map((s) => getDateKey(s.startsAt)))).sort();
        setSelectedDate((prev) => (dates.includes(prev) ? prev : dates[0] || ""));
      })
      .finally(() => setLoadingShows(false));
  }, [movie.id, selectedCity]);

  const availableDates = useMemo(
    () => Array.from(new Set(showtimes.map((s) => getDateKey(s.startsAt)))).sort(),
    [showtimes]
  );

  const showsByCinema = useMemo(() => {
    const filtered = selectedDate
      ? showtimes.filter((s) => getDateKey(s.startsAt) === selectedDate)
      : showtimes;
    const map = new Map<string, { cinema: Cinema | undefined; shows: ShowtimeItem[] }>();
    for (const s of filtered) {
      const entry = map.get(s.cinemaId) || {
        cinema: allCinemas.find((c) => c.id === s.cinemaId),
        shows: [],
      };
      entry.shows.push(s);
      map.set(s.cinemaId, entry);
    }
    return Array.from(map.values());
  }, [showtimes, selectedDate, allCinemas]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return movie.rating;
    return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length * 2;
  }, [reviews, movie.rating]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast("Please log in to post a review.", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieId: movie.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not submit review.", "error");
      } else {
        setReviews((prev) => [data.review, ...prev]);
        setReviewTitle("");
        setReviewComment("");
        toast("Thank you for your review!", "success");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (id: string) => {
    const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      toast("Review deleted.", "info");
    }
  };

  return (
    <div className="pb-16">
      {/* Movie Hero Banner */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={movie.bannerUrl}
            alt={movie.title}
            className="h-full w-full object-cover opacity-40 blur-sm scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/85 to-[#080B14]/60" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* Poster */}
            <div className="w-56 sm:w-64 shrink-0 overflow-hidden rounded-2xl border border-white/15 shadow-cinema mx-auto md:mx-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={movie.posterUrl} alt={movie.title} className="w-full aspect-[2/3] object-cover" />
            </div>

            {/* Info */}
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-accent px-2.5 py-1 text-xs font-bold uppercase text-white">
                  {movie.status === "coming_soon" ? "Coming Soon" : "Now Showing"}
                </span>
                <span className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white">
                  {movie.certification}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {avgRating.toFixed(1)} / 10
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-accent" /> {formatDuration(movie.durationMinutes)}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-accent" /> {formatFullDate(movie.releaseDate)}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-white">
                {movie.title}
              </h1>
              {movie.tagline && (
                <p className="text-base italic text-accent-hover">&ldquo;{movie.tagline}&rdquo;</p>
              )}
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-3xl">
                {movie.description}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {movie.genres.map((g) => (
                  <span key={g} className="rounded-lg bg-[#182235] border border-white/10 px-3 py-1 text-xs text-slate-200">
                    {g}
                  </span>
                ))}
                {movie.languages.map((l) => (
                  <span key={l} className="rounded-lg bg-sky-500/10 border border-sky-400/20 px-3 py-1 text-xs text-sky-200">
                    {l}
                  </span>
                ))}
                {movie.formats.map((f) => (
                  <span key={f} className="rounded-lg bg-purple-500/10 border border-purple-400/20 px-3 py-1 text-xs text-purple-200">
                    {f}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4">
                {movie.status === "now_showing" && (
                  <a href="#showtimes" className="btn-primary !px-6 !py-3">
                    <Ticket className="h-4 w-4" /> Book Tickets
                  </a>
                )}
                <button onClick={() => setTrailerOpen(true)} className="btn-secondary !px-5 !py-3">
                  <Play className="h-4 w-4 fill-white" /> Watch Trailer
                </button>
                <button
                  onClick={() => toggleFavorite("movie", movie.id)}
                  className={`btn-secondary !px-4 !py-3 ${isSaved ? "border-accent text-accent bg-accent/10" : ""}`}
                >
                  <Heart className={`h-4 w-4 ${isSaved ? "fill-accent" : ""}`} />
                  {isSaved ? "Saved" : "Save"}
                </button>
              </div>

              <div className="pt-4 text-xs text-slate-400">
                <strong className="text-slate-200">Director:</strong> {movie.director} •{" "}
                <strong className="text-slate-200">Available Cities:</strong>{" "}
                {allCities.slice(0, 6).map((c) => c.name).join(", ")} + {Math.max(0, allCities.length - 6)} more
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-10 sm:px-6 lg:px-8">
        {/* Cast & Crew */}
        {movie.cast.length > 0 && (
          <section>
            <h2 className="font-display text-2xl font-bold text-white mb-4">Cast & Crew</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {movie.cast.map((c) => (
                <div key={c.name} className="glass-card p-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-accent/30 to-purple-600/30 font-display text-lg font-bold text-white border border-white/10 shrink-0">
                    {c.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{c.name}</div>
                    <div className="text-xs text-slate-400 truncate">{c.role}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Showtimes by City & Date */}
        <section id="showtimes" className="scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-accent">
                Select Date, Cinema & Showtime
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
                Showtimes in {selectedCity?.name || "Kochi"}
              </h2>
            </div>
            <button onClick={openCityModal} className="btn-secondary text-xs !py-2">
              <MapPin className="h-3.5 w-3.5 text-accent" /> Change City ({selectedCity?.name})
            </button>
          </div>

          {loadingShows ? (
            <div className="space-y-3">
              <div className="skeleton h-16 w-full" />
              <div className="skeleton h-28 w-full" />
            </div>
          ) : showtimes.length === 0 ? (
            <div className="glass-card p-10 text-center space-y-3">
              <p className="text-slate-300">
                {movie.status === "coming_soon"
                  ? "Advance bookings for this upcoming release have not opened yet."
                  : `No active showtimes configured for ${movie.title} in ${selectedCity?.name}.`}
              </p>
              <button onClick={openCityModal} className="btn-secondary text-xs">
                Try another city
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Date Selector */}
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {availableDates.map((dKey, idx) => {
                  const active = dKey === selectedDate;
                  const sample = new Date(`${dKey}T12:00:00+05:30`);
                  return (
                    <button
                      key={dKey}
                      onClick={() => setSelectedDate(dKey)}
                      className={`min-w-[92px] rounded-2xl border px-4 py-3 text-center transition ${
                        active
                          ? "border-accent bg-accent text-white shadow-glow-soft"
                          : "border-white/10 bg-[#182235] text-slate-300 hover:border-accent/40"
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                        {idx === 0 ? "Today" : idx === 1 ? "Tomorrow" : formatShortDate(sample.toISOString()).split(",")[0]}
                      </div>
                      <div className="font-display text-lg font-bold mt-0.5">
                        {sample.getDate()}
                      </div>
                      <div className="text-[10px] opacity-80">
                        {sample.toLocaleString("en-IN", { month: "short" })}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Cinemas & Show Buttons */}
              <div className="space-y-4">
                {showsByCinema.map(({ cinema, shows }) => (
                  <div key={shows[0].cinemaId} className="glass-card p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4 pb-3 border-b border-white/[0.08]">
                      <div>
                        <Link
                          href={`/cinemas/${cinema?.slug || shows[0].cinemaId}`}
                          className="font-display text-lg font-bold text-white hover:text-accent transition"
                        >
                          {shows[0].cinemaName}
                        </Link>
                        <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-accent shrink-0" />
                          {shows[0].cinemaAddress}
                        </p>
                      </div>
                      {cinema && (
                        <a
                          href={getGoogleMapsUrl(cinema.latitude, cinema.longitude, cinema.name)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-medium text-sky-400 hover:underline shrink-0"
                        >
                          Google Maps →
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {shows.map((s) => {
                        const avail = getAvailabilityLabel(s.availableSeats, s.totalSeats);
                        const soldOut = s.availableSeats <= 0;
                        const borderClass =
                          avail.tone === "success"
                            ? "border-success/40 hover:border-success hover:bg-success/10"
                            : avail.tone === "warning"
                            ? "border-warning/40 hover:border-warning hover:bg-warning/10"
                            : "border-error/40 opacity-60";
                        return (
                          <Link
                            key={s.id}
                            href={soldOut ? "#" : `/book/${s.id}`}
                            className={`group min-w-[140px] rounded-xl border bg-[#0D1322] px-4 py-2.5 text-center transition ${borderClass} ${
                              soldOut ? "pointer-events-none" : ""
                            }`}
                          >
                            <div className="font-display text-sm font-bold text-white group-hover:text-accent">
                              {formatShowtime(s.startsAt)}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {s.screenName} • {s.format}
                            </div>
                            <div className="mt-1 flex items-center justify-center gap-2 text-[10px] font-semibold">
                              <span className="text-slate-300">₹{s.priceRegular}+</span>
                              <span
                                className={
                                  avail.tone === "success"
                                    ? "text-success"
                                    : avail.tone === "warning"
                                    ? "text-warning"
                                    : "text-error"
                                }
                              >
                                {avail.label} ({s.availableSeats})
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Reviews */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="glass-card p-8 text-sm text-slate-400">
                Be the first to review {movie.title}.
              </div>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="glass-card p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="flex gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${i < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-600"}`}
                            />
                          ))}
                        </span>
                        <span className="font-semibold text-white text-sm">{r.title}</span>
                        {r.isVerifiedBooking && (
                          <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">by {r.userName}</p>
                    </div>
                    {(user?.id === r.userId || user?.role === "super_admin") && (
                      <button
                        onClick={() => handleDeleteReview(r.id)}
                        className="text-slate-500 hover:text-error p-1"
                        title="Delete review"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{r.comment}</p>
                </div>
              ))
            )}
          </div>

          <div className="glass-card p-6 h-fit">
            <h3 className="font-display text-lg font-bold text-white mb-4">Write a Review</h3>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1.5">Your Rating</label>
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      onClick={() => setReviewRating(n)}
                      className="p-1"
                    >
                      <Star
                        className={`h-6 w-6 transition ${
                          n <= reviewRating ? "fill-amber-400 text-amber-400 scale-110" : "text-slate-600"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <input
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline summary"
                className="input-dark"
                required
              />
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your cinema experience..."
                rows={4}
                className="input-dark resize-none"
                required
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="btn-primary w-full"
              >
                {submittingReview ? "Posting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </section>
      </div>

      <TrailerModal
        open={trailerOpen}
        title={movie.title}
        trailerUrl={movie.trailerUrl}
        onClose={() => setTrailerOpen(false)}
      />
    </div>
  );
}
