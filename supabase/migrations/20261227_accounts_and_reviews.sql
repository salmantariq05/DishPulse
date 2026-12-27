-- DishPulse accounts, reviews, limits, background stats and daily snapshots.
-- Every rule lives in the database, so it holds even if someone skips the website and calls the API directly.

create extension if not exists pg_cron;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Catalogue ids that reviews may point to (the full catalogue stays in src/data/dishes.ts)
create table public.dishes (
  id text primary key,
  name text not null
);
insert into public.dishes (id, name) values
  ('chicken-tikka-pizza', 'Chicken Tikka Pizza'),
  ('chicken-fajita-pizza', 'Chicken Fajita Pizza'),
  ('malai-boti-pizza', 'Malai Boti Pizza'),
  ('zinger-burger', 'Zinger Burger'),
  ('beef-burger', 'Beef Burger'),
  ('chapli-kebab-burger', 'Chapli Kebab Burger'),
  ('chicken-broast', 'Chicken Broast'),
  ('chicken-malai-boti', 'Chicken Malai Boti'),
  ('chicken-karahi', 'Chicken Karahi'),
  ('chicken-shawarma', 'Chicken Shawarma'),
  ('loaded-fries', 'Loaded Fries'),
  ('mint-margarita', 'Mint Margarita'),
  ('gulab-jamun', 'Gulab Jamun'),
  ('mango-shake', 'Mango Shake');

-- One row per account. Nobody can change their own role through the API.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'diner' check (role in ('diner', 'moderator')),
  created_at timestamptz not null default now()
);

create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.create_profile();

create table public.food_experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  idempotency_key uuid not null,
  dish_id text not null references public.dishes(id),
  branch_name text not null check (branch_name in ('Peshawar — University Road (Demo)')),
  overall_score numeric(2,1) not null check (overall_score between 1 and 5),
  temperature_score smallint not null check (temperature_score between 1 and 5),
  execution_score smallint not null check (execution_score between 1 and 5),
  focus_layer text not null check (char_length(focus_layer) between 1 and 80),
  tasting_note text not null check (char_length(btrim(tasting_note)) between 12 and 400),
  diner_handle text check (char_length(diner_handle) between 1 and 40),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index food_experiences_dish_recent on public.food_experiences (dish_id, created_at desc, id desc);
create index food_experiences_recent on public.food_experiences (created_at desc, id desc);
create index food_experiences_user_recent on public.food_experiences (user_id, created_at desc);

-- At most 5 check-ins per account every 10 minutes
create function private.limit_experiences() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- One at a time per account, so parallel requests cannot slip past the count
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  -- A retry of a saved check-in is not a new one; let the unique key report it
  if exists (select 1 from public.food_experiences
             where user_id = new.user_id and idempotency_key = new.idempotency_key) then
    return new;
  end if;
  if (select count(*) from public.food_experiences
      where user_id = new.user_id and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'rate_limited' using errcode = 'PT429';
  end if;
  return new;
end $$;
create trigger limit_experiences before insert on public.food_experiences
  for each row execute function private.limit_experiences();

create function private.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'moderator')
$$;

-- Averages worked out in the background, so page loads never add up reviews
create table public.dish_stats (
  dish_id text not null references public.dishes(id) on delete cascade,
  branch_name text not null,
  live_avg numeric(2,1), live_n int not null,
  recent_avg numeric(2,1), recent_n int not null,
  hist_avg numeric(2,1), hist_n int not null,
  updated_at timestamptz not null default now(),
  primary key (dish_id, branch_name)
);

create function private.refresh_dish_stats() returns void
language plpgsql set search_path = '' as $$
begin
  create temp table fresh on commit drop as
    select dish_id, branch_name,
      round(avg(overall_score) filter (where created_at > now() - interval '2 hours'), 1) as live_avg,
      count(*) filter (where created_at > now() - interval '2 hours') as live_n,
      round(avg(overall_score) filter (where created_at > now() - interval '7 days'), 1) as recent_avg,
      count(*) filter (where created_at > now() - interval '7 days') as recent_n,
      round(avg(overall_score), 1) as hist_avg, count(*) as hist_n
    from public.food_experiences
    where status = 'published' and created_at > now() - interval '90 days'
    group by dish_id, branch_name;
  delete from public.dish_stats s where not exists
    (select 1 from pg_temp.fresh f where f.dish_id = s.dish_id and f.branch_name = s.branch_name);
  insert into public.dish_stats as s
    (dish_id, branch_name, live_avg, live_n, recent_avg, recent_n, hist_avg, hist_n)
    select * from pg_temp.fresh
  on conflict (dish_id, branch_name) do update set
    live_avg = excluded.live_avg, live_n = excluded.live_n,
    recent_avg = excluded.recent_avg, recent_n = excluded.recent_n,
    hist_avg = excluded.hist_avg, hist_n = excluded.hist_n, updated_at = now();
end $$;

-- Daily copy of reviews and roles, kept for 7 days. Guards against bad edits, not against losing the project.
create table private.snapshots (
  taken_on date primary key default current_date,
  experiences jsonb not null,
  profiles jsonb not null
);
create function private.take_snapshot() returns void
language sql set search_path = '' as $$
  insert into private.snapshots (experiences, profiles) values (
    (select coalesce(jsonb_agg(to_jsonb(e)), '[]') from public.food_experiences e),
    (select coalesce(jsonb_agg(to_jsonb(p)), '[]') from public.profiles p))
  on conflict (taken_on) do update set experiences = excluded.experiences, profiles = excluded.profiles;
  delete from private.snapshots where taken_on < current_date - 7;
$$;

select cron.schedule('refresh-dish-stats', '* * * * *', 'select private.refresh_dish_stats()');
select cron.schedule('daily-snapshot', '30 21 * * *', 'select private.take_snapshot()');
select cron.schedule('trim-cron-history', '0 22 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);

-- Who can do what
alter table public.dishes enable row level security;
alter table public.profiles enable row level security;
alter table public.food_experiences enable row level security;
alter table public.dish_stats enable row level security;
alter table private.snapshots enable row level security;

revoke all on public.dishes, public.profiles, public.food_experiences, public.dish_stats from anon, authenticated;
grant select on public.dishes, public.dish_stats to anon, authenticated;
grant select on public.profiles to authenticated;
-- user_id is left out on purpose: reviews are public, accounts are not
grant select (id, dish_id, branch_name, overall_score, temperature_score, execution_score,
  focus_layer, tasting_note, diner_handle, status, created_at)
  on public.food_experiences to anon, authenticated;
grant insert (idempotency_key, dish_id, branch_name, overall_score, temperature_score,
  execution_score, focus_layer, tasting_note, diner_handle)
  on public.food_experiences to authenticated;
grant update (status) on public.food_experiences to authenticated;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_moderator() to authenticated;

create policy "Anyone reads dishes" on public.dishes for select to anon, authenticated using (true);
create policy "Anyone reads stats" on public.dish_stats for select to anon, authenticated using (true);
create policy "People read their own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Visitors read published reviews" on public.food_experiences for select to anon
  using (status = 'published');
create policy "Members read published reviews, moderators read all" on public.food_experiences
  for select to authenticated using (status = 'published' or (select private.is_moderator()));
create policy "Members add their own reviews" on public.food_experiences for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'published');
create policy "Moderators hide or restore reviews" on public.food_experiences for update to authenticated
  using ((select private.is_moderator())) with check ((select private.is_moderator()));
