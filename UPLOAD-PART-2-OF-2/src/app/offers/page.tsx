"use client";

import { useEffect, useState } from "react";
import { Copy, Sparkles, Tag } from "lucide-react";
import type { Coupon } from "@/lib/types";
import { formatShortDate } from "@/lib/utils";
import { useApp } from "@/components/AppProvider";

export default function OffersPage() {
  const { selectedCity, toast } = useApp();
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    const url = selectedCity ? `/api/coupons?cityId=${selectedCity.id}` : "/api/coupons";
    fetch(url)
      .then((r) => r.json())
      .then((d) => setCoupons(d.coupons || []));
  }, [selectedCity]);

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast(`Copied promo code ${code}!`, "success");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-accent">
          <Sparkles className="h-3.5 w-3.5" /> Exclusive Deals • {selectedCity?.name || "Kochi"}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Offers & Promo Codes
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          All coupons are validated securely on the backend during checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {coupons.map((c) => (
          <div key={c.id} className="glass-card p-6 border-dashed border-accent/40 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-3 py-1 text-xs font-bold text-accent">
                  <Tag className="h-3 w-3" />
                  {c.discountType === "percentage" ? `${c.discountValue}% OFF` : `FLAT ₹${c.discountValue} OFF`}
                </span>
                <h2 className="font-display text-xl font-bold text-white mt-2">{c.title}</h2>
                <p className="text-sm text-slate-300 mt-1">{c.description}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-400">
              <span>Min order: ₹{c.minBookingAmount}</span>
              {c.maxDiscount && <span>Max discount: ₹{c.maxDiscount}</span>}
              <span>Valid till: {formatShortDate(c.expiresAt)}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#0D1322] border border-white/10 px-4 py-3">
              <code className="font-mono text-base font-bold tracking-widest text-success">{c.code}</code>
              <button onClick={() => copy(c.code)} className="btn-primary !py-1.5 !px-3 text-xs">
                <Copy className="h-3.5 w-3.5" /> Copy Code
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
