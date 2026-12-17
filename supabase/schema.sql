-- KickoffFC: saved teams. Run this once in the Supabase dashboard → SQL Editor → New query.
-- It's safe to run again: every statement replaces what it creates.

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
