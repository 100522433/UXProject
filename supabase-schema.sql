-- Navi Wrocławska – Supabase Schema & Row-Level Security (RLS)
-- Run this in your Supabase SQL Editor before enabling authentication.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  last_name text,
  university text,
  preferred_language text default 'en',
  nationality text,
  interests text[] default '{}',
  meal_budget_pln integer default 30,
  shopping_budget_pln integer default 200,
  dietary_preferences text[] default '{}',
  email_notifications boolean default true,
  onboarding_completed boolean default false,
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create table if not exists public.saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id text not null,
  place_name text,
  category text,
  created_at timestamptz default now(),
  unique(user_id, place_id)
);

alter table public.saved_places enable row level security;

create policy "Users can manage own saved places"
  on public.saved_places for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.student_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  place_id text not null,
  overall smallint not null check (overall between 1 and 5),
  affordability smallint not null check (affordability between 1 and 5),
  quality smallint not null check (quality between 1 and 5),
  accessibility smallint not null check (accessibility between 1 and 5),
  english_friendly smallint not null check (english_friendly between 1 and 5),
  comment text,
  created_at timestamptz default now()
);

alter table public.student_reviews enable row level security;

create policy "Anyone can read student reviews"
  on public.student_reviews for select
  using (true);

create policy "Authenticated users can insert own reviews"
  on public.student_reviews for insert
  with check (auth.uid() = user_id);

create policy "Users can update own reviews"
  on public.student_reviews for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own reviews"
  on public.student_reviews for delete
  using (auth.uid() = user_id);