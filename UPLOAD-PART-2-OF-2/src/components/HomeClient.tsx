"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Film,
  MapPin,
  Play,
  Sparkles,
  Star,
  Tag,
  Ticket,
  TrendingUp,
} from "lucide-react";
import type { Cinema, Coupon, EventItem, Movie, Review } from "@/lib/types";
import { formatCurrency, formatDuration, formatShortDate } from "@/lib/utils";
import { useApp } from "./AppProvider";
import MovieCard from "./MovieCard";
import TrailerModal from "./TrailerModal";

const LANGUAGES = ["Malayalam", "Tamil", "Telugu", "Hindi", "English", "Kannada"];
const GENRES = [
  "Action",
  "Comedy",
  "Drama",
  "Thriller",
  "Romance",
  "Horror",
  "Sci-Fi",
  "Adventure",
  "Fantasy",
  "Animation",
];

const FAQS = [
  {
    q: "How does Cinebook's 5-minute seat locking work?",
    a: "When you pick seats in our 3D auditorium, they are atomically locked in our server database for 5 minutes so no one else can book them while you choose snacks and complete checkout.",
  },
  {
    q: "Are the movie listings and showtimes live?",
    a: "This build runs as a full-stack demo platform with configurable sample movies, demo showtimes, and 10 initial Kochi venue records. Admins can manage all real venues, screens, and showtimes from the Admin Dashboard.",
  },
  {
    q: "Can I download or verify my digital ticket via QR code?",
    a: "Yes! Every confirmed booking generates a cryptographically random QR verification token, a shareable digital ticket page, and a real downloadable PDF ticket. Staff can scan it once via the QR Verification Portal.",
  },
  {
    q: "What if I want to change cities?",
    a: "Click the city selector in the top navbar anytime to switch between all 15 supported Indian cities (Kochi default) or use optional GPS location detection. Cinemas, showtimes, offers, and events update dynamically.",
  },
  {
    q: "Can I cancel a booking and get a refund?",
    a: "Eligible confirmed bookings can be cancelled from your Customer Dashboard up to the configurable cutoff window before showtime. Released seats immediately return to live inventory.",
  },
];

