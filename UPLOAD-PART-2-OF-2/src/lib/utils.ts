import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { SeatRowConfig, SeatCategory } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function formatShowtime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatFullDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function getDateKey(iso: string) {
  const d = new Date(iso);
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function getShowtimePeriod(iso: string): "Morning" | "Afternoon" | "Evening" | "Night" {
  const d = new Date(iso);
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  const hour = ist.getUTCHours();
  if (hour < 12) return "Morning";
  if (hour < 16) return "Afternoon";
  if (hour < 20) return "Evening";
  return "Night";
}

export function getAvailabilityLabel(available: number, total: number) {
  if (available <= 0) return { label: "Sold Out", tone: "error" as const };
  const ratio = available / Math.max(total, 1);
  if (ratio <= 0.15) return { label: "Almost Full", tone: "error" as const };
  if (ratio <= 0.4) return { label: "Filling Fast", tone: "warning" as const };
  return { label: "Available", tone: "success" as const };
}

export function countScreenSeats(rows: SeatRowConfig[]) {
  let count = 0;
  for (const r of rows) {
    if (r.category === "blocked") continue;
    const totalInRow = r.leftSeats + r.centerSeats + r.rightSeats;
    const blocked = r.blockedSeats?.length ?? 0;
    count += Math.max(0, totalInRow - blocked);
  }
  return count;
}

export function expandRowSeats(rowConfig: SeatRowConfig): Array<{
  code: string;
  section: "left" | "center" | "right";
  category: SeatCategory;
}> {
  const seats: Array<{ code: string; section: "left" | "center" | "right"; category: SeatCategory }> = [];
  let num = 1;
  const push = (count: number, section: "left" | "center" | "right") => {
    for (let i = 0; i < count; i++) {
      const code = `${rowConfig.row}${num++}`;
      let category: SeatCategory = rowConfig.category;
      if (rowConfig.blockedSeats?.includes(code)) category = "blocked";
      else if (rowConfig.accessibleSeats?.includes(code)) category = "accessible";
      seats.push({ code, section, category });
    }
  };
  push(rowConfig.leftSeats, "left");
  push(rowConfig.centerSeats, "center");
  push(rowConfig.rightSeats, "right");
  return seats;
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function csvEscape(value: unknown) {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function getGoogleMapsUrl(lat: number, lng: number, query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${query} ${lat},${lng}`)}`;
}

export function getPriceForCategory(
  category: SeatCategory,
  prices: { priceRegular: number; pricePremium: number; priceRecliner: number }
) {
  if (category === "recliner") return prices.priceRecliner;
  if (category === "premium") return prices.pricePremium;
  return prices.priceRegular;
}
