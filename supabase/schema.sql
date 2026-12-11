-- Jiangu 鑒古 — shared "Today's players" table.
-- Run once in the Supabase SQL editor (Project → SQL Editor → New query → paste → Run).
--
-- Security model: the site uses the public "anon" key. Row-level security allows anyone to INSERT a
-- guess for today (China Standard Time ± 1 day, scores within their valid ranges) and to READ guesses.
-- Nobody can UPDATE or DELETE through the API. One row per browser per object (unique client_id).

create table if not exists public.guesses (
  id            bigint generated always as identity primary key,
  day           date        not null,
  idx           smallint    not null check (idx between 0 and 9),
  object_id     text        not null check (char_length(object_id) <= 64),
  client_id     uuid        not null,
  lat           real        check (lat between -90 and 90),
  lon           real        check (lon between -180 and 180),
  period_id     text        not null check (char_length(period_id) <= 40),
  geo_points    smallint    check (geo_points between 0 and 5000),
  chrono_points smallint    not null check (chrono_points between 0 and 5000),
  distance_km   integer     check (distance_km between 0 and 20000),
  gap_years     integer     not null check (gap_years between 0 and 10000),
  created_at    timestamptz not null default now(),
  unique (day, idx, client_id)
);

create index if not exists guesses_day_idx on public.guesses (day, idx);

alter table public.guesses enable row level security;

drop policy if exists "read guesses" on public.guesses;
create policy "read guesses" on public.guesses for select to anon using (true);

drop policy if exists "insert today's guesses" on public.guesses;
create policy "insert today's guesses" on public.guesses for insert to anon
  with check (day between ((now() at time zone 'Asia/Shanghai')::date - 1) and ((now() at time zone 'Asia/Shanghai')::date + 1));

-- Only the columns the site needs are exposed to the anon role (client_id is never readable).
revoke all on public.guesses from anon;
grant insert (day, idx, object_id, client_id, lat, lon, period_id, geo_points, chrono_points, distance_km, gap_years) on public.guesses to anon;
grant select (day, idx, object_id, lat, lon, period_id, geo_points, chrono_points, distance_km, gap_years) on public.guesses to anon;
