"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Heart,
  LogOut,
  Mail,
  QrCode,
  Tag,
  Ticket,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { formatCurrency, formatShortDate, formatShowtime } from "@/lib/utils";
import type { Cinema, Coupon, Movie, NotificationLog } from "@/lib/types";

interface EnrichedBooking {
  id: string;
  bookingCode: string;
  movieTitle: string;
  moviePoster: string;
  cinemaName: string;
  cityName: string;
  screenName: string;
  startsAt: string;
  seatCodes: string[];
  finalAmount: number;
  paymentStatus: string;
  bookingStatus: string;
  verificationToken: string;
  refundAmount?: number;
}

type Tab = "bookings" | "profile" | "favorites" | "offers" | "notifications";

export default function CustomerDashboardPage() {
  const { user, authLoading, logout, refreshUser, toast, favoriteMovieIds, favoriteCinemaIds } = useApp();
  const [tab, setTab] = useState<Tab>("bookings");
  const [bookings, setBookings] = useState<EnrichedBooking[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [cinemas, setCinemas] = useState<Cinema[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [waConsent, setWaConsent] = useState(false);

  const loadData = useCallback(async () => {
    const [bRes, mRes, cRes, oRes, nRes] = await Promise.all([
      fetch("/api/bookings"),
      fetch("/api/movies"),
      fetch("/api/cinemas"),
      fetch("/api/coupons"),
      fetch("/api/notifications"),
    ]);
    if (bRes.ok) setBookings((await bRes.json()).bookings || []);
    if (mRes.ok) setMovies((await mRes.json()).movies || []);
    if (cRes.ok) setCinemas((await cRes.json()).cinemas || []);
    if (oRes.ok) setCoupons((await oRes.json()).coupons || []);
    if (nRes.ok) setNotifications((await nRes.json()).notifications || []);
  }, []);

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName);
      setProfilePhone(user.phone || "");
      setWaConsent(user.whatsappConsent);
      loadData();
    }
  }, [user, loadData]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 space-y-4">
        <div className="skeleton h-20 w-full" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-5">
        <div className="glass-card p-8 space-y-4">
          <Ticket className="h-12 w-12 text-accent mx-auto" />
          <h1 className="font-display text-2xl font-bold text-white">Sign In to View Bookings</h1>
          <p className="text-sm text-slate-400">
            Access your tickets, QR codes, saved movies, favourite cinemas, and notifications.
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/auth/login" className="btn-primary">Sign In</Link>
            <Link href="/auth/signup" className="btn-secondary">Sign Up</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName: profileName, phone: profilePhone, whatsappConsent: waConsent }),
    });
    if (res.ok) {
      await refreshUser();
      toast("Profile updated!", "success");
    }
  };

  const handleCancel = async (id: string) => {
    const res = await fetch(`/api/bookings/${id}/cancel`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      toast(data.error || "Could not cancel booking.", "error");
      return;
    }
    toast(`Booking cancelled. Refund initiated: ₹${data.booking.refundAmount}`, "success");
    loadData();
  };

  const handleResend = async (id: string) => {
    const res = await fetch(`/api/bookings/${id}/resend`, { method: "POST" });
    if (res.ok) {
      toast("Confirmation email/WhatsApp re-queued!", "success");
      loadData();
    }
  };

  const savedMovies = movies.filter((m) => favoriteMovieIds.includes(m.id));
  const savedCinemas = cinemas.filter((c) => favoriteCinemaIds.includes(c.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="glass-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-purple-600 font-display text-2xl font-bold text-white">
            {user.fullName.charAt(0)}
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-white">{user.fullName}</h1>
            <p className="text-xs text-slate-400">{user.email} • Role: <span className="text-accent capitalize">{user.role.replace("_", " ")}</span></p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/support" className="btn-secondary text-xs">Help & Support</Link>
          <button onClick={logout} className="btn-secondary text-xs text-rose-400">
            <LogOut className="h-3.5 w-3.5" /> Logout
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "bookings", label: `My Bookings (${bookings.length})`, icon: Ticket },
          { id: "favorites", label: "Saved Movies & Cinemas", icon: Heart },
          { id: "offers", label: "Offers", icon: Tag },
          { id: "notifications", label: "Notifications", icon: Bell },
          { id: "profile", label: "My Profile", icon: UserIcon },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                tab === t.id ? "bg-accent text-white shadow-glow-soft" : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "bookings" && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="glass-card p-12 text-center space-y-3">
              <p className="text-slate-400">You have no bookings yet.</p>
              <Link href="/movies" className="btn-primary">Browse Movies</Link>
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="glass-card p-5 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between">
                <div className="flex gap-4">
                  {b.moviePoster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.moviePoster} alt={b.movieTitle} className="h-24 w-16 rounded-xl object-cover shrink-0" />
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold text-white">{b.movieTitle}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        b.bookingStatus === "confirmed"
                          ? "bg-success/15 text-success"
                          : b.bookingStatus === "cancelled"
                          ? "bg-error/15 text-error"
                          : "bg-warning/15 text-warning"
                      }`}>
                        {b.bookingStatus}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{b.cinemaName}, {b.cityName} • {b.screenName}</p>
                    <p className="text-xs text-slate-300">
                      {formatShortDate(b.startsAt)} at {formatShowtime(b.startsAt)} • Seats:{" "}
                      <strong className="text-success">{b.seatCodes.join(", ")}</strong>
                    </p>
                    <p className="text-xs text-slate-500">
                      ID: {b.bookingCode} • Paid: <strong className="text-white">{formatCurrency(b.finalAmount)}</strong>
                      {b.refundAmount ? ` • Refunded: ₹${b.refundAmount}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/tickets/${b.verificationToken}`} className="btn-primary !py-2 !px-3.5 text-xs">
                    <QrCode className="h-3.5 w-3.5" /> View Ticket / QR
                  </Link>
                  <button onClick={() => handleResend(b.id)} className="btn-secondary !py-2 !px-3 text-xs">
                    <Mail className="h-3.5 w-3.5" /> Resend
                  </button>
                  {b.bookingStatus === "confirmed" && (
                    <button onClick={() => handleCancel(b.id)} className="btn-secondary !py-2 !px-3 text-xs text-rose-400">
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "favorites" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Saved Movies ({savedMovies.length})</h2>
            {savedMovies.length === 0 ? (
              <p className="text-sm text-slate-400">No saved movies yet.</p>
            ) : (
              savedMovies.map((m) => (
                <Link key={m.id} href={`/movies/${m.slug}`} className="flex items-center gap-3 rounded-xl bg-[#0D1322] p-3 hover:border-accent border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.posterUrl} alt={m.title} className="h-14 w-10 rounded-lg object-cover" />
                  <div>
                    <div className="font-semibold text-white text-sm">{m.title}</div>
                    <div className="text-xs text-slate-400">{m.genres.join(" • ")}</div>
                  </div>
                </Link>
              ))
            )}
          </div>
          <div className="glass-card p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Favourite Cinemas ({savedCinemas.length})</h2>
            {savedCinemas.length === 0 ? (
              <p className="text-sm text-slate-400">No favourite cinemas yet.</p>
            ) : (
              savedCinemas.map((c) => (
                <Link key={c.id} href={`/cinemas/${c.slug}`} className="block rounded-xl bg-[#0D1322] p-3 border border-white/10 hover:border-accent">
                  <div className="font-semibold text-white text-sm">{c.name}</div>
                  <div className="text-xs text-slate-400">{c.address}</div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "offers" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {coupons.map((c) => (
            <div key={c.id} className="glass-card p-5 border-dashed border-accent/40">
              <div className="font-bold text-white">{c.title}</div>
              <p className="text-xs text-slate-400 mt-1">{c.description}</p>
              <code className="mt-3 inline-block rounded-lg bg-[#0D1322] px-3 py-1 text-xs font-bold text-success">
                {c.code}
              </code>
            </div>
          ))}
        </div>
      )}

      {tab === "notifications" && (
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <div className="glass-card p-8 text-sm text-slate-400">No notifications recorded yet.</div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-accent">{n.channel} • {n.status}</span>
                  <div className="text-sm font-semibold text-white">{n.subject || n.messagePreview}</div>
                  <div className="text-xs text-slate-400">{n.recipient}</div>
                </div>
                <span className="text-[11px] text-slate-500">{formatShortDate(n.createdAt)}</span>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "profile" && (
        <form onSubmit={handleSaveProfile} className="glass-card p-6 max-w-lg space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Edit Profile</h2>
          <input value={profileName} onChange={(e) => setProfileName(e.target.value)} className="input-dark" placeholder="Full Name" />
          <input value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} className="input-dark" placeholder="Phone Number" />
          <label className="flex items-center gap-2.5 text-sm text-slate-300">
            <input type="checkbox" checked={waConsent} onChange={(e) => setWaConsent(e.target.checked)} className="accent-[#F84464]" />
            WhatsApp booking notifications consent
          </label>
          <button type="submit" className="btn-primary">Save Changes</button>
        </form>
      )}
    </div>
  );
}
