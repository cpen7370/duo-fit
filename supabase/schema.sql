-- Duo Fit database schema for Supabase (free tier).
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- Safe to run once on a fresh project.

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  calorie_target int,
  protein_target int,
  carbs_target int,
  fat_target int,
  show_name text,
  show_date date,
  created_at timestamptz not null default now()
);

-- ---------- Teams (a team is the two partners) ----------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our team',
  join_code text not null unique,
  race_name text not null default 'HYROX Doubles',
  race_date date not null default '2027-04-04',
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id),
  unique (user_id)
);

-- ---------- Logs ----------
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null default current_date,
  title text not null default 'Workout',
  kind text not null default 'strength',
  duration_min numeric,
  exercises jsonb not null default '[]'::jsonb,
  notes text,
  knee_pain int check (knee_pain between 0 and 10),
  back_pain int check (back_pain between 0 and 10),
  created_at timestamptz not null default now()
);
create index if not exists workouts_user_date on public.workouts (user_id, date desc);

create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null default current_date,
  meal text not null default 'Meal',
  name text not null default '',
  calories numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists food_user_date on public.food_logs (user_id, date desc);

create table if not exists public.weigh_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null default current_date,
  weight numeric not null,
  unique (user_id, date)
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  date date not null,
  weight numeric,
  waist numeric,
  hips numeric,
  chest numeric,
  thigh numeric,
  arm numeric,
  sleep_hours numeric,
  steps int,
  energy int check (energy between 1 and 10),
  hunger int check (hunger between 1 and 10),
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'goal' check (kind in ('goal', 'milestone')),
  title text not null,
  target_date date,
  done boolean not null default false,
  done_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  week_number int,
  start_date date not null,
  end_date date not null,
  title text,
  data jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, start_date)
);

-- Shared calendar of partner sessions
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  date date not null,
  start_time text,
  title text not null,
  location text,
  notes text,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create index if not exists sessions_team_date on public.sessions (team_id, date);

-- ---------- Helper functions ----------
create or replace function public.my_team_id()
returns uuid language sql stable security definer set search_path = public as $$
  select team_id from public.team_members where user_id = auth.uid()
$$;

-- true when the row owner is me or my teammate
create or replace function public.can_see(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select owner = auth.uid() or exists (
    select 1 from public.team_members a
    join public.team_members b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = owner
  )
$$;

-- New sign ups get a profile automatically
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.create_team(team_name text)
returns public.teams language plpgsql security definer set search_path = public as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then
    raise exception 'You are already on a team';
  end if;
  insert into teams (name, join_code)
  values (coalesce(nullif(trim(team_name), ''), 'Our team'),
          upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)))
  returning * into t;
  insert into team_members (team_id, user_id) values (t.id, auth.uid());
  return t;
end $$;

create or replace function public.join_team(code text)
returns public.teams language plpgsql security definer set search_path = public as $$
declare t public.teams;
begin
  if auth.uid() is null then raise exception 'Please sign in first'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then
    raise exception 'You are already on a team';
  end if;
  select * into t from teams where join_code = upper(trim(code));
  if t.id is null then raise exception 'That code was not found'; end if;
  if (select count(*) from team_members where team_id = t.id) >= 2 then
    raise exception 'That team already has two people';
  end if;
  insert into team_members (team_id, user_id) values (t.id, auth.uid());
  return t;
end $$;

-- Keep updated_by / updated_at current on calendar edits
create or replace function public.touch_session()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  new.updated_by = auth.uid();
  return new;
end $$;
drop trigger if exists sessions_touch on public.sessions;
create trigger sessions_touch before insert or update on public.sessions
  for each row execute function public.touch_session();

-- ---------- Row level security ----------
alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.workouts enable row level security;
alter table public.food_logs enable row level security;
alter table public.weigh_ins enable row level security;
alter table public.checkins enable row level security;
alter table public.goals enable row level security;
alter table public.plans enable row level security;
alter table public.sessions enable row level security;

drop policy if exists "read me and partner" on public.profiles;
create policy "read me and partner" on public.profiles for select using (public.can_see(id));
drop policy if exists "update me" on public.profiles;
create policy "update me" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "read my team" on public.teams;
create policy "read my team" on public.teams for select using (id = public.my_team_id());
drop policy if exists "update my team" on public.teams;
create policy "update my team" on public.teams for update using (id = public.my_team_id()) with check (id = public.my_team_id());

drop policy if exists "read my team members" on public.team_members;
create policy "read my team members" on public.team_members for select using (team_id = public.my_team_id());
drop policy if exists "leave team" on public.team_members;
create policy "leave team" on public.team_members for delete using (user_id = auth.uid());

-- Personal tables: I can do anything with my rows, my partner can read them.
do $$
declare tbl text;
begin
  foreach tbl in array array['workouts','food_logs','weigh_ins','checkins','goals','plans'] loop
    execute format('drop policy if exists "read me and partner" on public.%I', tbl);
    execute format('create policy "read me and partner" on public.%I for select using (public.can_see(user_id))', tbl);
    execute format('drop policy if exists "insert mine" on public.%I', tbl);
    execute format('create policy "insert mine" on public.%I for insert with check (user_id = auth.uid())', tbl);
    execute format('drop policy if exists "update mine" on public.%I', tbl);
    execute format('create policy "update mine" on public.%I for update using (user_id = auth.uid()) with check (user_id = auth.uid())', tbl);
    execute format('drop policy if exists "delete mine" on public.%I', tbl);
    execute format('create policy "delete mine" on public.%I for delete using (user_id = auth.uid())', tbl);
  end loop;
end $$;

-- Calendar: either partner can add, edit or remove team sessions.
drop policy if exists "team read" on public.sessions;
create policy "team read" on public.sessions for select using (team_id = public.my_team_id());
drop policy if exists "team insert" on public.sessions;
create policy "team insert" on public.sessions for insert with check (team_id = public.my_team_id());
drop policy if exists "team update" on public.sessions;
create policy "team update" on public.sessions for update using (team_id = public.my_team_id()) with check (team_id = public.my_team_id());
drop policy if exists "team delete" on public.sessions;
create policy "team delete" on public.sessions for delete using (team_id = public.my_team_id());

grant execute on function public.create_team(text) to authenticated;
grant execute on function public.join_team(text) to authenticated;
