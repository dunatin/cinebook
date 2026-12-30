"use client";

import { useState } from "react";
import { CheckCircle2, HeadphonesIcon, HelpCircle } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function SupportPage() {
  const { user, toast } = useApp();
  const [category, setCategory] = useState<"general" | "booking" | "payment" | "cancellation" | "refund">("booking");
  const [bookingCode, setBookingCode] = useState("");
  const [name, setName] = useState(user?.fullName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submittedCode, setSubmittedCode] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          bookingCode: bookingCode || undefined,
          name,
          email,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Failed to submit ticket.", "error");
        return;
      }
      setSubmittedCode(data.ticket.ticketCode);
      setSubject("");
      setMessage("");
      toast("Support request saved!", "success");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
          <HeadphonesIcon className="h-3.5 w-3.5" /> 24/7 Cinebook Help Centre
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Customer Support
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Need help with a booking, payment, cancellation, or refund? Submit a ticket below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-card p-6 space-y-5">
          <h2 className="font-display text-xl font-bold text-white">Submit a Support Request</h2>
          {submittedCode && (
            <div className="rounded-xl border border-success/40 bg-success/10 p-4 text-sm text-success flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              Request logged successfully! Reference ID: <strong>{submittedCode}</strong>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Issue Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as typeof category)}
                  className="input-dark"
                >
                  <option value="booking">Booking Issue</option>
                  <option value="payment">Payment Issue</option>
                  <option value="cancellation">Cancellation Support</option>
                  <option value="refund">Refund Support</option>
                  <option value="general">General Query</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Booking ID (optional)</label>
                <input
                  value={bookingCode}
                  onChange={(e) => setBookingCode(e.target.value)}
                  placeholder="CBK-KOC-12345"
                  className="input-dark"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="input-dark" required />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your Email" className="input-dark" required />
            </div>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief Subject" className="input-dark" required />
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe the issue in detail..."
              rows={5}
              className="input-dark resize-none"
              required
            />
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? "Submitting..." : "Submit Support Request"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="glass-card p-6 space-y-3">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-accent" /> Quick FAQs
            </h3>
            {[
              ["Seats released after 5 minutes?", "Yes, unpaid holds auto-expire to ensure fair availability for all moviegoers."],
              ["Payment deducted but no ticket?", "Our webhook idempotency & refund guard auto-flags conflicting orders. Share your order ID here."],
              ["Cancellation cutoff window?", "Configured by Super Admin (default 2 hours before showtime, 80% ticket refund)."],
            ].map(([q, a]) => (
              <div key={q} className="rounded-xl bg-[#0D1322] border border-white/10 p-3.5">
                <div className="text-sm font-semibold text-white">{q}</div>
                <div className="text-xs text-slate-400 mt-1">{a}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
