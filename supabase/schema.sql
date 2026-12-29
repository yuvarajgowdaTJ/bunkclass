-- BunkClass database schema for Supabase
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Every table is protected by Row Level Security: a student can only
-- read and write their own rows.

create extension if not exists pgcrypto;

-- One profile per registered student
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  college text not null default '',
  semester int,
  target_percent numeric not null default 75 check (target_percent >= 50 and target_percent <= 95),
  created_at timestamptz not null default now()
);

-- Subjects, including portal carry-over counts
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  code text not null default '',
  color text not null default '#7c5cff',
  initial_attended int not null default 0 check (initial_attended >= 0),
  initial_total int not null default 0 check (initial_total >= initial_attended),
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, name, code)
);

-- Dated Present / Absent marks
create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  date date not null check (date <= current_date),
  status text not null check (status in ('present', 'absent')),
  created_at timestamptz not null default now()
);

-- Weekly timetable slots, Monday to Saturday
create table if not exists public.timetable_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  day_of_week int not null check (day_of_week between 1 and 6),
  start_time time not null,
  end_time time not null check (end_time > start_time),
  room text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists subjects_user_idx on public.subjects (user_id);
create index if not exists attendance_user_date_idx on public.attendance_records (user_id, date);
create index if not exists attendance_subject_idx on public.attendance_records (subject_id);
create index if not exists timetable_user_day_idx on public.timetable_entries (user_id, day_of_week);

-- Row Level Security: own rows only
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.attendance_records enable row level security;
alter table public.timetable_entries enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own subjects" on public.subjects;
create policy "own subjects" on public.subjects
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own attendance" on public.attendance_records;
create policy "own attendance" on public.attendance_records
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own timetable" on public.timetable_entries;
create policy "own timetable" on public.timetable_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Create a profile automatically when a student registers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Table privileges for signed-in students (Row Level Security above
-- still limits every student to their own rows)
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.subjects to authenticated;
grant select, insert, update, delete on public.attendance_records to authenticated;
grant select, insert, update, delete on public.timetable_entries to authenticated;
