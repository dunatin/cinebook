# CINEBOOK

**Your Movie. Your Seat. Your Experience.**

A full-stack, multi-city movie ticket booking platform built with **Next.js 14 (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Recharts**.

---

## Project Structure

```text
cinebook/
├── .github/workflows/ci.yml        # GitHub Actions CI build check
├── public/images/                  # Movie posters, hero banner & cinema artwork
├── src/
│   ├── app/
│   │   ├── page.tsx                # Homepage (3D Hero, Now Showing, Trending, Offers, FAQs)
│   │   ├── movies/                 # Movie catalog & Movie Details pages
│   │   ├── cinemas/                # 10 Kochi venues + demo venues across 14 cities
│   │   ├── book/[showtimeId]/      # 3D Interactive Cinema Auditorium, F&B, Checkout
│   │   ├── tickets/[token]/        # 3D Holographic Digital Ticket & QR Code + PDF
│   │   ├── verify/                 # Staff QR Ticket Verification Portal
│   │   ├── offers/                 # Promo Codes & Offers
│   │   ├── events/                 # Events & Experiences (separate inventory)
│   │   ├── search/                 # Global Search & Filters
│   │   ├── support/                # Help Center & Support Request Forms
│   │   ├── auth/                   # Login, Signup, Forgot Password
│   │   ├── dashboard/              # Customer Dashboard
│   │   ├── manager/                # Scoped Theatre Manager Dashboard
│   │   ├── admin/                  # Super Admin Command Center
│   │   └── api/                    # 30+ REST API routes (auth, seats, payments, analytics)
│   ├── components/                 # Reusable UI & 3D Perspective components
│   └── lib/                        # Database engine, auth, crypto, pricing, notifications
├── supabase/migrations/            # Production PostgreSQL schema, RLS & seat-lock RPC
├── .env.example                    # Environment variables template
├── vercel.json                     # Vercel deployment configuration (Mumbai bom1 region)
└── package.json
```

---

## Admin Panel & Staff Portals

Manage movies, cities, cinemas, bookings, snacks, promo codes, notifications, support requests, users, and platform settings from the built-in dashboards:

| Portal | URL | Demo Email | Demo Password |
| :--- | :--- | :--- | :--- |
| **Super Admin Dashboard** | `/admin` | `admin@cinebook.demo` | `Admin@1234` |
| **Theatre Manager Portal** | `/manager` | `manager@cinebook.demo` | `Manager@1234` |
| **QR Ticket Verification Staff** | `/verify` | `staff@cinebook.demo` | `Staff@1234` |
| **Customer Dashboard** | `/dashboard` | `arjun@cinebook.demo` | `Demo@1234` |

### What you can manage inside `/admin`
- **Overview & Analytics**: Total revenue, bookings, tickets sold, daily trend area chart, city-wise revenue bar chart, and integration mode indicators.
- **Movies**: Add and delete catalog movies.
- **Cities**: Activate or deactivate any of the 15 supported Indian cities.
- **Cinemas**: Add new cinema venues (auto-creates a default configurable screen).
- **Bookings**: View all bookings, seats, amounts, and statuses.
- **Food & Beverages**: Add snacks and manage pricing.
- **Offers & Coupons**: Create promo codes and track usage limits.
- **Notification Logs**: View Email & WhatsApp logs and retry dispatches.
- **Support Tickets**: Review customer requests and mark them resolved.
- **Users**: Inspect user accounts and assigned roles.
- **Settings**: Configure seat lock duration, max seats per booking, convenience fee %, and cancellation refund %.
- **Reports**: One-click CSV export (`/api/analytics?format=csv`).

> **Security Note:** Change demo credentials and set a strong `CINEBOOK_SESSION_SECRET` before deploying publicly.

---

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. When Supabase / Razorpay / Resend / WhatsApp keys are omitted in `.env.local`, the app runs in local development mode with a persistent JSON database (`data/cinebook-db.json`, auto-seeded on first launch), HMAC-verified Razorpay test sandbox payments, and mocked notification logs.

### Production Build

```bash
npm run build
npm start
```

---

## Hosting on GitHub & Deploying Live

> **Important Note About GitHub Pages:** GitHub Pages only hosts static HTML/CSS/JS files. Because **Cinebook** includes backend API routes (`/api/**`), server-side authentication, 5-minute database-backed seat locking, Razorpay signature verification, and PDF ticket generation, it should be **stored in a GitHub repository** and **deployed directly from GitHub to Vercel** (free tier supported).

### Step 1: Push this project to GitHub
1. Create a new empty repository on [GitHub](https://github.com/new) named `cinebook`.
2. Either install [GitHub Desktop](https://desktop.github.com/) / [Git for Windows](https://git-scm.com/download/win) and push this folder, or run:
   ```bash
   git init
   git add .
   git commit -m "Initial Cinebook release"
   git branch -M main
   git remote add origin https://github.com/<your-username>/cinebook.git
   git push -u origin main
   ```
   *(Do NOT upload `node_modules/`, `.next/`, `.env.local`, or `data/cinebook-db.json` — they are already excluded by `.gitignore`.)*

### Step 2: Deploy to Vercel (connected to GitHub)
1. Sign in to [Vercel](https://vercel.com) with GitHub.
2. Click **Add New → Project** and import your `cinebook` repository.
3. Add environment variables from `.env.example` (at minimum `CINEBOOK_SESSION_SECRET` and `NEXT_PUBLIC_APP_URL`).
4. Click **Deploy**. Every future push to `main` automatically rebuilds and updates your live site.

### Step 3: Optional Live Integrations
- **Supabase PostgreSQL**: Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- **Razorpay**: Set `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
- **Resend Email**: Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`.
- **Meta WhatsApp Cloud API**: Set `WHATSAPP_CLOUD_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.

---

## Disclaimer

Sample movies, showtimes, and venue records included in the initial seed data are configurable demo entries and not claims of official partnerships or live cinema inventory.
