-- Additive, backwards-compatible Pakistan branch menu migration.
-- Existing price_usd values and existing records are not rewritten or dropped.
alter table if exists public.dishes
  add column if not exists currency_code text not null default 'USD',
  add column if not exists price_pkr numeric(10,2);

create table if not exists public.branch_menu (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  dish_id text not null references public.dishes(id) on delete cascade,
  price_pkr numeric(10,2),
  is_available boolean not null default true,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','owner_submitted','community_confirmed','officially_verified')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (branch_id, dish_id),
  check (price_pkr is null or price_pkr >= 0)
);
create index if not exists idx_branch_menu_branch_available on public.branch_menu (branch_id,is_available);
alter table public.branch_menu enable row level security;
drop policy if exists "Public read branch menu" on public.branch_menu;
create policy "Public read branch menu" on public.branch_menu for select using (true);
comment on table public.branch_menu is 'Branch-specific availability and PKR pricing; entries are unverified until evidence is reviewed.';
comment on column public.dishes.price_pkr is 'Optional PKR price; null means price has not been verified.';
