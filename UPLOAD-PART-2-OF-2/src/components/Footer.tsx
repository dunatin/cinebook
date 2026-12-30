import Link from "next/link";
import CinebookLogo from "./CinebookLogo";

export default function Footer() {
  return (
    <footer className="no-print mt-20 border-t border-white/10 bg-[#060911]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <CinebookLogo />
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              Your Movie. Your Seat. Your Experience. Next-generation 3D auditorium seat selection,
              real-time locking, and seamless digital ticketing across 15 Indian cities.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-300">
              Demo preview • Sample catalog & test mode integrations
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link href="/movies" className="hover:text-accent transition">Now Showing Movies</Link></li>
              <li><Link href="/cinemas" className="hover:text-accent transition">Cinemas & Theatres</Link></li>
              <li><Link href="/offers" className="hover:text-accent transition">Offers & Promo Codes</Link></li>
              <li><Link href="/events" className="hover:text-accent transition">Events & Experiences</Link></li>
              <li><Link href="/search" className="hover:text-accent transition">Global Search</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              Account & Staff
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li><Link href="/dashboard" className="hover:text-accent transition">My Bookings & Tickets</Link></li>
              <li><Link href="/support" className="hover:text-accent transition">Help Center & FAQs</Link></li>
              <li><Link href="/verify" className="hover:text-accent transition">QR Ticket Verification</Link></li>
              <li><Link href="/manager" className="hover:text-accent transition">Theatre Manager Portal</Link></li>
              <li><Link href="/admin" className="hover:text-accent transition">Super Admin Dashboard</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white mb-4">
              Supported Cities (15)
            </h4>
            <p className="text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">Kerala:</strong> Kochi, Thiruvananthapuram, Kozhikode, Thrissur, Kottayam, Kollam, Palakkad
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">Tamil Nadu:</strong> Chennai, Coimbatore, Madurai
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">Karnataka:</strong> Bengaluru, Mysuru
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">Telangana & Maharashtra:</strong> Hyderabad, Mumbai, Pune
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CINEBOOK Entertainment Platform. All venue & film entries shown are configurable sample data, not claims of official partnerships.</p>
          <p>Built with Next.js • TypeScript • Tailwind • Framer Motion • Supabase Schema</p>
        </div>
      </div>
    </footer>
  );
}
