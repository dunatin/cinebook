"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  Building2,
  Coffee,
  Download,
  Film,
  HeadphonesIcon,
  MapPin,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Tag,
  Ticket,
  Trash2,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "@/components/AppProvider";
import { formatCurrency, formatShortDate } from "@/lib/utils";
import type {
  Cinema,
  City,
  Coupon,
  FoodItem,
  Movie,
  NotificationLog,
  PublicUser,
  SiteSettings,
  SupportTicket,
} from "@/lib/types";

type AdminTab =
  | "overview"
  | "movies"
  | "cities"
  | "cinemas"
  | "bookings"
  | "food"
  | "coupons"
  | "notifications"
  | "support"
  | "customers"
  | "settings";

interface AnalyticsResp {
  kpis: {
    totalRevenue: number;
    totalBookings: number;
    confirmedBookings: number;
    totalCustomers: number;
    totalMovies: number;
    totalCinemas: number;
    totalTicketsSold: number;
    todaysBookings: number;
  };
  cityRevenue: Array<{ city: string; revenue: number; bookings: number }>;
  moviePopularity: Array<{ movie: string; revenue: number; tickets: number }>;
  dailyTrend: Array<{ date: string; revenue: number; bookings: number }>;
  integrations: Record<string, string>;
}

interface AdminBooking {
  id: string;
  bookingCode: string;
  customerName: string;
  customerEmail: string;
  movieTitle: string;
  cinemaName: string;
  cityName: string;
  seatCodes: string[];
  finalAmount: number;
  paymentStatus: string;
  bookingStatus: string;
  createdAt: string;
}

