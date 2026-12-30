import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Mail, MapPin, Phone, MonitorPlay } from "lucide-react";
import { readDb } from "@/lib/db";
import { formatShortDate, formatShowtime, getGoogleMapsUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function CinemaDetailsPage({ params }: { params: { slug: string } }) {
  const db = readDb();
  const cinema = db.cinemas.find((c) => c.slug === params.slug || c.id === params.slug);
  if (!cinema) notFound();

  const city = db.cities.find((ct) => ct.id === cinema.cityId);
  const screens = db.screens.filter((s) => s.cinemaId === cinema.id && s.isActive);
  const showtimes = db.showtimes.filter((s) => s.cinemaId === cinema.id && s.isActive);

  // Group showtimes by movie
  const byMovie = new Map<string, typeof showtimes>();
  for (const s of showtimes) {
    const arr = byMovie.get(s.movieId) || [];
    arr.push(s);
    byMovie.set(s.movieId, arr);
  }

  return (
    <div className="pb-16">
      <section className="relative h-64 sm:h-80 overflow-hidden border-b border-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cinema.imageUrl} alt={cinema.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080B14] via-[#080B14]/65 to-transparent" />
        <div className="relative mx-auto flex h-full max-w-7xl items-end px-4 pb-8 sm:px-6 lg:px-8">
          <div className="space-y-2">
            <span className="inline-block rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-md">
              {city?.name}, {cinema.state} • Configurable Demo Record
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {cinema.name}
            </h1>
            <p className="text-sm text-slate-300 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-accent" /> {cinema.address}
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6 lg:col-span-2 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Facilities & Screens</h2>
            <div className="flex flex-wrap gap-2">
              {cinema.facilities.map((f) => (
                <span key={f} className="rounded-lg bg-accent/10 border border-accent/25 px-3 py-1 text-xs font-medium text-accent-hover">
                  {f}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {screens.map((scr) => (
                <div key={scr.id} className="rounded-xl bg-[#0D1322] border border-white/10 p-4 flex items-center gap-3">
                  <MonitorPlay className="h-7 w-7 text-accent shrink-0" />
                  <div>
                    <div className="font-display font-bold text-white text-sm">{scr.name}</div>
                    <div className="text-xs text-slate-400">{scr.format} • {scr.totalSeats} seats</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">Contact & Directions</h2>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <Phone className="h-4 w-4 text-accent" /> {cinema.contactPhone}
            </p>
            <p className="text-sm text-slate-300 flex items-center gap-2">
              <Mail className="h-4 w-4 text-accent" /> {cinema.contactEmail}
            </p>
            <p className="text-xs text-slate-400">
              Coordinates: {cinema.latitude.toFixed(4)}, {cinema.longitude.toFixed(4)}
            </p>
            <a
              href={getGoogleMapsUrl(cinema.latitude, cinema.longitude, cinema.name)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary w-full mt-2 text-xs"
            >
              <ExternalLink className="h-4 w-4" /> Open in Google Maps
            </a>
          </div>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">Movies Playing Here</h2>
          {Array.from(byMovie.entries()).map(([movieId, shows]) => {
            const movie = db.movies.find((m) => m.id === movieId);
            if (!movie) return null;
            return (
              <div key={movieId} className="glass-card p-5 flex flex-col sm:flex-row gap-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={movie.posterUrl} alt={movie.title} className="w-24 h-36 rounded-xl object-cover shrink-0" />
                <div className="flex-1 space-y-3">
                  <div>
                    <Link href={`/movies/${movie.slug}`} className="font-display text-xl font-bold text-white hover:text-accent">
                      {movie.title}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {movie.genres.join(" • ")} | {movie.certification} | {movie.languages.join(", ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {shows.slice(0, 8).map((s) => (
                      <Link
                        key={s.id}
                        href={`/book/${s.id}`}
                        className="rounded-xl border border-success/40 bg-[#0D1322] px-3.5 py-2 text-center hover:bg-success/10 hover:border-success transition"
                      >
                        <div className="font-display text-sm font-bold text-white">
                          {formatShowtime(s.startsAt)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatShortDate(s.startsAt)} • ₹{s.priceRegular}+
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
