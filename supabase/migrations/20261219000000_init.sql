create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  coach_id uuid references auth.users (id)
);
create table public.drills (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id),
  kind text not null,
  reps int not null check (reps > 0),
  ts timestamptz not null default now()
);
create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id),
  channel text not null check (channel in ('production', 'experiment')),
  update_id text,
  event text not null,
  ts timestamptz not null default now()
);

alter table public.athletes enable row level security;
alter table public.drills enable row level security;
alter table public.app_events enable row level security;

-- The app (anon key) may list athletes and write its own drills and events; it can read nothing back.
create policy athletes_anon_read on public.athletes for select to anon using (true);
create policy drills_anon_insert on public.drills for insert to anon with check (true);
create policy events_anon_insert on public.app_events for insert to anon with check (true);

-- A coach (authenticated) sees only the rows of their own athletes.
create policy athletes_coach on public.athletes for select to authenticated using (coach_id = auth.uid());
create policy drills_coach on public.drills for select to authenticated
  using (athlete_id in (select id from public.athletes where coach_id = auth.uid()));
create policy events_coach on public.app_events for select to authenticated
  using (athlete_id in (select id from public.athletes where coach_id = auth.uid()));

grant select on public.athletes to anon, authenticated;
grant insert on public.drills, public.app_events to anon;
grant select on public.drills, public.app_events to authenticated;

-- Storage: coaches keep drill notes (PDF/images) in a private bucket, one folder per coach.
insert into storage.buckets (id, name, public) values ('drill-notes', 'drill-notes', false) on conflict do nothing;
create policy notes_coach_rw on storage.objects for all to authenticated
  using (bucket_id = 'drill-notes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'drill-notes' and (storage.foldername(name))[1] = auth.uid()::text);
