-- ============================================================================
-- AgriSense AI — Complete Supabase Postgres Schema (Hardened + RLS + Indexes)
-- Target Project: https://supabase.com/dashboard/project/ktweqsxcehqjxztjqldi
-- Run in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- Enable UUID helper
create extension if not exists pgcrypto;

-- Shared updated_at trigger (SECURITY INVOKER — safe under RLS)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. REFERENCE TABLES (Public read-only catalog data)
-- ============================================================================

create table if not exists public.districts (
  id text primary key,
  name text not null,
  name_ta text not null,
  lat double precision not null,
  lng double precision not null,
  default_temp_c numeric(4,1) not null default 32,
  default_humidity numeric(4,1) not null default 62,
  local_mandi_name text not null,
  city_mandi_name text not null,
  city_mandi_distance_km integer not null check (city_mandi_distance_km >= 0),
  price_multiplier numeric(5,3) not null default 1.0,
  arrival_pressure numeric(5,3) not null default 0.0,
  created_at timestamptz not null default now()
);

create table if not exists public.crops (
  id text primary key,
  category text not null check (category in ('vegetable', 'fruit', 'flower')),
  name_en text not null,
  name_ta text not null,
  emoji text not null default '',
  crate_kg numeric(6,2) not null check (crate_kg > 0),
  base_price_kg numeric(8,2) not null check (base_price_kg >= 0),
  ideal_temp_c numeric(4,1) not null,
  shelf_life_ambient_days numeric(5,1) not null check (shelf_life_ambient_days > 0),
  shelf_life_cold_days numeric(5,1) not null check (shelf_life_cold_days > 0),
  q10_perishability numeric(5,2) not null check (q10_perishability > 0),
  price_volatility numeric(5,3) not null default 0.2,
  cold_store_cost_per_kg_day numeric(6,3) not null default 0.15,
  season text not null default 'All Season',
  created_at timestamptz not null default now()
);