export default function AdminDashboardPage() {
  const { user, authLoading, toast } = useApp();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [analytics, setAnalytics] = useState<AnalyticsResp | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [food, setFood] = useState<FoodItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [support, setSupport] = useState<SupportTicket[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);

  // Quick-add form states
  const [newMovieTitle, setNewMovieTitle] = useState("");
  const [newMovieDesc, setNewMovieDesc] = useState("");
  const [newCinemaName, setNewCinemaName] = useState("");
  const [newCinemaCity, setNewCinemaCity] = useState("city-kochi");
  const [newCinemaAddr, setNewCinemaAddr] = useState("");
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponVal, setNewCouponVal] = useState(100);
  const [newFoodName, setNewFoodName] = useState("");
  const [newFoodPrice, setNewFoodPrice] = useState(199);

  const isAdmin = user?.role === "super_admin";

  const loadAll = useCallback(async () => {
    const [aR, mR, ctR, cR, bR, fR, cpR, nR, spR, uR, stR] = await Promise.all([
      fetch("/api/analytics"),
      fetch("/api/movies"),
      fetch("/api/cities?all=1"),
      fetch("/api/cinemas?all=1"),
      fetch("/api/bookings?scope=all"),
      fetch("/api/food?all=1"),
      fetch("/api/coupons?all=1"),
      fetch("/api/notifications"),
      fetch("/api/support"),
      fetch("/api/admin/users"),
      fetch("/api/settings"),
    ]);
    if (aR.ok) setAnalytics(await aR.json());
    if (mR.ok) setMovies((await mR.json()).movies || []);
    if (ctR.ok) setCities((await ctR.json()).cities || []);
    if (cR.ok) setCinemas((await cR.json()).cinemas || []);
    if (bR.ok) setBookings((await bR.json()).bookings || []);
    if (fR.ok) setFood((await fR.json()).items || []);
    if (cpR.ok) setCoupons((await cpR.json()).coupons || []);
    if (nR.ok) setNotifications((await nR.json()).notifications || []);
    if (spR.ok) setSupport((await spR.json()).tickets || []);
    if (uR.ok) setUsers((await uR.json()).users || []);
    if (stR.ok) setSettings((await stR.json()).settings || null);
  }, []);

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, loadAll]);

  if (authLoading) return <div className="mx-auto max-w-7xl px-4 py-12"><div className="skeleton h-80" /></div>;

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="glass-card p-8 space-y-4">
          <ShieldAlert className="h-12 w-12 text-accent mx-auto" />
          <h1 className="font-display text-2xl font-bold text-white">Super Admin Required</h1>
          <p className="text-sm text-slate-400">
            Please sign in with the Super Admin account (`admin@cinebook.demo`) to access platform management.
          </p>
          <Link href="/auth/login" className="btn-primary">Sign In as Admin</Link>
        </div>
      </div>
    );
  }

  const addMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/movies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newMovieTitle, description: newMovieDesc, status: "now_showing" }),
    });
    if (res.ok) {
      setNewMovieTitle("");
      setNewMovieDesc("");
      toast("Movie added to catalog!", "success");
      loadAll();
    }
  };

  const deleteMovie = async (id: string) => {
    const res = await fetch(`/api/movies/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast("Movie removed.", "info");
      loadAll();
    }
  };

  const addCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/cinemas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCinemaName, cityId: newCinemaCity, address: newCinemaAddr }),
    });
    if (res.ok) {
      setNewCinemaName("");
      setNewCinemaAddr("");
      toast("Cinema & default screen created!", "success");
      loadAll();
    }
  };

  const toggleCity = async (c: City) => {
    const res = await fetch(`/api/cities/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    if (res.ok) {
      toast(`${c.name} ${c.isActive ? "deactivated" : "activated"}.`, "success");
      loadAll();
    }
  };

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCouponCode,
        title: `Promo ${newCouponCode}`,
        description: `Flat ₹${newCouponVal} discount`,
        discountType: "fixed",
        discountValue: newCouponVal,
        minBookingAmount: 300,
      }),
    });
    if (res.ok) {
      setNewCouponCode("");
      toast("Coupon created!", "success");
      loadAll();
    }
  };

  const addFood = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/food", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFoodName, price: newFoodPrice, category: "Snacks", description: "Fresh theatre snack" }),
    });
    if (res.ok) {
      setNewFoodName("");
      toast("Food item added!", "success");
      loadAll();
    }
  };

  const retryNotif = async (id: string) => {
    const res = await fetch(`/api/notifications/${id}/retry`, { method: "POST" });
    if (res.ok) {
      toast("Notification retry dispatched.", "success");
      loadAll();
    }
  };

  const resolveSupport = async (id: string) => {
    const res = await fetch(`/api/support/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "resolved" }),
    });
    if (res.ok) {
      toast("Support ticket marked resolved.", "success");
      loadAll();
    }
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) toast("Website settings saved!", "success");
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "movies", label: "Movies", icon: Film },
    { id: "cities", label: "Cities", icon: MapPin },
    { id: "cinemas", label: "Cinemas", icon: Building2 },
    { id: "bookings", label: "Bookings", icon: Ticket },
    { id: "food", label: "Food", icon: Coffee },
    { id: "coupons", label: "Offers", icon: Tag },
    { id: "notifications", label: "Logs", icon: Bell },
    { id: "support", label: "Support", icon: HeadphonesIcon },
    { id: "customers", label: "Users", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-purple-400">
            <Shield className="h-3.5 w-3.5" /> Cinebook Command Center
          </span>
          <h1 className="font-display text-3xl font-extrabold text-white mt-1">
            Super Admin Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={loadAll} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <a href="/api/analytics?format=csv" className="btn-primary text-xs">
            <Download className="h-3.5 w-3.5" /> Export Bookings CSV
          </a>
        </div>
      </div>

      {/* Integration Status Pills */}
      {analytics?.integrations && (
        <div className="flex flex-wrap gap-2 text-[11px]">
          {Object.entries(analytics.integrations).map(([k, v]) => (
            <span
              key={k}
              className="rounded-full border border-white/10 bg-[#111827] px-3 py-1 text-slate-300"
            >
              <strong className="uppercase text-white">{k}:</strong>{" "}
              <span className={v.includes("live") ? "text-success" : "text-amber-300"}>{v}</span>
            </span>
          ))}
        </div>
      )}

      {/* Horizontal Nav Tabs */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id ? "bg-accent text-white shadow-glow-soft" : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Revenue", val: formatCurrency(analytics?.kpis.totalRevenue || 0) },
              { label: "Confirmed Bookings", val: analytics?.kpis.confirmedBookings || 0 },
              { label: "Tickets Sold", val: analytics?.kpis.totalTicketsSold || 0 },
              { label: "Today's Bookings", val: analytics?.kpis.todaysBookings || 0 },
              { label: "Customers", val: analytics?.kpis.totalCustomers || 0 },
              { label: "Movies in Catalog", val: analytics?.kpis.totalMovies || 0 },
              { label: "Configured Cinemas", val: analytics?.kpis.totalCinemas || 0 },
              { label: "Active Cities", val: cities.filter((c) => c.isActive).length },
            ].map((k) => (
              <div key={k.label} className="glass-card p-5">
                <div className="text-xs text-slate-400">{k.label}</div>
                <div className="font-display text-2xl font-extrabold text-white mt-1">{k.val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6">
              <h3 className="font-display font-bold text-white mb-4">Daily Revenue Trend</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics?.dailyTrend || []}>
                    <XAxis dataKey="date" stroke="#64748B" fontSize={12} />
                    <YAxis stroke="#64748B" fontSize={12} />
                    <Tooltip contentStyle={{ background: "#0F172A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                    <Area type="monotone" dataKey="revenue" stroke="#F84464" fill="#F84464" fillOpacity={0.2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="glass-card p-6">
              <h3 className="font-display font-bold text-white mb-4">City-Wise Revenue</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.cityRevenue || []}>
                    <XAxis dataKey="city" stroke="#64748B" fontSize={12} />
                    <YAxis stroke="#64748B" fontSize={12} />
                    <Tooltip contentStyle={{ background: "#0F172A", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                    <Bar dataKey="revenue" fill="#9333EA" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MOVIES */}
      {tab === "movies" && (
        <div className="space-y-5">
          <form onSubmit={addMovie} className="glass-card p-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={newMovieTitle} onChange={(e) => setNewMovieTitle(e.target.value)} placeholder="New movie title" className="input-dark" required />
            <input value={newMovieDesc} onChange={(e) => setNewMovieDesc(e.target.value)} placeholder="Short synopsis" className="input-dark" required />
            <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add Movie</button>
          </form>
          <div className="glass-card p-5 overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[600px]">
              <thead className="border-b border-white/10 text-xs text-slate-400 uppercase">
                <tr><th className="py-2">Movie</th><th>Status</th><th>Languages</th><th>Rating</th><th></th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {movies.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 font-semibold text-white">{m.title}</td>
                    <td className="text-xs uppercase text-accent">{m.status.replace("_", " ")}</td>
                    <td className="text-xs text-slate-400">{m.languages.join(", ")}</td>
                    <td className="text-xs">{m.rating.toFixed(1)}</td>
                    <td className="text-right">
                      <button onClick={() => deleteMovie(m.id)} className="text-slate-500 hover:text-error p-1"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CITIES */}
      {tab === "cities" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {cities.map((c) => (
            <div key={c.id} className="glass-card p-4 space-y-2">
              <div className="font-bold text-white">{c.name}</div>
              <div className="text-xs text-slate-400">{c.state}</div>
              <button
                onClick={() => toggleCity(c)}
                className={`w-full rounded-lg py-1 text-xs font-semibold ${c.isActive ? "bg-success/15 text-success" : "bg-error/15 text-error"}`}
              >
                {c.isActive ? "Active" : "Inactive"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CINEMAS */}
      {tab === "cinemas" && (
        <div className="space-y-5">
          <form onSubmit={addCinema} className="glass-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
            <input value={newCinemaName} onChange={(e) => setNewCinemaName(e.target.value)} placeholder="Cinema name" className="input-dark" required />
            <select value={newCinemaCity} onChange={(e) => setNewCinemaCity(e.target.value)} className="input-dark">
              {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input value={newCinemaAddr} onChange={(e) => setNewCinemaAddr(e.target.value)} placeholder="Full address" className="input-dark" required />
            <button type="submit" className="btn-primary"><Plus className="h-4 w-4" /> Add Venue</button>
          </form>
          <div className="glass-card p-5 overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[600px]">
              <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                <tr><th className="py-2">Venue</th><th>City</th><th>Address</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {cinemas.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 font-semibold text-white">{c.name}</td>
                    <td className="text-xs text-accent">{cities.find((ct) => ct.id === c.cityId)?.name}</td>
                    <td className="text-xs text-slate-400">{c.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BOOKINGS */}
      {tab === "bookings" && (
        <div className="glass-card p-5 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[760px]">
            <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
              <tr><th className="py-2">Code</th><th>Customer</th><th>Movie</th><th>City / Venue</th><th>Seats</th><th>Total</th><th>Status</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-2.5 font-mono text-xs text-accent">{b.bookingCode}</td>
                  <td className="text-xs">{b.customerName}<br /><span className="text-slate-500">{b.customerEmail}</span></td>
                  <td className="font-medium text-white">{b.movieTitle}</td>
                  <td className="text-xs text-slate-400">{b.cityName} • {b.cinemaName}</td>
                  <td className="text-xs text-success font-semibold">{b.seatCodes.join(", ")}</td>
                  <td className="font-semibold">{formatCurrency(b.finalAmount)}</td>
                  <td><span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase">{b.bookingStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* FOOD */}
      {tab === "food" && (
        <div className="space-y-5">
          <form onSubmit={addFood} className="glass-card p-5 flex flex-col sm:flex-row gap-3">
            <input value={newFoodName} onChange={(e) => setNewFoodName(e.target.value)} placeholder="Item name" className="input-dark" required />
            <input type="number" value={newFoodPrice} onChange={(e) => setNewFoodPrice(Number(e.target.value))} placeholder="Price ₹" className="input-dark sm:w-32" required />
            <button type="submit" className="btn-primary whitespace-nowrap"><Plus className="h-4 w-4" /> Add Snack</button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {food.map((f) => (
              <div key={f.id} className="glass-card p-4">
                <div className="text-xs text-accent uppercase">{f.category}</div>
                <div className="font-bold text-white mt-0.5">{f.name}</div>
                <div className="text-sm font-semibold text-success mt-1">{formatCurrency(f.price)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === "coupons" && (
        <div className="space-y-5">
          <form onSubmit={addCoupon} className="glass-card p-5 flex flex-col sm:flex-row gap-3">
            <input value={newCouponCode} onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())} placeholder="COUPONCODE" className="input-dark uppercase" required />
            <input type="number" value={newCouponVal} onChange={(e) => setNewCouponVal(Number(e.target.value))} placeholder="Flat ₹ off" className="input-dark sm:w-36" required />
            <button type="submit" className="btn-primary whitespace-nowrap"><Plus className="h-4 w-4" /> Create Coupon</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coupons.map((c) => (
              <div key={c.id} className="glass-card p-4 flex justify-between items-center">
                <div>
                  <code className="text-success font-bold">{c.code}</code>
                  <div className="text-sm text-white">{c.title}</div>
                  <div className="text-xs text-slate-400">Used {c.usedCount}/{c.usageLimit}</div>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] uppercase">{c.isActive ? "Active" : "Paused"}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {tab === "notifications" && (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-accent">{n.channel} • {n.status}</span>
                <div className="text-sm font-semibold text-white">{n.subject || n.messagePreview}</div>
                <div className="text-xs text-slate-400">{n.recipient} • Attempts: {n.attempts}</div>
              </div>
              <button onClick={() => retryNotif(n.id)} className="btn-secondary !py-1.5 text-xs">
                Retry
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUPPORT */}
      {tab === "support" && (
        <div className="space-y-3">
          {support.map((t) => (
            <div key={t.id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-accent">{t.ticketCode} • {t.category} • {t.status}</span>
                <div className="font-semibold text-white mt-0.5">{t.subject}</div>
                <div className="text-xs text-slate-400 mt-0.5">{t.name} ({t.email}) — {t.message}</div>
              </div>
              {t.status !== "resolved" && (
                <button onClick={() => resolveSupport(t.id)} className="btn-primary !py-1.5 text-xs shrink-0">
                  Mark Resolved
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* USERS */}
      {tab === "customers" && (
        <div className="glass-card p-5 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[600px]">
            <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
              <tr><th className="py-2">Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-semibold text-white">{u.fullName}</td>
                  <td className="text-xs text-slate-400">{u.email}</td>
                  <td><span className="rounded-full bg-purple-500/20 text-purple-300 px-2.5 py-0.5 text-[10px] uppercase font-bold">{u.role}</span></td>
                  <td className="text-xs text-slate-500">{formatShortDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SETTINGS */}
      {tab === "settings" && settings && (
        <form onSubmit={saveSettings} className="glass-card p-6 max-w-2xl space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Platform Configuration</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Seat Lock Duration (seconds)</label>
              <input
                type="number"
                value={settings.seatLockSeconds}
                onChange={(e) => setSettings({ ...settings, seatLockSeconds: Number(e.target.value) })}
                className="input-dark"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Max Seats Per Booking</label>
              <input
                type="number"
                value={settings.maxSeatsPerBooking}
                onChange={(e) => setSettings({ ...settings, maxSeatsPerBooking: Number(e.target.value) })}
                className="input-dark"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Convenience Fee (%)</label>
              <input
                type="number"
                value={settings.convenienceFeePercent}
                onChange={(e) => setSettings({ ...settings, convenienceFeePercent: Number(e.target.value) })}
                className="input-dark"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Cancellation Refund (%)</label>
              <input
                type="number"
                value={settings.cancellationRefundPercent}
                onChange={(e) => setSettings({ ...settings, cancellationRefundPercent: Number(e.target.value) })}
                className="input-dark"
              />
            </div>
          </div>
          <button type="submit" className="btn-primary">Save Website Settings</button>
        </form>
      )}
    </div>
  );
}
