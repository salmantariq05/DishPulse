-- DishPulse Supabase / PostgreSQL Schema Blueprint
-- Apply via Supabase SQL Editor when connecting a live backend.
-- Keep SUPABASE_SERVICE_ROLE_KEY strictly on the server (never in client code).

create extension if not exists "pgcrypto";

create table if not exists restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists branches (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name text not null,
  active_stations int not null default 4,
  created_at timestamptz not null default now(),
  unique (restaurant_id, name)
);

create table if not exists dishes (
  id text primary key,
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  name text not null,
  category text not null,
  price_usd numeric(6, 2) not null,
  station text not null,
  tasting_thesis text not null,
  image_url text,
  rig_kind text,
  created_at timestamptz not null default now()
);

create table if not exists dish_layers (
  id uuid primary key default gen_random_uuid(),
  dish_id text not null references dishes(id) on delete cascade,
  sort_order int not null,
  name text not null,
  notes text not null
);

create table if not exists food_experiences (
  id uuid primary key default gen_random_uuid(),
  dish_id text not null references dishes(id) on delete cascade,
  branch_name text not null,
  overall_score numeric(2, 1) not null check (overall_score >= 1.0 and overall_score <= 5.0),
  temperature_score int not null check (temperature_score between 1 and 5),
  execution_score int not null check (execution_score between 1 and 5),
  focus_layer text not null,
  tasting_note text not null check (char_length(tasting_note) between 12 and 400),
  diner_handle text,
  created_at timestamptz not null default now()
);

create index if not exists idx_food_experiences_dish_created
  on food_experiences (dish_id, created_at desc);

alter table restaurants enable row level security;
alter table branches enable row level security;
alter table dishes enable row level security;
alter table dish_layers enable row level security;
alter table food_experiences enable row level security;

-- Public read access for published dish catalog
create policy "Public read dishes" on dishes for select using (true);
create policy "Public read branches" on branches for select using (true);
create policy "Public read restaurants" on restaurants for select using (true);
create policy "Public read dish_layers" on dish_layers for select using (true);
create policy "Public read food_experiences" on food_experiences for select using (true);
