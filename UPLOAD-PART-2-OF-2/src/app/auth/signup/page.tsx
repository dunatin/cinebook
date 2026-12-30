"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import CinebookLogo from "@/components/CinebookLogo";
import { useApp } from "@/components/AppProvider";

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser, selectedCity, toast } = useApp();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [whatsappConsent, setWhatsappConsent] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          whatsappConsent,
          preferredCityId: selectedCity?.id || "city-kochi",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Could not create account.", "error");
        return;
      }
      await refreshUser();
      toast("Account created! Welcome to Cinebook.", "success");
      router.push("/dashboard");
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
          <h1 className="font-display text-2xl font-bold text-white pt-2">Create Account</h1>
          <p className="text-xs text-slate-400">Book tickets faster and keep all your QR passes synced.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="input-dark" required />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="input-dark" required />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (+91 98470...)" className="input-dark" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 chars)" className="input-dark" minLength={6} required />
          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={whatsappConsent}
              onChange={(e) => setWhatsappConsent(e.target.checked)}
              className="mt-0.5 accent-[#F84464]"
            />
            Receive ticket confirmations on WhatsApp (optional).
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-accent font-semibold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