export default function HomeClient({
  movies,
  cinemas,
  coupons,
  events,
  reviews,
}: {
  movies: Movie[];
  cinemas: Cinema[];
  coupons: Coupon[];
  events: EventItem[];
  reviews: Review[];
}) {
  const { selectedCity, toast } = useApp();
  const featured = useMemo(() => movies.filter((m) => m.isFeatured), [movies]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState("All");
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroMovie = featured[heroIdx % Math.max(featured.length, 1)] || movies[0];
  const nowShowing = movies.filter((m) => m.status === "now_showing");
  const comingSoon = movies.filter((m) => m.status === "coming_soon");
  const trending = movies.filter((m) => m.isTrending);
  const recommended = movies.filter((m) => m.isRecommended);

  const cityCinemas = useMemo(
    () =>
      cinemas
        .filter((c) => !selectedCity || c.cityId === selectedCity.id)
        .sort((a, b) => b.popularityScore - a.popularityScore),
    [cinemas, selectedCity]
  );

  const cityCoupons = useMemo(
    () =>
      coupons.filter(
        (c) =>
          c.isActive &&
          (!selectedCity || c.cityIds.length === 0 || c.cityIds.includes(selectedCity.id))
      ),
    [coupons, selectedCity]
  );

  const cityEvents = useMemo(() => {
    const exact = events.filter((e) => !selectedCity || e.cityId === selectedCity.id);
    return exact.length > 0 ? exact : events;
  }, [events, selectedCity]);

  const filteredByLang =
    selectedLang === "All"
      ? nowShowing
      : movies.filter((m) => m.languages.includes(selectedLang));
  const filteredByGenre =
    selectedGenre === "All"
      ? movies
      : movies.filter((m) => m.genres.includes(selectedGenre));

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast(`Promo code ${code} copied!`, "success");
  };

  return (
    <div className="pb-12">
      {/* 1. 3D CINEMATIC HERO BANNER */}
      {heroMovie && (
        <section className="relative overflow-hidden border-b border-white/[0.06]">
          <div className="relative min-h-[540px] lg:min-h-[620px] flex items-end">
            <AnimatePresence mode="wait">
              <motion.div
                key={heroMovie.id}
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.7 }}
                className="absolute inset-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroMovie.bannerUrl}
                  alt={heroMovie.title}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/65 to-[#080B14]/30" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#080B14] via-[#080B14]/70 to-transparent" />
              </motion.div>
            </AnimatePresence>

            <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
              <div className="max-w-2xl space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5" /> Featured Premiere • {selectedCity?.name || "Kochi"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {heroMovie.rating.toFixed(1)} / 10
                  </span>
                  <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-medium text-slate-200 backdrop-blur-md">
                    {heroMovie.certification} • {formatDuration(heroMovie.durationMinutes)}
                  </span>
                </div>

                <motion.h1
                  key={`title-${heroMovie.id}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white drop-shadow-2xl"
                >
                  {heroMovie.title}
                </motion.h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed line-clamp-3">
                  {heroMovie.description}
                </p>

                <div className="flex flex-wrap gap-2 text-xs font-medium text-slate-200">
                  {heroMovie.genres.map((g) => (
                    <span key={g} className="rounded-lg border border-white/10 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                      {g}
                    </span>
                  ))}
                  {heroMovie.languages.slice(0, 3).map((l) => (
                    <span key={l} className="rounded-lg border border-sky-400/20 bg-sky-500/10 px-2.5 py-1 text-sky-200">
                      {l}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link href={`/movies/${heroMovie.slug}`} className="btn-primary !px-6 !py-3 text-sm">
                    <Ticket className="h-4 w-4" /> Book Tickets in 3D
                  </Link>
                  <button
                    onClick={() => setTrailerOpen(true)}
                    className="btn-secondary !px-6 !py-3 text-sm"
                  >
                    <Play className="h-4 w-4 fill-white" /> Watch Trailer
                  </button>
                </div>
              </div>

              {/* Hero Carousel Controls */}
              {featured.length > 1 && (
                <div className="mt-10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {featured.map((m, i) => (
                      <button
                        key={m.id}
                        onClick={() => setHeroIdx(i)}
                        aria-label={`Show ${m.title}`}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          i === heroIdx ? "w-9 bg-accent" : "w-2 bg-white/30 hover:bg-white/60"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setHeroIdx((i) => (i - 1 + featured.length) % featured.length)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/40 text-white backdrop-blur-md hover:border-accent"
                      aria-label="Previous featured movie"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => setHeroIdx((i) => (i + 1) % featured.length)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-black/40 text-white backdrop-blur-md hover:border-accent"
                      aria-label="Next featured movie"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6 lg:px-8">
        {/* 2. NOW SHOWING */}
        <section>
          <SectionHeader
            eyebrow={`Playing in ${selectedCity?.name || "Kochi"}`}
            title="Now Showing"
            href="/movies?status=now_showing"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
            {nowShowing.map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        </section>

        {/* 3. TRENDING MOVIES */}
        <section>
          <SectionHeader
            eyebrow="Most Booked This Week"
            title="Trending Movies"
            icon={<TrendingUp className="h-4 w-4 text-accent" />}
            href="/movies"
          />
          <div className="flex gap-5 overflow-x-auto no-scrollbar pb-2">
            {trending.map((m, idx) => (
              <div key={m.id} className="relative min-w-[200px] sm:min-w-[220px] shrink-0">
                <span className="pointer-events-none absolute -left-2 -top-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl bg-accent font-display text-lg font-extrabold text-white shadow-glow">
                  {idx + 1}
                </span>
                <MovieCard movie={m} />
              </div>
            ))}
          </div>
        </section>

        {/* 4. RECOMMENDED */}
        <section>
          <SectionHeader
            eyebrow="Handpicked For You"
            title="Recommended Movies"
            href="/movies"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {recommended.slice(0, 5).map((m) => (
              <MovieCard key={m.id} movie={m} />
            ))}
          </div>
        </section>

        {/* 5. POPULAR CINEMAS (Dynamic per selected city) */}
        <section>
          <SectionHeader
            eyebrow={`${cityCinemas.length} Venues Configured in ${selectedCity?.name || "Kochi"}`}
            title={`Popular Cinemas in ${selectedCity?.name || "Kochi"}`}
            href="/cinemas"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {cityCinemas.slice(0, 6).map((c) => (
              <Link
                key={c.id}
                href={`/cinemas/${c.slug}`}
                className="group glass-card overflow-hidden transition-all duration-300 hover:border-accent/40 hover:-translate-y-1"
              >
                <div className="relative h-36 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.imageUrl}
                    alt={c.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#182235] via-[#182235]/30 to-transparent" />
                  <span className="absolute top-3 right-3 rounded-lg bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-md border border-amber-400/20">
                    Demo Listing
                  </span>
                </div>
                <div className="p-5 -mt-4 relative">
                  <h3 className="font-display text-base font-bold text-white group-hover:text-accent transition">
                    {c.name}
                  </h3>
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-400 line-clamp-2">
                    <MapPin className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" />
                    {c.address}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.facilities.slice(0, 3).map((f) => (
                      <span key={f} className="rounded-md bg-white/[0.06] border border-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 6. SPECIAL OFFERS */}
        <section>
          <SectionHeader
            eyebrow="Instant Savings"
            title="Special Offers & Promo Codes"
            href="/offers"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {cityCoupons.map((cpn) => (
              <div
                key={cpn.id}
                className="glass-card relative overflow-hidden p-5 border-dashed border-accent/40 hover:border-accent transition"
              >
                <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-accent/15 blur-xl" />
                <div className="flex items-center gap-2 text-accent text-xs font-bold uppercase tracking-wider">
                  <Tag className="h-3.5 w-3.5" />
                  {cpn.discountType === "percentage"
                    ? `${cpn.discountValue}% OFF`
                    : `₹${cpn.discountValue} OFF`}
                </div>
                <h3 className="mt-2 font-display text-base font-bold text-white">{cpn.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{cpn.description}</p>
                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-[#0D1322] border border-white/10 px-3 py-2">
                  <code className="text-xs font-bold tracking-widest text-success">{cpn.code}</code>
                  <button
                    onClick={() => copyCode(cpn.code)}
                    className="text-xs font-semibold text-accent hover:text-accent-hover"
                  >
                    Copy
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 7. MOVIES BY LANGUAGE */}
        <section>
          <SectionHeader eyebrow="Browse Catalog" title="Movies by Language" />
          <div className="flex flex-wrap gap-2 mb-6">
            {["All", ...LANGUAGES].map((lang) => (
              <button
                key={lang}
                onClick={() => setSelectedLang(lang)}
                className={`rounded-xl px-4 py-2 text-sm font-medium transition ${
                  selectedLang === lang
                    ? "bg-accent text-white shadow-glow-soft"
                    : "bg-white/[0.05] border border-white/10 text-slate-300 hover:bg-white/10"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {filteredByLang.slice(0, 5).map((m) => (
              <MovieCard key={m.id} movie={m} compact />
            ))}
          </div>
        </section>

        {/* 8. MOVIES BY GENRE */}
        <section>
          <SectionHeader eyebrow="Find Your Vibe" title="Movies by Genre" />
          <div className="flex flex-wrap gap-2 mb-6">
            {["All", ...GENRES].map((g) => (
              <button
                key={g}
                onClick={() => setSelectedGenre(g)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedGenre === g
                    ? "bg-white text-[#080B14] font-bold"
                    : "bg-[#182235] border border-white/10 text-slate-300 hover:border-accent/50"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
            {filteredByGenre.slice(0, 5).map((m) => (
              <MovieCard key={m.id} movie={m} compact />
            ))}
          </div>
        </section>

        {/* 9. COMING SOON / UPCOMING RELEASES */}
        <section>
          <SectionHeader
            eyebrow="Mark Your Calendar"
            title="Coming Soon & Upcoming Releases"
            href="/movies?status=coming_soon"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {comingSoon.map((m) => (
              <div key={m.id} className="space-y-2">
                <MovieCard movie={m} />
                <div className="flex items-center gap-1.5 text-xs text-slate-400 px-1">
                  <Calendar className="h-3.5 w-3.5 text-accent" />
                  Expected: {formatShortDate(m.releaseDate)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 10. POPULAR EVENTS */}
        <section>
          <SectionHeader
            eyebrow="Beyond The Screen"
            title="Popular Events & Experiences"
            href="/events"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {cityEvents.slice(0, 3).map((e) => (
              <Link
                key={e.id}
                href={`/events/${e.slug}`}
                className="group glass-card overflow-hidden hover:border-accent/40 transition-all hover:-translate-y-1"
              >
                <div className="relative h-44 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.imageUrl} alt={e.title} className="h-full w-full object-cover group-hover:scale-105 transition duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#182235] via-transparent to-black/20" />
                  <span className="absolute top-3 left-3 rounded-lg bg-purple-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    {e.category}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-display text-lg font-bold text-white group-hover:text-accent transition">
                    {e.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">{e.venue}</p>
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className="font-semibold text-white">{formatCurrency(e.price)}</span>
                    <span className="text-xs text-accent flex items-center gap-1">
                      Book Pass <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 11. CUSTOMER REVIEWS */}
        <section>
          <SectionHeader eyebrow="Audience Buzz" title="Customer Reviews" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {reviews.slice(0, 3).map((r) => (
              <div key={r.id} className="glass-card p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-4 w-4 ${idx < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-600"}`}
                      />
                    ))}
                  </div>
                  {r.isVerifiedBooking && (
                    <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[10px] font-semibold text-success">
                      Verified Guest
                    </span>
                  )}
                </div>
                <h4 className="font-display font-bold text-white">{r.title}</h4>
                <p className="text-sm text-slate-300 leading-relaxed">{r.comment}</p>
                <p className="text-xs text-slate-500 pt-1">— {r.userName}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 12. FAQS */}
        <section className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <span className="text-xs font-bold uppercase tracking-widest text-accent">Got Questions?</span>
            <h2 className="font-display text-3xl font-bold text-white mt-1">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="glass-card overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-white hover:text-accent transition"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${isOpen ? "rotate-180 text-accent" : "text-slate-400"}`} />
                  </button>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <p className="px-5 pb-4 text-sm text-slate-400 leading-relaxed">
                          {faq.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {heroMovie && (
        <TrailerModal
          open={trailerOpen}
          title={heroMovie.title}
          trailerUrl={heroMovie.trailerUrl}
          onClose={() => setTrailerOpen(false)}
        />
      )}
    </div>
  );
}

function SectionHeader({
  eyebrow,
  title,
  href,
  icon,
}: {
  eyebrow: string;
  title: string;
  href?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
          {icon || <Film className="h-3.5 w-3.5" />}
          {eyebrow}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-300 hover:text-accent transition shrink-0"
        >
          View All <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
