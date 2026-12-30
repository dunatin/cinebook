"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { City, PublicUser } from "@/lib/types";
import CitySelectorModal from "./CitySelectorModal";

interface ToastItem {
  id: string;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  cities: City[];
  selectedCity: City | null;
  setSelectedCity: (city: City) => void;
  openCityModal: () => void;
  user: PublicUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  toast: (message: string, type?: ToastItem["type"]) => void;
  favoriteMovieIds: string[];
  favoriteCinemaIds: string[];
  toggleFavorite: (itemType: "movie" | "cinema", itemId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

const DEFAULT_CITY_ID = "city-kochi";

export default function AppProvider({
  children,
  initialCities,
}: {
  children: React.ReactNode;
  initialCities: City[];
}) {
  const [cities, setCities] = useState<City[]>(initialCities);
  const [selectedCity, setSelectedCityState] = useState<City | null>(
    () => initialCities.find((c) => c.id === DEFAULT_CITY_ID) || initialCities[0] || null
  );
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [favoriteMovieIds, setFavoriteMovieIds] = useState<string[]>([]);
  const [favoriteCinemaIds, setFavoriteCinemaIds] = useState<string[]>([]);

  const toast = useCallback((message: string, type: ToastItem["type"] = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await fetch("/api/favorites");
      if (!res.ok) return;
      const data = await res.json();
      const favs: Array<{ itemType: string; itemId: string }> = data.favorites || [];
      setFavoriteMovieIds(favs.filter((f) => f.itemType === "movie").map((f) => f.itemId));
      setFavoriteCinemaIds(favs.filter((f) => f.itemType === "cinema").map((f) => f.itemId));
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user) {
          await loadFavorites();
        } else {
          setFavoriteMovieIds([]);
          setFavoriteCinemaIds([]);
        }
      }
    } catch {
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadFavorites]);

  useEffect(() => {
    // Restore saved city preference
    try {
      const savedCityId = window.localStorage.getItem("cinebook_city_id");
      if (savedCityId) {
        const found = initialCities.find((c) => c.id === savedCityId);
        if (found) setSelectedCityState(found);
      }
    } catch {
      // ignore
    }
    refreshUser();
    // Refresh cities if admin updated any
    fetch("/api/cities")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.cities?.length) setCities(d.cities);
      })
      .catch(() => {});
  }, [initialCities, refreshUser]);

  const setSelectedCity = useCallback(
    (city: City) => {
      setSelectedCityState(city);
      try {
        window.localStorage.setItem("cinebook_city_id", city.id);
        document.cookie = `cinebook_city=${encodeURIComponent(city.id)}; path=/; max-age=31536000; samesite=lax`;
      } catch {
        // ignore
      }
      if (user) {
        fetch("/api/auth/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredCityId: city.id }),
        }).catch(() => {});
      }
      setCityModalOpen(false);
      toast(`City switched to ${city.name}, ${city.state}`, "success");
    },
    [toast, user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setFavoriteMovieIds([]);
    setFavoriteCinemaIds([]);
    toast("Signed out successfully.", "info");
  }, [toast]);

  const toggleFavorite = useCallback(
    async (itemType: "movie" | "cinema", itemId: string) => {
      if (!user) {
        toast("Please log in to save favourites.", "info");
        return;
      }
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemType, itemId }),
      });
      if (!res.ok) {
        toast("Could not update favourite.", "error");
        return;
      }
      const data = await res.json();
      if (itemType === "movie") {
        setFavoriteMovieIds((prev) =>
          data.saved ? Array.from(new Set([...prev, itemId])) : prev.filter((id) => id !== itemId)
        );
      } else {
        setFavoriteCinemaIds((prev) =>
          data.saved ? Array.from(new Set([...prev, itemId])) : prev.filter((id) => id !== itemId)
        );
      }
      toast(data.saved ? "Added to favourites!" : "Removed from favourites.", "success");
    },
    [toast, user]
  );

  return (
    <AppContext.Provider
      value={{
        cities,
        selectedCity,
        setSelectedCity,
        openCityModal: () => setCityModalOpen(true),
        user,
        authLoading,
        refreshUser,
        logout,
        toast,
        favoriteMovieIds,
        favoriteCinemaIds,
        toggleFavorite,
      }}
    >
      {children}

      <CitySelectorModal
        open={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        cities={cities}
        selectedCity={selectedCity}
        onSelect={setSelectedCity}
      />

      {/* Toast stack */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-white/15 bg-[#111827]/95 px-4 py-3 text-sm text-white shadow-cinema backdrop-blur-xl"
            >
              {t.type === "success" && <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />}
              {t.type === "error" && <AlertCircle className="h-5 w-5 text-error shrink-0 mt-0.5" />}
              {t.type === "info" && <Info className="h-5 w-5 text-sky-400 shrink-0 mt-0.5" />}
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-slate-400 hover:text-white"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AppContext.Provider>
  );
}
