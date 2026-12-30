"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  Coffee,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Timer,
  X,
  XCircle,
} from "lucide-react";
import type { Cinema, City, FoodItem, Movie, Screen, SeatCategory, Showtime } from "@/lib/types";
import {
  expandRowSeats,
  formatCurrency,
  formatShortDate,
  formatShowtime,
  getPriceForCategory,
} from "@/lib/utils";
import { useApp } from "./AppProvider";

type Step = "seats" | "food" | "checkout";

interface BookingClientProps {
  showtime: Showtime;
  movie: Movie;
  cinema: Cinema;
  city: City;
  screen: Screen;
  foodItems: FoodItem[];
  convenienceFeePercent: number;
  gstPercent: number;
}

interface PendingOrderState {
  booking: { id: string; bookingCode: string; finalAmount: number; verificationToken: string };
  razorpayOrderId: string;
  keyId: string;
  mode: string;
  sandboxPayload?: { paymentId: string; signature: string };
}

export default function BookingClient({
  showtime,
  movie,
  cinema,
  city,
  screen,
  foodItems,
  convenienceFeePercent,
  gstPercent,
}: BookingClientProps) {
  const router = useRouter();
  const { user, toast } = useApp();

  const [step, setStep] = useState<Step>("seats");
  const [view3D, setView3D] = useState(true);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);
  const [lockedByOthers, setLockedByOthers] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [lockExpiresAt, setLockExpiresAt] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [locking, setLocking] = useState(false);
  const [hoveredSeat, setHoveredSeat] = useState<{
    code: string;
    category: SeatCategory;
    price: number;
    section: string;
  } | null>(null);

  // Food cart: foodId -> quantity
  const [foodCart, setFoodCart] = useState<Record<string, number>>({});

  // Coupon & Checkout state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<PendingOrderState | null>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  useEffect(() => {
    if (user) {
      setGuestName((prev) => prev || user.fullName);
      setGuestEmail((prev) => prev || user.email);
      setGuestPhone((prev) => prev || user.phone || "");
      setWhatsappOptIn(user.whatsappConsent);
    }
  }, [user]);

  const fetchSeatStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/showtimes/${showtime.id}/seats`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setBookedSeats(data.bookedSeats || []);
      setLockedByOthers(data.lockedByOthers || []);
      if (Array.isArray(data.myLockedSeats) && data.myLockedSeats.length > 0 && selectedSeats.length === 0) {
        setSelectedSeats(data.myLockedSeats);
        setLockExpiresAt(data.myLockExpiresAt);
      }
    } catch {
      // ignore transient network blip
    }
  }, [showtime.id, selectedSeats.length]);

  useEffect(() => {
    fetchSeatStatus();
    const poll = setInterval(fetchSeatStatus, 10000);
    return () => clearInterval(poll);
  }, [fetchSeatStatus]);

  // Countdown timer for active 5-minute DB lock
  useEffect(() => {
    if (!lockExpiresAt) {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(lockExpiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(diff);
      if (diff === 0 && selectedSeats.length > 0) {
        setSelectedSeats([]);
        setLockExpiresAt(null);
        setStep("seats");
        toast("Your 5-minute seat lock expired. Seats have been released.", "error");
        fetchSeatStatus();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lockExpiresAt, selectedSeats.length, toast, fetchSeatStatus]);

  // Build authoritative seat lookup
  const seatMeta = useMemo(() => {
    const map = new Map<string, { category: SeatCategory; price: number; section: string }>();
    for (const r of screen.rows) {
      for (const s of expandRowSeats(r)) {
        map.set(s.code, {
          category: s.category,
          price: getPriceForCategory(s.category, showtime),
          section: s.section,
        });
      }
    }
    return map;
  }, [screen.rows, showtime]);

  const toggleSeat = async (code: string, category: SeatCategory) => {
    if (category === "blocked") return;
    if (bookedSeats.includes(code)) {
      toast(`Seat ${code} is already booked.`, "error");
      return;
    }
    if (lockedByOthers.includes(code)) {
      toast(`Seat ${code} is temporarily held by another guest.`, "info");
      return;
    }
    if (locking) return;

    const exists = selectedSeats.includes(code);
    if (!exists && selectedSeats.length >= 10) {
      toast("Maximum 10 seats allowed per booking.", "error");
      return;
    }
    const nextSeats = exists
      ? selectedSeats.filter((s) => s !== code)
      : [...selectedSeats, code];

    setLocking(true);
    try {
      const res = await fetch("/api/seats/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showtimeId: showtime.id, seatCodes: nextSeats }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not lock seat.", "error");
        await fetchSeatStatus();
        return;
      }
      setSelectedSeats(data.seats || []);
      setLockExpiresAt(data.expiresAt || null);
    } finally {
      setLocking(false);
    }
  };

  const releaseAllSeats = async () => {
    await fetch("/api/seats/release", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showtimeId: showtime.id }),
    });
    setSelectedSeats([]);
    setLockExpiresAt(null);
    setStep("seats");
    toast("Selected seats released.", "info");
  };

  const ticketAmount = useMemo(
    () => selectedSeats.reduce((sum, code) => sum + (seatMeta.get(code)?.price || 0), 0),
    [selectedSeats, seatMeta]
  );

  const foodAmount = useMemo(
    () =>
      Object.entries(foodCart).reduce((sum, [id, qty]) => {
        const item = foodItems.find((f) => f.id === id);
        return sum + (item ? item.price * qty : 0);
      }, 0),
    [foodCart, foodItems]
  );

  const convenienceFee = Math.round((ticketAmount * convenienceFeePercent) / 100);
  const taxAmount = Math.round((convenienceFee * gstPercent) / 100);
  const discount = appliedCoupon?.discount || 0;
  const finalAmount = Math.max(0, ticketAmount + foodAmount + convenienceFee + taxAmount - discount);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponInput.trim(),
        subtotal: ticketAmount + foodAmount,
        cityId: city.id,
      }),
    });
    const data = await res.json();
    if (data.valid) {
      setAppliedCoupon({ code: data.code, discount: data.discount, message: data.message });
      toast(data.message, "success");
    } else {
      setAppliedCoupon(null);
      toast(data.message || "Invalid promo code.", "error");
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSeats.length === 0) {
      toast("Please select at least one seat.", "error");
      setStep("seats");
      return;
    }
    setCreatingOrder(true);
    try {
      const foodSelections = Object.entries(foodCart)
        .filter(([, q]) => q > 0)
        .map(([foodId, quantity]) => ({ foodId, quantity }));

      const res = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showtimeId: showtime.id,
          seatCodes: selectedSeats,
          foodSelections,
          couponCode: appliedCoupon?.code,
          customerName: guestName,
          customerEmail: guestEmail,
          customerPhone: guestPhone,
          whatsappOptIn,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not initiate payment.", "error");
        return;
      }
      setPendingOrder(data);
    } finally {
      setCreatingOrder(false);
    }
  };

  const completePayment = async (simulateFailure = false) => {
    if (!pendingOrder) return;
    setVerifyingPayment(true);
    try {
      const res = await fetch("/api/payments/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: pendingOrder.booking.id,
          razorpayOrderId: pendingOrder.razorpayOrderId,
          razorpayPaymentId: pendingOrder.sandboxPayload?.paymentId || "pay_live_required",
          razorpaySignature: pendingOrder.sandboxPayload?.signature || "sig_live_required",
          simulateFailure,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Payment failed.", "error");
        setPendingOrder(null);
        await fetchSeatStatus();
        return;
      }
      toast("Booking confirmed! Opening your digital ticket...", "success");
      router.push(`/tickets/${data.booking.verificationToken}`);
    } finally {
      setVerifyingPayment(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-20">
      {/* Top Bar */}
      <div className="glass-card mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-4">
          <button
            onClick={() => (step === "seats" ? router.back() : setStep(step === "checkout" ? "food" : "seats"))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white hover:border-accent shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold text-white">
                {movie.title}
              </h1>
              <span className="rounded-md bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent">
                {showtime.format} • {showtime.language}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {cinema.name}, {city.name} • {screen.name} • {formatShortDate(showtime.startsAt)} at{" "}
              <strong className="text-white">{formatShowtime(showtime.startsAt)}</strong>
            </p>
          </div>
        </div>

        {/* Active 5-Min Seat Lock Countdown */}
        <div className="flex items-center gap-3">
          {selectedSeats.length > 0 && secondsLeft > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-4 py-2 text-xs font-bold text-warning">
              <Timer className="h-4 w-4 animate-pulse" />
              <span>Seats Held: {formatTimer(secondsLeft)}</span>
              <button
                onClick={releaseAllSeats}
                className="ml-1 text-[10px] underline hover:text-white"
              >
                Release
              </button>
            </div>
          )}
          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0D1322] p-1 text-xs">
            {(["seats", "food", "checkout"] as Step[]).map((s, idx) => (
              <button
                key={s}
                onClick={() => {
                  if (s !== "seats" && selectedSeats.length === 0) {
                    toast("Select at least one seat first.", "info");
                    return;
                  }
                  setStep(s);
                }}
                className={`rounded-lg px-3 py-1.5 font-semibold capitalize transition ${
                  step === s ? "bg-accent text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {idx + 1}. {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Layout: Stage Left + Summary Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* STEP 1: 3D INTERACTIVE AUDITORIUM */}
          {step === "seats" && (
            <div className="glass-card p-5 sm:p-8 overflow-hidden relative">
              {/* View Mode Switch + Pricing Hint */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-slate-400">
                    Recliner <strong className="text-amber-400">₹{showtime.priceRecliner}</strong>
                  </span>
                  <span className="text-slate-400">
                    Premium <strong className="text-purple-400">₹{showtime.pricePremium}</strong>
                  </span>
                  <span className="text-slate-400">
                    Regular <strong className="text-slate-200">₹{showtime.priceRegular}</strong>
                  </span>
                </div>
                <button
                  onClick={() => setView3D((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    view3D
                      ? "border-accent bg-accent/15 text-accent"
                      : "border-white/15 bg-white/5 text-slate-300"
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  {view3D ? "3D Auditorium View" : "2D Flat View"}
                </button>
              </div>

              {/* Curved Glowing Cinema Screen */}
              <div className="relative mx-auto max-w-2xl mb-10 pt-2">
                <div className="cinema-screen-curve h-4 w-full rounded-t-[100%] bg-gradient-to-r from-sky-400/70 via-white to-rose-400/80 border-b-2 border-white" />
                <div className="screen-beam h-20 w-full pointer-events-none" />
                <div className="absolute top-7 inset-x-0 text-center">
                  <span className="text-[11px] font-bold uppercase tracking-[0.4em] text-slate-200/90 drop-shadow">
                    Screen This Way
                  </span>
                </div>
              </div>

              {/* 3D Auditorium Seat Grid */}
              <div className="overflow-x-auto pb-4">
                <div className="auditorium-perspective min-w-[600px] mx-auto px-2 py-2">
                  <div className={view3D ? "auditorium-stage-3d space-y-3" : "auditorium-stage-2d space-y-2.5"}>
                    {screen.rows.map((rowCfg, rIdx) => {
                      const expanded = expandRowSeats(rowCfg);
                      const left = expanded.filter((s) => s.section === "left");
                      const center = expanded.filter((s) => s.section === "center");
                      const right = expanded.filter((s) => s.section === "right");
                      const prevCat = rIdx > 0 ? screen.rows[rIdx - 1].category : null;
                      const showSectionLabel = prevCat !== rowCfg.category;

                      const renderSeat = (s: { code: string; category: SeatCategory; section: string }) => {
                        const isBooked = bookedSeats.includes(s.code);
                        const isLockedOther = lockedByOthers.includes(s.code);
                        const isSelected = selectedSeats.includes(s.code);
                        const isBlocked = s.category === "blocked";
                        const price = getPriceForCategory(s.category, showtime);

                        // Exact color spec from requirements
                        let colorClass = "bg-slate-600/85 border-slate-400/50 text-slate-100 hover:bg-slate-500";
                        if (isBlocked) colorClass = "bg-slate-900 border-slate-800 text-slate-700 cursor-not-allowed";
                        else if (isBooked) colorClass = "bg-red-600/90 border-red-400/60 text-white/80 cursor-not-allowed";
                        else if (isLockedOther) colorClass = "bg-amber-500/90 border-amber-300/70 text-white cursor-not-allowed";
                        else if (isSelected) colorClass = "bg-emerald-500 border-emerald-300 text-white shadow-[0_0_16px_rgba(34,197,94,0.7)]";
                        else if (s.category === "recliner") colorClass = "bg-amber-600/80 border-amber-400/70 text-amber-50 hover:bg-amber-500";
                        else if (s.category === "premium") colorClass = "bg-purple-600/80 border-purple-400/70 text-purple-50 hover:bg-purple-500";
                        else if (s.category === "accessible") colorClass = "bg-sky-600/80 border-sky-400/70 text-sky-50 hover:bg-sky-500";

                        return (
                          <motion.button
                            key={s.code}
                            type="button"
                            disabled={isBooked || isLockedOther || isBlocked || locking}
                            onClick={() => toggleSeat(s.code, s.category)}
                            onMouseEnter={() => setHoveredSeat({ code: s.code, category: s.category, price, section: s.section })}
                            onMouseLeave={() => setHoveredSeat(null)}
                            whileHover={!isBooked && !isLockedOther && !isBlocked ? { scale: 1.16, y: -3 } : undefined}
                            whileTap={!isBooked && !isLockedOther && !isBlocked ? { scale: 0.92 } : undefined}
                            className={`seat-3d flex items-center justify-center rounded-t-lg rounded-b-[4px] border text-[10px] font-bold transition-colors ${
                              rowCfg.category === "recliner" ? "h-9 w-10" : "h-8 w-8"
                            } ${colorClass}`}
                            title={`${s.code} • ${s.category.toUpperCase()} • ₹${price}`}
                          >
                            {s.category === "accessible" ? (
                              <Accessibility className="h-3.5 w-3.5" />
                            ) : (
                              s.code.replace(/^[A-Z]+/, "")
                            )}
                          </motion.button>
                        );
                      };

                      return (
                        <div key={rowCfg.row}>
                          {showSectionLabel && (
                            <div className="text-center text-[10px] font-bold uppercase tracking-[0.28em] text-slate-400 mt-3 mb-2">
                              {rowCfg.category} • ₹{getPriceForCategory(rowCfg.category, showtime)}
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-4">
                            <span className="w-5 text-xs font-bold text-slate-500 text-right">{rowCfg.row}</span>
                            <div className="flex gap-1.5">{left.map(renderSeat)}</div>
                            <div className="w-4" />
                            <div className="flex gap-1.5">{center.map(renderSeat)}</div>
                            <div className="w-4" />
                            <div className="flex gap-1.5">{right.map(renderSeat)}</div>
                            <span className="w-5 text-xs font-bold text-slate-500">{rowCfg.row}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Hover Seat Tooltip Bar */}
              <div className="mt-2 h-8 flex items-center justify-center">
                {hoveredSeat ? (
                  <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-[#0D1322] px-4 py-1 text-xs">
                    <strong className="text-white">Seat {hoveredSeat.code}</strong>
                    <span className="capitalize text-accent font-semibold">{hoveredSeat.category}</span>
                    <span className="text-slate-300">{formatCurrency(hoveredSeat.price)}</span>
                    <span className="text-slate-500">
                      {hoveredSeat.section === "center" ? "Optimal Center Sightline" : "Side Wing View"}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-500">
                    Hover any seat for category & price • Click up to 10 seats to hold for 5 minutes
                  </span>
                )}
              </div>

              {/* Color Legend */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-4 border-t border-white/10 pt-5 text-xs text-slate-300">
                <LegendSwatch color="bg-slate-600 border-slate-400" label="Available" />
                <LegendSwatch color="bg-emerald-500 border-emerald-300" label="Selected" />
                <LegendSwatch color="bg-red-600 border-red-400" label="Booked" />
                <LegendSwatch color="bg-amber-500 border-amber-300" label="Locked" />
                <LegendSwatch color="bg-purple-600 border-purple-400" label="Premium" />
                <LegendSwatch color="bg-amber-600 border-amber-400" label="Recliner" />
                <LegendSwatch color="bg-sky-600 border-sky-400" label="Accessible" />
                <LegendSwatch color="bg-slate-900 border-slate-700" label="Unavailable" />
              </div>
            </div>
          )}

          {/* STEP 2: FOOD & BEVERAGE */}
          {step === "food" && (
            <div className="glass-card p-6 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                  <Coffee className="h-6 w-6 text-accent" /> Grab a Bite (Optional)
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Pre-order theatre snacks & combos and skip the intermission queue.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {foodItems.map((item) => {
                  const qty = foodCart[item.id] || 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0D1322] p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl text-white font-display font-bold text-sm shrink-0"
                          style={{ backgroundColor: `${item.accentColor}26`, border: `1px solid ${item.accentColor}55` }}
                        >
                          {item.category.slice(0, 3).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-sm">{item.name}</span>
                            <span className="h-2.5 w-2.5 rounded-full bg-success" title="Veg" />
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                          <p className="text-sm font-bold text-accent mt-1">{formatCurrency(item.price)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {qty > 0 ? (
                          <div className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-2 py-1">
                            <button
                              onClick={() => setFoodCart((p) => ({ ...p, [item.id]: Math.max(0, qty - 1) }))}
                              className="text-white hover:text-accent"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-4 text-center text-sm font-bold text-white">{qty}</span>
                            <button
                              onClick={() => setFoodCart((p) => ({ ...p, [item.id]: Math.min(10, qty + 1) }))}
                              className="text-white hover:text-accent"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setFoodCart((p) => ({ ...p, [item.id]: 1 }))}
                            className="rounded-xl border border-accent/50 px-3 py-1.5 text-xs font-bold text-accent hover:bg-accent hover:text-white transition"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep("seats")} className="btn-secondary">
                  <ArrowLeft className="h-4 w-4" /> Back to Seats
                </button>
                <button onClick={() => setStep("checkout")} className="btn-primary">
                  Continue to Checkout <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: CHECKOUT & COUPONS */}
          {step === "checkout" && (
            <form onSubmit={handleCreateOrder} className="glass-card p-6 space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                  <CreditCard className="h-6 w-6 text-accent" /> Guest Details & Payment
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Your digital QR ticket will be generated immediately after server-verified payment.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Full Name</label>
                  <input
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Arjun Menon"
                    className="input-dark"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Email for Digital Ticket</label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-dark"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">Mobile Number (WhatsApp Updates)</label>
                  <input
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+91 98470 12345"
                    className="input-dark"
                  />
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0D1322] p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={whatsappOptIn}
                  onChange={(e) => setWhatsappOptIn(e.target.checked)}
                  className="mt-1 accent-[#F84464]"
                />
                <span className="text-xs text-slate-300 leading-relaxed">
                  Send booking confirmation & digital ticket link via <strong className="text-white">WhatsApp</strong>{" "}
                  (Meta WhatsApp Cloud API — recorded as mock log in local dev mode when credentials are unset).
                </span>
              </label>

              {/* Coupon box */}
              <div className="rounded-2xl border border-dashed border-accent/40 bg-accent/5 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
                  <Tag className="h-3.5 w-3.5" /> Apply Promo Code (Try CINEFIRST or KOCHI150)
                </div>
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE"
                    className="input-dark uppercase tracking-widest"
                  />
                  <button type="button" onClick={handleApplyCoupon} className="btn-secondary whitespace-nowrap">
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs text-success font-medium">{appliedCoupon.message}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep("food")} className="btn-secondary">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <button type="submit" disabled={creatingOrder} className="btn-primary !px-6 !py-3">
                  <Lock className="h-4 w-4" />
                  {creatingOrder ? "Creating Secure Order..." : `Pay ${formatCurrency(finalAmount)}`}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sticky Booking Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="glass-card p-6 space-y-5">
            <div className="flex gap-3.5 pb-4 border-b border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={movie.posterUrl} alt={movie.title} className="h-20 w-14 rounded-xl object-cover shrink-0" />
              <div>
                <h3 className="font-display font-bold text-white leading-tight">{movie.title}</h3>
                <p className="text-xs text-slate-400 mt-1">{cinema.name}</p>
                <p className="text-xs text-accent font-medium mt-0.5 flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {formatShortDate(showtime.startsAt)}, {formatShowtime(showtime.startsAt)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Seats ({selectedSeats.length})</span>
                <span className="font-semibold text-white text-right">
                  {selectedSeats.length > 0 ? selectedSeats.join(", ") : "None selected"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tickets</span>
                <span className="text-white">{formatCurrency(ticketAmount)}</span>
              </div>
              {foodAmount > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Food & Beverages</span>
                  <span className="text-white">{formatCurrency(foodAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Convenience Fee ({convenienceFeePercent}%)</span>
                <span className="text-slate-300">{formatCurrency(convenienceFee)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">GST ({gstPercent}% on fee)</span>
                <span className="text-slate-300">{formatCurrency(taxAmount)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-success font-medium">
                  <span>Promo ({appliedCoupon?.code})</span>
                  <span>-{formatCurrency(discount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/10 pt-3 font-display text-lg font-bold text-white">
                <span>Total Payable</span>
                <span className="text-accent">{formatCurrency(finalAmount)}</span>
              </div>
            </div>

            {step === "seats" && (
              <button
                onClick={() => setStep("food")}
                disabled={selectedSeats.length === 0}
                className="btn-primary w-full !py-3"
              >
                Continue with {selectedSeats.length} Seat{selectedSeats.length === 1 ? "" : "s"}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            <div className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 text-success shrink-0" />
              Database-backed 5-minute seat locks prevent double booking.
            </div>
          </div>
        </aside>
      </div>

      {/* Razorpay Checkout / Test Sandbox Modal */}
      <AnimatePresence>
        {pendingOrder && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#0F172A] p-6 shadow-cinema space-y-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                    <Sparkles className="h-3 w-3" />
                    {pendingOrder.mode === "sandbox-sim" ? "Razorpay Test Sandbox" : "Razorpay Checkout"}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-white mt-2">
                    Complete Payment
                  </h3>
                  <p className="text-xs text-slate-400">
                    Order: {pendingOrder.razorpayOrderId} • Booking: {pendingOrder.booking.bookingCode}
                  </p>
                </div>
                <button
                  onClick={() => completePayment(true)}
                  className="text-slate-400 hover:text-white"
                  title="Cancel payment"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl bg-[#182235] border border-white/10 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>{movie.title}</span>
                  <span className="font-bold text-white">{selectedSeats.join(", ")}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2">
                  <span className="text-slate-400">Amount</span>
                  <span className="font-display text-xl font-extrabold text-accent">
                    {formatCurrency(pendingOrder.booking.finalAmount)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {pendingOrder.mode === "sandbox-sim"
                  ? "No live Razorpay keys detected — this sandbox simulator submits a server-signed HMAC-SHA256 signature to /api/payments/razorpay/verify to run the complete atomic booking & ticket pipeline."
                  : "Proceed to complete your transaction via Razorpay."}
              </p>

              <div className="flex flex-col gap-2.5">
                <button
                  disabled={verifyingPayment}
                  onClick={() => completePayment(false)}
                  className="btn-primary w-full !py-3"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {verifyingPayment ? "Verifying Signature..." : `Simulate Successful Payment (${formatCurrency(pendingOrder.booking.finalAmount)})`}
                </button>
                <button
                  disabled={verifyingPayment}
                  onClick={() => completePayment(true)}
                  className="btn-secondary w-full !py-2.5 text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
                >
                  <XCircle className="h-4 w-4" /> Simulate Failure / Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LegendSwatch({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3.5 w-3.5 rounded-t-md rounded-b-[2px] border ${color}`} />
      <span>{label}</span>
    </span>
  );
}