create table if not exists public.mandis (
  id text primary key,
  name text not null,
  name_ta text not null,
  district_id text not null references public.districts(id) on delete restrict,
  kind text not null check (kind in ('wholesale', 'uzhavar_sandhai', 'commodity_hub')),
  lat double precision not null,
  lng double precision not null,
  specialty_en text not null default '',
  specialty_ta text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_mandis_district_id on public.mandis(district_id);

-- Historical + Live Market Prices (CEDA 2020-2023, Agmarknet 2025, Live API)
create table if not exists public.market_prices (
  id bigint generated always as identity primary key,
  crop_id text not null references public.crops(id) on delete cascade,
  district_id text not null references public.districts(id) on delete cascade,
  market_name text not null default '',
  arrival_date date not null,
  min_price_qtl numeric(10,2),
  max_price_qtl numeric(10,2),
  modal_price_qtl numeric(10,2) not null check (modal_price_qtl > 0),
  source text not null,
  created_at timestamptz not null default now(),
  unique (crop_id, district_id, market_name, arrival_date, source)
);

create index if not exists idx_market_prices_lookup
  on public.market_prices(crop_id, district_id, arrival_date desc);

-- ============================================================================
-- 2. FARMER-OWNED OPERATIONAL TABLES (Strictly scoped to auth.uid())
-- ============================================================================

create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  district_id text not null references public.districts(id) on delete restrict,
  village text not null default '',
  main_crop_id text references public.crops(id) on delete set null,
  farm_acres numeric(6,2) not null default 2 check (farm_acres >= 0),
  voice_created boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farmers_district_id on public.farmers(district_id);

drop trigger if exists trg_farmers_updated_at on public.farmers;
create trigger trg_farmers_updated_at
  before update on public.farmers
  for each row execute function public.set_updated_at();

create table if not exists public.harvest_stock (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  crop_id text not null references public.crops(id) on delete restrict,
  qty_kg integer not null check (qty_kg > 0),
  crates integer not null check (crates > 0),
  farmer_price_kg numeric(8,2) not null check (farmer_price_kg > 0),
  status text not null check (status in ('harvested', 'stored', 'listed', 'sold')) default 'harvested',
  added_date date not null default current_date,
  stored_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_harvest_stock_user_status on public.harvest_stock(user_id, status);
create index if not exists idx_harvest_stock_crop_id on public.harvest_stock(crop_id);

drop trigger if exists trg_harvest_stock_updated_at on public.harvest_stock;
create trigger trg_harvest_stock_updated_at
  before update on public.harvest_stock
  for each row execute function public.set_updated_at();

create table if not exists public.buyer_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  stock_id uuid references public.harvest_stock(id) on delete set null,
  crop_id text not null references public.crops(id) on delete restrict,
  buyer_name text not null,
  buyer_phone text not null default '',
  is_demo_buyer boolean not null default true,
  qty_kg integer not null check (qty_kg > 0),
  crates integer not null check (crates > 0),
  buyer_rate_kg numeric(8,2) not null check (buyer_rate_kg > 0),
  market_rate_kg numeric(8,2) not null check (market_rate_kg > 0),
  gst_pct numeric(4,2) not null default 0 check (gst_pct >= 0 and gst_pct <= 28),
  gst_amount numeric(12,2) not null default 0 check (gst_amount >= 0),
  transport_cost numeric(12,2) not null default 0 check (transport_cost >= 0),
  spoilage_loss_amount numeric(12,2) not null default 0 check (spoilage_loss_amount >= 0),
  gross_amount numeric(12,2) not null check (gross_amount >= 0),
  market_equivalent numeric(12,2) not null check (market_equivalent >= 0),
  extra_gain_vs_market numeric(12,2) not null default 0,
  net_profit numeric(12,2) not null check (net_profit >= 0),
  status text not null check (status in ('ordered', 'confirmed', 'rejected')) default 'ordered',
  order_date date not null default current_date,
  confirmed_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_buyer_orders_user_status on public.buyer_orders(user_id, status);
create index if not exists idx_buyer_orders_stock_id on public.buyer_orders(stock_id);
create index if not exists idx_buyer_orders_crop_id on public.buyer_orders(crop_id);

drop trigger if exists trg_buyer_orders_updated_at on public.buyer_orders;
create trigger trg_buyer_orders_updated_at
  before update on public.buyer_orders
  for each row execute function public.set_updated_at();

create table if not exists public.sales_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid references public.buyer_orders(id) on delete set null,
  crop_id text not null references public.crops(id) on delete restrict,
  sale_date date not null default current_date,
  buyer_name text not null,
  qty_kg integer not null check (qty_kg > 0),
  crates integer not null check (crates > 0),
  buyer_rate_kg numeric(8,2) not null check (buyer_rate_kg > 0),
  market_rate_kg numeric(8,2) not null check (market_rate_kg > 0),
  gst_amount numeric(12,2) not null default 0,
  transport_cost numeric(12,2) not null default 0,
  net_profit numeric(12,2) not null default 0,
  extra_gain numeric(12,2) not null default 0,
  status text not null default 'order_placed' check (status = 'order_placed'),
  created_at timestamptz not null default now()
);

create index if not exists idx_sales_ledger_user_date on public.sales_ledger(user_id, sale_date desc);
create index if not exists idx_sales_ledger_crop_id on public.sales_ledger(crop_id);

create table if not exists public.forecast_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  crop_id text not null references public.crops(id) on delete restrict,
  district_id text not null references public.districts(id) on delete restrict,
  plan_date date not null default current_date,
  crates integer not null check (crates > 0),
  qty_kg integer not null check (qty_kg > 0),
  recommended_option text not null,
  expected_profit numeric(12,2) not null default 0,
  saved_amount numeric(12,2) not null default 0,
  actual_price_kg numeric(8,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_forecast_history_user_date on public.forecast_history(user_id, plan_date desc);

drop trigger if exists trg_forecast_history_updated_at on public.forecast_history;
create trigger trg_forecast_history_updated_at
  before update on public.forecast_history
  for each row execute function public.set_updated_at();

create table if not exists public.buyer_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  buyer_identifier text not null,
  buyer_name text not null,
  reason text not null default 'suspicious_offer',
  created_at timestamptz not null default now()
);

create index if not exists idx_buyer_reports_user_id on public.buyer_reports(user_id);

-- ============================================================================
-- 3. DATA API GRANTS (Explicit role access)
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- Public catalog: read-only for anon & authenticated
grant select on public.districts, public.crops, public.mandis, public.market_prices to anon, authenticated;

-- Farmer tables: authenticated users only (row access strictly filtered by RLS below)
grant select, insert, update, delete on
  public.farmers,
  public.harvest_stock,
  public.buyer_orders,
  public.sales_ledger,
  public.forecast_history,
  public.buyer_reports
to authenticated;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (Enabled on EVERY table in public)
-- ============================================================================

alter table public.districts enable row level security;
alter table public.crops enable row level security;
alter table public.mandis enable row level security;
alter table public.market_prices enable row level security;
alter table public.farmers enable row level security;
alter table public.harvest_stock enable row level security;
alter table public.buyer_orders enable row level security;
alter table public.sales_ledger enable row level security;
alter table public.forecast_history enable row level security;
alter table public.buyer_reports enable row level security;

-- Reference catalog read policies
create policy "districts_read_all" on public.districts for select to anon, authenticated using (true);
create policy "crops_read_all" on public.crops for select to anon, authenticated using (true);
create policy "mandis_read_all" on public.mandis for select to anon, authenticated using (true);
create policy "market_prices_read_all" on public.market_prices for select to anon, authenticated using (true);

-- Farmers policies
create policy "farmers_select_own" on public.farmers for select to authenticated using ((select auth.uid()) = user_id);
create policy "farmers_insert_own" on public.farmers for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "farmers_update_own" on public.farmers for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "farmers_delete_own" on public.farmers for delete to authenticated using ((select auth.uid()) = user_id);

-- Harvest stock policies
create policy "harvest_stock_select_own" on public.harvest_stock for select to authenticated using ((select auth.uid()) = user_id);
create policy "harvest_stock_insert_own" on public.harvest_stock for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "harvest_stock_update_own" on public.harvest_stock for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "harvest_stock_delete_own" on public.harvest_stock for delete to authenticated using ((select auth.uid()) = user_id);

-- Buyer orders policies
create policy "buyer_orders_select_own" on public.buyer_orders for select to authenticated using ((select auth.uid()) = user_id);
create policy "buyer_orders_insert_own" on public.buyer_orders for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "buyer_orders_update_own" on public.buyer_orders for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "buyer_orders_delete_own" on public.buyer_orders for delete to authenticated using ((select auth.uid()) = user_id);

-- Sales ledger policies (Day / Month / Year calendar)
create policy "sales_ledger_select_own" on public.sales_ledger for select to authenticated using ((select auth.uid()) = user_id);
create policy "sales_ledger_insert_own" on public.sales_ledger for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sales_ledger_update_own" on public.sales_ledger for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "sales_ledger_delete_own" on public.sales_ledger for delete to authenticated using ((select auth.uid()) = user_id);

-- Forecast history policies
create policy "forecast_history_select_own" on public.forecast_history for select to authenticated using ((select auth.uid()) = user_id);
create policy "forecast_history_insert_own" on public.forecast_history for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "forecast_history_update_own" on public.forecast_history for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "forecast_history_delete_own" on public.forecast_history for delete to authenticated using ((select auth.uid()) = user_id);

-- Buyer reports policies
create policy "buyer_reports_select_own" on public.buyer_reports for select to authenticated using ((select auth.uid()) = user_id);
create policy "buyer_reports_insert_own" on public.buyer_reports for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "buyer_reports_delete_own" on public.buyer_reports for delete to authenticated using ((select auth.uid()) = user_id);

-- ============================================================================
-- 5. SECURITY-INVOKER CALENDAR SUMMARY VIEWS
-- ============================================================================

create or replace view public.v_sales_monthly
with (security_invoker = true)
as
select
  user_id,
  date_trunc('month', sale_date)::date as month_start,
  count(*)::integer as orders_count,
  sum(qty_kg)::integer as total_kg,
  sum(net_profit)::numeric(14,2) as total_net_profit,
  sum(extra_gain)::numeric(14,2) as total_extra_gain
from public.sales_ledger
group by user_id, date_trunc('month', sale_date)::date;

grant select on public.v_sales_monthly to authenticated;

-- ============================================================================
-- DONE! Next: Seed districts/crops/mandis/market_prices from CSV exports,
-- then add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to Vercel.
-- ============================================================================
