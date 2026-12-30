"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ShieldCheck } from "lucide-react";
import CinebookLogo from "@/components/CinebookLogo";
import { useApp } from "@/components/AppProvider";

const DEMO_ACCOUNTS = [
  { role: "Customer", email: "arjun@cinebook.demo", pass: "Demo@1234", badge: "text-sky-300 border-sky-500/30 bg-sky-500/10" },
  { role: "Super Admin", email: "admin@cinebook.demo", pass: "Admin@1234", badge: "text-purple-300 border-purple-500/30 bg-purple-500/10" },
  { role: "Theatre Manager", email: "manager@cinebook.demo", pass: "Manager@1234", badge: "text-amber-300 border-amber-500/30 bg-amber-500/10" },
  { role: "QR Staff", email: "staff@cinebook.demo", pass: "Staff@1234", badge: "text-emerald-300 border-emerald-500/30 bg-emerald-500/10" },
];

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, toast } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Invalid credentials.", "error");
        return;
      }
      await refreshUser();
      toast(`Welcome back, ${data.user.fullName}!`, "success");
      if (data.user.role === "super_admin") router.push("/admin");
      else if (data.user.role === "theatre_manager") router.push("/manager");
      else if (data.user.role === "verification_staff") router.push("/verify");
      else router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <div className="glass-card p-7 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <CinebookLogo />
          </div>
          <h1 className="font-display text-2xl font-bold text-white pt-2">Sign In to Cinebook</h1>
          <p className="text-xs text-slate-400">Access your bookings, saved movies, or staff dashboard.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs text-slate-300 block mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-dark"
              required
            />
          </div>
          <div>
            <label className="text-xs text-slate-300 block mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-dark"
              required
            />
          </div>
          <div className="flex justify-end">
            <Link href="/auth/forgot-password" className="text-xs text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
            <LogIn className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          New to Cinebook?{" "}
          <Link href="/auth/signup" className="text-accent font-semibold hover:underline">
            Create an account
          </Link>
        </p>

        {/* Demo Quick-Fill */}
        <div className="border-t border-white/10 pt-5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Local Demo Test Accounts
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                type="button"
                key={acc.role}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition hover:opacity-90 ${acc.badge}`}
              >
                <div className="font-bold">{acc.role}</div>
                <div className="text-[10px] opacity-80 truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
