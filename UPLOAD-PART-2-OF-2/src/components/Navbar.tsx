"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  QrCode,
  Search,
  Shield,
  Ticket,
  User as UserIcon,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import CinebookLogo from "./CinebookLogo";
import { useApp } from "./AppProvider";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/movies", label: "Movies" },
  { href: "/cinemas", label: "Cinemas" },
  { href: "/offers", label: "Offers" },
  { href: "/events", label: "Events" },
  { href: "/dashboard", label: "My Bookings" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { selectedCity, openCityModal, user, logout } = useApp();
  const [searchText, setSearchText] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
    setMobileOpen(false);
  };

  return (
    <header className="no-print sticky top-0 z-50 border-b border-white/[0.08] bg-[#080B14]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-6">
          <Link href="/" className="shrink-0">
            <CinebookLogo />
          </Link>
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                    active
                      ? "bg-accent/15 text-accent"
                      : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Center: Search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xs xl:max-w-sm relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search movies, cinemas, events..."
            className="w-full rounded-xl bg-white/[0.06] border border-white/10 pl-9 pr-3 py-1.5 text-sm text-white placeholder:text-slate-400 outline-none focus:border-accent/60 focus:bg-[#111827] transition"
          />
        </form>

        {/* Right: City Selector + Auth */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={openCityModal}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] px-3 py-2 text-sm font-medium text-white transition hover:border-accent/50 hover:bg-white/[0.1]"
            aria-label="Select city"
          >
            <MapPin className="h-4 w-4 text-accent shrink-0" />
            <span className="max-w-[96px] truncate">{selectedCity?.name || "Kochi"}</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {user ? (
            <div className="relative hidden sm:block">
              <button
                onClick={() => setProfileOpen((p) => !p)}
                className="flex items-center gap-2 rounded-xl border border-white/[0.12] bg-[#182235] px-3 py-1.5 text-sm text-white transition hover:border-accent/50"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/20 text-accent font-bold text-xs">
                  {user.fullName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[100px] truncate hidden xl:inline">{user.fullName.split(" ")[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    onMouseLeave={() => setProfileOpen(false)}
                    className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0F172A]/95 p-1.5 shadow-cinema backdrop-blur-xl"
                  >
                    <div className="px-3 py-2 border-b border-white/10 mb-1">
                      <div className="text-sm font-semibold text-white truncate">{user.fullName}</div>
                      <div className="text-xs text-accent capitalize">{user.role.replace("_", " ")}</div>
                    </div>
                    <Link
                      href="/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                    >
                      <Ticket className="h-4 w-4 text-accent" /> Customer Dashboard
                    </Link>
                    {user.role === "super_admin" && (
                      <Link
                        href="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                      >
                        <Shield className="h-4 w-4 text-purple-400" /> Admin Panel
                      </Link>
                    )}
                    {(user.role === "theatre_manager" || user.role === "super_admin") && (
                      <Link
                        href="/manager"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                      >
                        <LayoutDashboard className="h-4 w-4 text-amber-400" /> Theatre Manager
                      </Link>
                    )}
                    {(user.role === "verification_staff" ||
                      user.role === "theatre_manager" ||
                      user.role === "super_admin") && (
                      <Link
                        href="/verify"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-200 hover:bg-white/10"
                      >
                        <QrCode className="h-4 w-4 text-success" /> QR Ticket Verify
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-400 hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/auth/login" className="btn-secondary !py-2 !px-3.5 text-xs">
                <UserIcon className="h-3.5 w-3.5" /> Login
              </Link>
              <Link href="/auth/signup" className="btn-primary !py-2 !px-3.5 text-xs">
                Sign Up
              </Link>
            </div>
          )}

          <button
            onClick={() => setMobileOpen((m) => !m)}
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-white/10 bg-[#0B101D] lg:hidden"
          >
            <div className="p-4 space-y-3">
              <form onSubmit={handleSearch} className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search movies, cinemas, cities..."
                  className="input-dark pl-10"
                />
              </form>
              <div className="grid grid-cols-2 gap-2">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-accent/15 hover:text-accent"
                  >
                    {link.label}
                  </Link>
                ))}
                <Link
                  href="/support"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-sm font-medium text-slate-200"
                >
                  Help & Support
                </Link>
                <Link
                  href="/verify"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-sm font-medium text-slate-200"
                >
                  QR Verify
                </Link>
              </div>
              {user ? (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-white/10">
                  {user.role === "super_admin" && (
                    <Link href="/admin" onClick={() => setMobileOpen(false)} className="btn-secondary text-xs">
                      Admin Panel
                    </Link>
                  )}
                  {(user.role === "theatre_manager" || user.role === "super_admin") && (
                    <Link href="/manager" onClick={() => setMobileOpen(false)} className="btn-secondary text-xs">
                      Manager
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                    }}
                    className="btn-secondary text-xs text-rose-400"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <Link href="/auth/login" onClick={() => setMobileOpen(false)} className="btn-secondary flex-1">
                    Login
                  </Link>
                  <Link href="/auth/signup" onClick={() => setMobileOpen(false)} className="btn-primary flex-1">
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
