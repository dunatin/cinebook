"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function ForgotPasswordPage() {
  const { toast } = useApp();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setMsg(data.message || "Reset link requested.");
    toast("Reset request processed.", "info");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="glass-card p-7 space-y-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <Mail className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Reset Password</h1>
        <p className="text-sm text-slate-400">Enter your registered email to receive reset instructions.</p>
        {msg && <div className="rounded-xl bg-success/10 border border-success/30 p-3 text-xs text-success">{msg}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input-dark" required />
          <button type="submit" className="btn-primary w-full">Send Reset Link</button>
        </form>
        <Link href="/auth/login" className="block text-center text-xs text-slate-400 hover:text-accent">
          ← Back to Login
        </Link>
      </div>
    </div>
  );
}
