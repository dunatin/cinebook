-- ==============================================================================
-- CINEBOOK — Production Supabase PostgreSQL Schema & Row Level Security
-- Multi-city movie ticket booking platform with atomic 5-minute seat locking,
-- overlap-safe showtime scheduling, QR ticket verification, and role-based RLS.
-- ==============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

-- ------------------------------------------------------------------------------
-- ENUMS
-- ------------------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('customer', 'super_admin', 'theatre_manager', 'verification_staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type movie_status as enum ('now_showing', 'coming_soon', 'ended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type seat_category as enum ('regular', 'premium', 'recliner', 'accessible', 'blocked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type booking_status as enum ('pending', 'confirmed', 'cancelled', 'expired', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partial_refund');
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_channel as enum ('email', 'whatsapp');
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_status as enum ('queued', 'sent', 'delivered', 'failed', 'mocked');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------------------------
-- PROFILES (linked to auth.users)
-- ------------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  phone_verified boolean not null default false,
  whatsapp_consent boolean not null default false,
  avatar_url text,
  role user_role not null default 'customer',
  preferred_city_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- CITIES
-- ------------------------------------------------------------------------------
create table if not exists public.cities (
  id text primary key,
  name text not null,
  slug text not null unique,
  state text not null,
  is_popular boolean not null default false,
  is_active boolean not null default true,
  latitude double precision,
  longitude double precision,
  display_order integer not null default 100,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- MOVIES
-- ------------------------------------------------------------------------------
create table if not exists public.movies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  tagline text,
  poster_url text not null,
  banner_url text not null,
  description text not null,
  trailer_url text,
  director text not null,
  cast_members jsonb not null default '[]'::jsonb,
  genres text[] not null default '{}',
  languages text[] not null default '{}',
  formats text[] not null default '{2D}',
  duration_minutes integer not null check (duration_minutes > 0),
  release_date date not null,
  certification text not null default 'UA',
  rating numeric(3,1) not null default 0 check (rating >= 0 and rating <= 10),
  status movie_status not null default 'now_showing',
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  is_recommended boolean not null default false,
  is_demo_listing boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- CINEMAS / THEATRES
-- ------------------------------------------------------------------------------
create table if not exists public.cinemas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  city_id text not null references public.cities(id) on delete restrict,
  address text not null,
  landmark text,
  state text not null,
  latitude double precision,
  longitude double precision,
  contact_phone text,
  contact_email text,
  image_url text,
  facilities text[] not null default '{}',
  popularity_score integer not null default 50,
  is_demo_venue boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Manager / Verification staff assignments (strict theatre scoping)
create table if not exists public.cinema_staff_assignments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  cinema_id uuid not null references public.cinemas(id) on delete cascade,
  role user_role not null check (role in ('theatre_manager', 'verification_staff')),
  created_at timestamptz not null default now(),
  unique(user_id, cinema_id)
);

-- ------------------------------------------------------------------------------
-- SCREENS & SEAT CONFIGURATIONS
-- ------------------------------------------------------------------------------
create table if not exists public.screens (
  id uuid primary key default gen_random_uuid(),
  cinema_id uuid not null references public.cinemas(id) on delete cascade,
  name text not null,
  format text not null default '2D / Dolby Atmos',
  turnaround_minutes integer not null default 20 check (turnaround_minutes >= 0),
  seat_layout jsonb not null, -- rows, aisles, categories, pricing tiers
  total_seats integer not null check (total_seats >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- SHOWTIMES (with overlap exclusion constraint per screen including turnaround)
-- ------------------------------------------------------------------------------
create table if not exists public.showtimes (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  cinema_id uuid not null references public.cinemas(id) on delete cascade,
  screen_id uuid not null references public.screens(id) on delete cascade,
  language text not null,
  format text not null default '2D',
  starts_at timestamptz not null,
  ends_at timestamptz not null, -- movie duration + turnaround
  price_regular integer not null,
  price_premium integer not null,
  price_recliner integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint valid_showtime_window check (ends_at > starts_at),
  constraint no_overlapping_screen_showtimes exclude using gist (
    screen_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (is_active = true)
);

create index if not exists idx_showtimes_movie_cinema_time on public.showtimes(movie_id, cinema_id, starts_at);

-- ------------------------------------------------------------------------------
-- SEAT LOCKS (5-minute database-backed temporary holds)
-- ------------------------------------------------------------------------------
create table if not exists public.seat_locks (
  id uuid primary key default gen_random_uuid(),
  showtime_id uuid not null references public.showtimes(id) on delete cascade,
  seat_code text not null,
  user_id uuid references public.profiles(id) on delete set null,
  session_key text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique(showtime_id, seat_code)
);

create index if not exists idx_seat_locks_expires on public.seat_locks(expires_at);

-- ------------------------------------------------------------------------------
-- FOOD & BEVERAGE
-- ------------------------------------------------------------------------------
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  cinema_id uuid references public.cinemas(id) on delete cascade, -- null = global item
  name text not null,
  category text not null,
  description text,
  image_url text,
  price integer not null check (price >= 0),
  is_veg boolean not null default true,
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- COUPONS & OFFERS
-- ------------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  discount_type text not null check (discount_type in ('percentage', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_booking_amount integer not null default 0,
  max_discount integer,
  city_ids text[] default '{}', -- empty = all cities
  user_id uuid references public.profiles(id) on delete cascade, -- null = public coupon
  usage_limit integer not null default 1000,
  used_count integer not null default 0,
  expires_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- BOOKINGS & BOOKED SEATS (prevent double booking via unique constraint)
-- ------------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  showtime_id uuid not null references public.showtimes(id) on delete restrict,
  city_id text not null references public.cities(id),
  cinema_id uuid not null references public.cinemas(id),
  movie_id uuid not null references public.movies(id),
  screen_id uuid not null references public.screens(id),
  seat_codes text[] not null,
  seat_details jsonb not null default '[]'::jsonb,
  food_items jsonb not null default '[]'::jsonb,
  ticket_amount integer not null,
  food_amount integer not null default 0,
  convenience_fee integer not null default 0,
  tax_amount integer not null default 0,
  discount_amount integer not null default 0,
  final_amount integer not null,
  coupon_code text,
  payment_status payment_status not null default 'pending',
  booking_status booking_status not null default 'pending',
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_signature text,
  verification_token text not null unique, -- cryptographically random, never predictable
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles(id),
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  whatsapp_opt_in boolean not null default false,
  lock_expires_at timestamptz,
  cancelled_at timestamptz,
  refund_amount integer default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.booked_seats (
  id uuid primary key default gen_random_uuid(),
  showtime_id uuid not null references public.showtimes(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  seat_code text not null,
  price integer not null,
  status text not null default 'confirmed' check (status in ('pending', 'confirmed')),
  created_at timestamptz not null default now(),
  unique(showtime_id, seat_code)
);

-- ------------------------------------------------------------------------------
-- PAYMENT WEBHOOK IDEMPOTENCY
-- ------------------------------------------------------------------------------
create table if not exists public.payment_webhook_events (
  event_id text primary key,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- NOTIFICATIONS LOGS
-- ------------------------------------------------------------------------------
create table if not exists public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  channel notification_channel not null,
  recipient text not null,
  subject text,
  payload jsonb not null default '{}'::jsonb,
  status notification_status not null default 'queued',
  provider_message_id text,
  error_message text,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- REVIEWS & RATINGS (unique per user per movie)
-- ------------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  movie_id uuid not null references public.movies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating integer not null check (rating >= 1 and rating <= 5),
  title text,
  comment text not null,
  is_approved boolean not null default true,
  is_verified_booking boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(movie_id, user_id)
);

-- ------------------------------------------------------------------------------
-- EVENTS & SEPARATE EVENT BOOKINGS
-- ------------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null check (category in ('Music', 'Comedy', 'Theatre', 'Festivals', 'Special Screenings')),
  city_id text not null references public.cities(id),
  venue text not null,
  address text not null,
  description text not null,
  image_url text,
  event_date timestamptz not null,
  price integer not null default 0,
  total_tickets integer not null default 200,
  sold_tickets integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.event_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  event_id uuid not null references public.events(id) on delete restrict,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  quantity integer not null check (quantity >= 1 and quantity <= 10),
  total_amount integer not null,
  verification_token text not null unique,
  status booking_status not null default 'confirmed',
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- SUPPORT TICKETS & FAVORITES & SITE SETTINGS
-- ------------------------------------------------------------------------------
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  user_id uuid references public.profiles(id) on delete set null,
  category text not null check (category in ('general', 'booking', 'payment', 'cancellation', 'refund')),
  booking_code text,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('movie', 'cinema')),
  item_id uuid not null,
  created_at timestamptz not null default now(),
  unique(user_id, item_type, item_id)
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- TRANSACTIONAL RPC: ATOMIC SEAT LOCK (5 MINUTES)
-- ------------------------------------------------------------------------------
create or replace function public.lock_seats(
  p_showtime_id uuid,
  p_seat_codes text[],
  p_session_key text,
  p_user_id uuid default null,
  p_ttl_seconds integer default 300
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_expires_at timestamptz := now() + make_interval(secs => p_ttl_seconds);
  v_seat text;
  v_conflict text[];
begin
  -- Clear expired locks for this showtime first
  delete from public.seat_locks
  where showtime_id = p_showtime_id and expires_at <= now();

  -- Check if any seat is already booked
  select array_agg(seat_code) into v_conflict
  from public.booked_seats
  where showtime_id = p_showtime_id
    and seat_code = any(p_seat_codes);

  if v_conflict is not null and array_length(v_conflict, 1) > 0 then
    return jsonb_build_object('ok', false, 'error', 'Some seats are already booked', 'conflicts', v_conflict);
  end if;

  -- Check if any seat is locked by someone else
  select array_agg(seat_code) into v_conflict
  from public.seat_locks
  where showtime_id = p_showtime_id
    and seat_code = any(p_seat_codes)
    and session_key <> p_session_key
    and expires_at > now();

  if v_conflict is not null and array_length(v_conflict, 1) > 0 then
    return jsonb_build_object('ok', false, 'error', 'Some seats are temporarily held by another guest', 'conflicts', v_conflict);
  end if;

  -- Replace caller's previous locks on this showtime
  delete from public.seat_locks
  where showtime_id = p_showtime_id and session_key = p_session_key;

  -- Insert new locks atomically
  foreach v_seat in array p_seat_codes loop
    insert into public.seat_locks(showtime_id, seat_code, user_id, session_key, expires_at)
    values (p_showtime_id, v_seat, p_user_id, p_session_key, v_expires_at);
  end loop;

  return jsonb_build_object('ok', true, 'expires_at', v_expires_at, 'seats', p_seat_codes);
end;
$$;

-- ------------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS)
-- ------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.cities enable row level security;
alter table public.movies enable row level security;
alter table public.cinemas enable row level security;
alter table public.screens enable row level security;
alter table public.showtimes enable row level security;
alter table public.seat_locks enable row level security;
alter table public.food_items enable row level security;
alter table public.coupons enable row level security;
alter table public.bookings enable row level security;
alter table public.booked_seats enable row level security;
alter table public.reviews enable row level security;
alter table public.events enable row level security;
alter table public.event_bookings enable row level security;
alter table public.support_tickets enable row level security;
alter table public.user_favorites enable row level security;
alter table public.notification_logs enable row level security;
alter table public.site_settings enable row level security;
alter table public.cinema_staff_assignments enable row level security;

-- Helper function to check role
create or replace function public.has_role(target_role user_role)
returns boolean
language sql stable security definer as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = target_role and is_active = true
  );
$$;

-- Public read catalogs
create policy "Public read active cities" on public.cities for select using (is_active = true or public.has_role('super_admin'));
create policy "Public read movies" on public.movies for select using (true);
create policy "Public read active cinemas" on public.cinemas for select using (is_active = true or public.has_role('super_admin'));
create policy "Public read screens" on public.screens for select using (true);
create policy "Public read active showtimes" on public.showtimes for select using (is_active = true or public.has_role('super_admin'));
create policy "Public read food" on public.food_items for select using (is_available = true or public.has_role('super_admin'));
create policy "Public read active events" on public.events for select using (is_active = true or public.has_role('super_admin'));
create policy "Public read approved reviews" on public.reviews for select using (is_approved = true or user_id = auth.uid() or public.has_role('super_admin'));
create policy "Public read settings" on public.site_settings for select using (true);
create policy "Public read active coupons" on public.coupons for select using ((is_active = true and (user_id is null or user_id = auth.uid())) or public.has_role('super_admin'));

-- Profiles
create policy "Users view own profile" on public.profiles for select using (id = auth.uid() or public.has_role('super_admin'));
create policy "Users update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Bookings (strict scoping for customer / manager / admin)
create policy "Users view own bookings" on public.bookings for select using (
  user_id = auth.uid()
  or public.has_role('super_admin')
  or exists (
    select 1 from public.cinema_staff_assignments csa
    where csa.user_id = auth.uid() and csa.cinema_id = bookings.cinema_id
  )
);

-- Favorites & reviews
create policy "Users manage own favorites" on public.user_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Users insert own reviews" on public.reviews for insert with check (user_id = auth.uid());
create policy "Users update own reviews" on public.reviews for update using (user_id = auth.uid() or public.has_role('super_admin'));
create policy "Users delete own reviews" on public.reviews for delete using (user_id = auth.uid() or public.has_role('super_admin'));

-- Support tickets
create policy "Users view own support" on public.support_tickets for select using (user_id = auth.uid() or public.has_role('super_admin'));
create policy "Anyone can create support ticket" on public.support_tickets for insert with check (true);

-- Super Admin full management
create policy "Admin manage cities" on public.cities for all using (public.has_role('super_admin'));
create policy "Admin manage movies" on public.movies for all using (public.has_role('super_admin'));
create policy "Admin manage cinemas" on public.cinemas for all using (public.has_role('super_admin'));
create policy "Admin manage screens" on public.screens for all using (public.has_role('super_admin'));
create policy "Admin manage showtimes" on public.showtimes for all using (
  public.has_role('super_admin')
  or exists (
    select 1 from public.cinema_staff_assignments csa
    where csa.user_id = auth.uid() and csa.cinema_id = showtimes.cinema_id and csa.role = 'theatre_manager'
  )
);
create policy "Admin manage food" on public.food_items for all using (public.has_role('super_admin'));
create policy "Admin manage coupons" on public.coupons for all using (public.has_role('super_admin'));
create policy "Admin manage events" on public.events for all using (public.has_role('super_admin'));
create policy "Admin view notifications" on public.notification_logs for all using (public.has_role('super_admin'));
create policy "Admin manage settings" on public.site_settings for all using (public.has_role('super_admin'));
create policy "Admin manage staff" on public.cinema_staff_assignments for all using (public.has_role('super_admin'));
