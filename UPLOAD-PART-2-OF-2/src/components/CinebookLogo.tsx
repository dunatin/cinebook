"use client";

import { Play } from "lucide-react";

export default function CinebookLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none group">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F84464] via-[#E11D48] to-[#9333EA] shadow-glow-soft transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
        <span className="absolute inset-[2px] rounded-[10px] border border-white/25" />
        <Play className="h-4 w-4 fill-white text-white translate-x-[1px]" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-extrabold tracking-[0.12em] text-white">
            CINE<span className="text-accent">BOOK</span>
          </span>
          <span className="text-[9px] font-medium tracking-[0.2em] text-slate-400 uppercase mt-0.5">
            Cinema • Seats • 3D
          </span>
        </span>
      )}
    </span>
  );
}
