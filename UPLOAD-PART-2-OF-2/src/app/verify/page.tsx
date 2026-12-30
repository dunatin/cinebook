"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, QrCode, ShieldCheck, XCircle } from "lucide-react";
import { formatCurrency, formatShortDate, formatShowtime } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

interface VerifyResult {
  status: "valid" | "invalid" | "already_checked_in" | "unauthorized";
  message: string;
  details?: {
    bookingCode: string;
    customerName: string;
    movieTitle: string;
    cinemaName: string;
    screenName: string;
    startsAt?: string;
    seatCodes: string[];
    finalAmount: number;
    checkedInAt?: string;
  };
}

function VerifyInner() {
  const sp = useSearchParams();
  const { user } = useApp();
  const [token, setToken] = useState(sp.get("token") || "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState("");

  const handleVerify = async (checkIn: boolean) => {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/tickets/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, checkIn }),
      });
      const data = await res.json();
      if (res.status === 403) {
        setError(data.error || "Staff login required.");
      } else {
        setResult(data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 border border-accent/30 text-accent mx-auto">
          <QrCode className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-extrabold text-white">
          QR Ticket Verification Portal
        </h1>
        <p className="text-sm text-slate-400">
          Authorized theatre staff can validate and check in digital QR tokens. Duplicate entries are automatically blocked.
        </p>
      </div>

      {!user || !["super_admin", "theatre_manager", "verification_staff"].includes(user.role) ? (
        <div className="glass-card p-8 text-center space-y-4">
          <ShieldCheck className="h-10 w-10 text-amber-400 mx-auto" />
          <h2 className="font-display text-xl font-bold text-white">Staff Authorization Required</h2>
          <p className="text-sm text-slate-400">
            Please sign in with a <strong className="text-white">Verification Staff</strong>,{" "}
            <strong className="text-white">Theatre Manager</strong>, or{" "}
            <strong className="text-white">Super Admin</strong> account to scan tickets.
          </p>
          <Link href="/auth/login" className="btn-primary">
            Sign In as Staff
          </Link>
        </div>
      ) : (
        <div className="glass-card p-6 space-y-5">
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1.5">
              Scan / Paste QR Verification Token or Ticket URL
            </label>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="e.g. tok_demo_kochi_9041_x7k2p9"
              className="input-dark font-mono"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleVerify(false)}
              disabled={loading || !token.trim()}
              className="btn-secondary flex-1"
            >
              Inspect Only
            </button>
            <button
              onClick={() => handleVerify(true)}
              disabled={loading || !token.trim()}
              className="btn-primary flex-1"
            >
              Verify & Check In Guest
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                result.status === "valid"
                  ? "border-success/50 bg-success/10"
                  : result.status === "already_checked_in"
                  ? "border-warning/50 bg-warning/10"
                  : "border-error/50 bg-error/10"
              }`}
            >
              <div className="flex items-center gap-2.5 font-display text-lg font-bold">
                {result.status === "valid" && <CheckCircle2 className="h-6 w-6 text-success" />}
                {result.status === "already_checked_in" && <AlertTriangle className="h-6 w-6 text-warning" />}
                {(result.status === "invalid" || result.status === "unauthorized") && (
                  <XCircle className="h-6 w-6 text-error" />
                )}
                <span className="text-white uppercase tracking-wide">
                  {result.status.replaceAll("_", " ")}
                </span>
              </div>
              <p className="text-sm text-slate-200">{result.message}</p>

              {result.details && (
                <div className="grid grid-cols-2 gap-3 rounded-xl bg-black/30 p-4 text-xs mt-2">
                  <div>
                    <span className="text-slate-400 block">Booking Code</span>
                    <strong className="text-white">{result.details.bookingCode}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Guest</span>
                    <strong className="text-white">{result.details.customerName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Movie</span>
                    <strong className="text-white">{result.details.movieTitle}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Seats</span>
                    <strong className="text-success">{result.details.seatCodes.join(", ")}</strong>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 block">Venue & Screen</span>
                    <strong className="text-white">
                      {result.details.cinemaName} • {result.details.screenName}
                    </strong>
                  </div>
                  {result.details.startsAt && (
                    <div>
                      <span className="text-slate-400 block">Showtime</span>
                      <strong className="text-white">
                        {formatShortDate(result.details.startsAt)} {formatShowtime(result.details.startsAt)}
                      </strong>
                    </div>
                  )}
                  <div>
                    <span className="text-slate-400 block">Paid</span>
                    <strong className="text-white">{formatCurrency(result.details.finalAmount)}</strong>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function VerifyTicketPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-12"><div className="skeleton h-64" /></div>}>
      <VerifyInner />
    </Suspense>
  );
}
