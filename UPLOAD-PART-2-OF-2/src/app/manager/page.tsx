"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  CalendarPlus,
  Download,
  QrCode,
  ShieldAlert,
  Ticket,
} from "lucide-react";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/components/AppProvider";
import { formatCurrency, formatShortDate, formatShowtime } from "@/lib/utils";
import type { Cinema, Movie, Screen } from "@/lib/types";

interface AnalyticsData {
  kpis: {
    totalRevenue: number;
    totalBookings: number;
    confirmedBookings: number;
    totalCinemas: number;
    totalTicketsSold: number;
    todaysBookings: number;
  };
  dailyTrend: Array<{ date: string; revenue: number; bookings: number }>;
}

interface ScopedBooking {
  id: string;
  bookingCode: string;
  customerName: string;
  movieTitle: string;
  cinemaName: string;
  seatCodes: string[];
  finalAmount: number;
  bookingStatus: string;
  startsAt: string;
}

export default function TheatreManagerPage() {
  const { user, authLoading, toast } = useApp();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [screens, setScreens] = useState<Screen[]>([]);
  const [bookings, setBookings] = useState<ScopedBooking[]>([]);

  const [newCinemaId, setNewCinemaId] = useState("");
  const [newScreenId, setNewScreenId] = useState("");
  const [newMovieId, setNewMovieId] = useState("");
  const [newStartsAt, setNewStartsAt] = useState("");
  const [priceRegular, setPriceRegular] = useState(190);
  const [pricePremium, setPricePremium] = useState(290);
  const [priceRecliner, setPriceRecliner] = useState(430);

  const allowed = user && (user.role === "theatre_manager" || user.role === "super_admin");

  const loadAll = useCallback(async () => {
    if (!user) return;
    const [aRes, cRes, mRes, sRes, bRes] = await Promise.all([
      fetch("/api/analytics?scope=cinema"),
      fetch("/api/cinemas"),
      fetch("/api/movies"),
      fetch("/api/screens"),
      fetch("/api/bookings?scope=cinema"),
    ]);
    if (aRes.ok) setAnalytics(await aRes.json());
    if (cRes.ok) {
      const all: Cinema[] = (await cRes.json()).cinemas || [];
      const mine =
        user.role === "super_admin"
          ? all
          : all.filter((c) => user.assignedCinemaIds.includes(c.id));
      setCinemas(mine);
      if (mine[0] && !newCinemaId) setNewCinemaId(mine[0].id);
    }
    if (mRes.ok) {
      const ms: Movie[] = (await mRes.json()).movies || [];
      setMovies(ms);
      if (ms[0] && !newMovieId) setNewMovieId(ms[0].id);
    }
    if (sRes.ok) setScreens((await sRes.json()).screens || []);
    if (bRes.ok) setBookings((await bRes.json()).bookings || []);
  }, [user, newCinemaId, newMovieId]);

  useEffect(() => {
    if (allowed) loadAll();
  }, [allowed, loadAll]);

  const activeScreens = screens.filter((s) => s.cinemaId === newCinemaId);

  const handleAddShowtime = async (e: React.FormEvent) => {
    e.preventDefault();
    const scrId = newScreenId || activeScreens[0]?.id;
    const res = await fetch("/api/showtimes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cinemaId: newCinemaId,
        screenId: scrId,
        movieId: newMovieId,
        startsAt: new Date(newStartsAt).toISOString(),
        priceRegular,
        pricePremium,
        priceRecliner,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Failed to add showtime.", "error");
      return;
    }
    toast("Showtime created successfully!", "success");
    setNewStartsAt("");
    loadAll();
  };

  if (authLoading) return <div className="mx-auto max-w-6xl px-4 py-12"><div className="skeleton h-64" /></div>;

  if (!allowed) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass-card p-8 space-y-4">
          <ShieldAlert className="h-12 w-12 text-amber-400 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-white">Theatre Manager Access Only</h1>
          <p className="text-sm text-slate-400">
            Sign in with a Theatre Manager account (`manager@cinebook.demo`) to manage your assigned theatres.
          </p>
          <Link href="/auth/login" className="btn-primary">Go to Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-400">
            <Building2 className="h-3.5 w-3.5" /> Scoped Theatre Portal
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-1">Theatre Manager Dashboard</h1>
          <p className="text-xs text-slate-400 mt-1">
            Strictly scoped to {cinemas.length} assigned theatre{cinemas.length === 1 ? "" : "s"}:{" "}
            {cinemas.map((c) => c.name).slice(0, 3).join(", ")}
            {cinemas.length > 3 ? ` +${cinemas.length - 3} more` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/verify" className="btn-secondary text-xs">
            <QrCode className="h-4 w-4 text-success" /> QR Verify
          </Link>
          <a href="/api/analytics?scope=cinema&format=csv" className="btn-primary text-xs">
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Theatre Revenue", val: formatCurrency(analytics?.kpis.totalRevenue || 0) },
          { label: "Tickets Sold", val: analytics?.kpis.totalTicketsSold || 0 },
          { label: "Assigned Venues", val: cinemas.length },
          { label: "Total Bookings", val: analytics?.kpis.totalBookings || 0 },
        ].map((k) => (
          <div key={k.label} className="glass-card p-5">
            <div className="text-xs text-slate-400">{k.label}</div>
            <div className="font-display text-2xl font-extrabold text-white mt-1">{k.val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Revenue Chart */}
        <div className="lg:col-span-7 glass-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-accent" /> 7-Day Venue Revenue
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.dailyTrend || []}>
                <XAxis dataKey="date" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip contentStyle={{ background: "#0F172A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                <Bar dataKey="revenue" fill="#F84464" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Overlap-Safe Add Showtime */}
        <form onSubmit={handleAddShowtime} className="lg:col-span-5 glass-card p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-accent" /> Schedule Showtime
          </h2>
          <p className="text-[11px] text-slate-400">
            Overlap detection automatically enforces each screen&apos;s turnaround cleaning interval.
          </p>
          <select value={newCinemaId} onChange={(e) => setNewCinemaId(e.target.value)} className="input-dark text-sm">
            {cinemas.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={newScreenId || activeScreens[0]?.id || ""} onChange={(e) => setNewScreenId(e.target.value)} className="input-dark text-sm">
            {activeScreens.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.totalSeats} seats)</option>)}
          </select>
          <select value={newMovieId} onChange={(e) => setNewMovieId(e.target.value)} className="input-dark text-sm">
            {movies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
          <input type="datetime-local" value={newStartsAt} onChange={(e) => setNewStartsAt(e.target.value)} className="input-dark text-sm" required />
          <div className="grid grid-cols-3 gap-2">
            <input type="number" value={priceRegular} onChange={(e) => setPriceRegular(Number(e.target.value))} placeholder="Reg ₹" className="input-dark text-xs" />
            <input type="number" value={pricePremium} onChange={(e) => setPricePremium(Number(e.target.value))} placeholder="Prem ₹" className="input-dark text-xs" />
            <input type="number" value={priceRecliner} onChange={(e) => setPriceRecliner(Number(e.target.value))} placeholder="Rec ₹" className="input-dark text-xs" />
          </div>
          <button type="submit" className="btn-primary w-full">Add Showtime</button>
        </form>
      </div>

      {/* Bookings Table */}
      <div className="glass-card p-6 overflow-x-auto">
        <h2 className="font-display text-lg font-bold text-white flex items-center gap-2 mb-4">
          <Ticket className="h-5 w-5 text-accent" /> Venue Bookings ({bookings.length})
        </h2>
        <table className="w-full text-left text-sm min-w-[680px]">
          <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
            <tr>
              <th className="py-2.5">Code</th>
              <th>Guest</th>
              <th>Movie</th>
              <th>Venue</th>
              <th>Showtime</th>
              <th>Seats</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06]">
            {bookings.map((b) => (
              <tr key={b.id} className="text-slate-300">
                <td className="py-3 font-mono text-xs text-accent">{b.bookingCode}</td>
                <td>{b.customerName}</td>
                <td className="font-medium text-white">{b.movieTitle}</td>
                <td className="text-xs">{b.cinemaName}</td>
                <td className="text-xs">{formatShortDate(b.startsAt)} {formatShowtime(b.startsAt)}</td>
                <td className="text-xs font-semibold text-success">{b.seatCodes.join(", ")}</td>
                <td>{formatCurrency(b.finalAmount)}</td>
                <td><span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase">{b.bookingStatus}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
