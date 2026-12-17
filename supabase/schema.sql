-- KickoffFC: saved teams and followed clubs. Run this in the Supabase dashboard → SQL Editor →
-- New query. It's safe to run again: every statement replaces or skips what already exists.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  -- Filled in from the signed-in user, so the browser never chooses whose team it is.
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- The players as the app stores them: [{ id, name, position, rating, photo, club, ... }]
  players jsonb not null default '[]'::jsonb
    check (jsonb_typeof(players) = 'array' and jsonb_array_length(players) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teams_user_id_idx on public.teams (user_id);

-- Row-level security: the publishable key is public, so these rules are what stop anyone from
-- reading or changing another user's teams. Signed-out visitors get nothing at all.
alter table public.teams enable row level security;

drop policy if exists "Users read their own teams" on public.teams;
create policy "Users read their own teams" on public.teams
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own teams" on public.teams;
create policy "Users create their own teams" on public.teams
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own teams" on public.teams;
create policy "Users update their own teams" on public.teams
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own teams" on public.teams;
create policy "Users delete their own teams" on public.teams
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Signed-in users may use the table (the policies above still limit them to their own rows).
grant select, insert, update, delete on public.teams to authenticated;
revoke all on public.teams from anon;

-- Keep updated_at current on every change.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists teams_touch_updated_at on public.teams;
create trigger teams_touch_updated_at
  before update on public.teams
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------------------------------------
-- Followed clubs, for the My KickoffFC page. A club id says where it's from, because
-- football-data.org and ESPN number clubs differently: "football-data:57" or "espn:182".
-- ------------------------------------------------------------------------------------------
create table if not exists public.follows (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  club_id text not null check (club_id ~ '^(football-data|espn):[0-9]+$'),
  name text not null check (char_length(name) between 1 and 80),
  short_name text check (char_length(short_name) <= 80),
  crest text check (char_length(crest) <= 300),
  competition text not null check (char_length(competition) between 1 and 10),
  created_at timestamptz not null default now(),
  primary key (user_id, club_id)
);

alter table public.follows enable row level security;

drop policy if exists "Users read their own follows" on public.follows;
create policy "Users read their own follows" on public.follows
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users follow clubs for themselves" on public.follows;
create policy "Users follow clubs for themselves" on public.follows
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users unfollow their own clubs" on public.follows;
create policy "Users unfollow their own clubs" on public.follows
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on public.follows to authenticated;
revoke all on public.follows from anon;
