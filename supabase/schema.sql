-- TRAFFICX AI starter schema. Apply only after configuring Supabase Auth,
-- reviewing role assignment, and validating production RLS policies.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null check (role in ('System Administrator','Traffic Control Operator','Traffic Police','Hospital','Emergency Dispatch','Technical & Cybersecurity','Management')),
  agency text,
  created_at timestamptz not null default now()
);

create or replace function public.current_app_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  category text not null,
  title text not null,
  severity text not null check (severity in ('Critical','High','Medium','Low')),
  location text not null,
  source text,
  confidence integer check (confidence between 0 and 100),
  description text,
  status text not null default 'Needs verification' check (status in ('Needs verification','Verified','Responding','Resolved')),
  verified_by uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agency_messages (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id) on delete cascade,
  agency text not null,
  message text not null,
  status text not null default 'Awaiting acknowledgement' check (status in ('Awaiting acknowledgement','Acknowledged')),
  sent_by uuid references public.profiles(id),
  acknowledged_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  acknowledged_at timestamptz
);

create table if not exists public.traffic_signals (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  name text not null,
  area text not null,
  state text not null default 'RED' check (state in ('RED','AMBER','GREEN')),
  simulation_only boolean not null default true,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.emergency_corridors (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.incidents(id),
  origin text not null,
  destination text not null,
  eta_minutes integer,
  status text not null default 'En route' check (status in ('En route','Cancelled','Completed')),
  simulation_only boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.incidents enable row level security;
alter table public.agency_messages enable row level security;
alter table public.traffic_signals enable row level security;
alter table public.emergency_corridors enable row level security;
alter table public.audit_logs enable row level security;

-- A profile cannot assign its own role. Provision profiles using a trusted,
-- server-side admin path. Do not ship a service-role key to the browser.
create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "admin reads profiles" on public.profiles for select to authenticated using (public.current_app_role() = 'System Administrator');

create policy "authenticated read incidents" on public.incidents for select to authenticated using (true);
create policy "authorized create incidents" on public.incidents for insert to authenticated
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Emergency Dispatch'));
create policy "authorized review incidents" on public.incidents for update to authenticated
  using (public.current_app_role() in ('System Administrator','Traffic Control Operator','Traffic Police','Emergency Dispatch'))
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Traffic Police','Emergency Dispatch'));

create policy "read agency messages" on public.agency_messages for select to authenticated using (
  public.current_app_role() in ('System Administrator','Traffic Control Operator','Traffic Police','Hospital','Emergency Dispatch','Management')
);
create policy "authorized send agency messages" on public.agency_messages for insert to authenticated
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Emergency Dispatch'));
create policy "authorized acknowledge messages" on public.agency_messages for update to authenticated
  using (public.current_app_role() in ('System Administrator','Traffic Control Operator','Traffic Police','Hospital','Emergency Dispatch'))
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Traffic Police','Hospital','Emergency Dispatch'));

create policy "read signal state" on public.traffic_signals for select to authenticated using (true);
create policy "authorized signal override" on public.traffic_signals for update to authenticated
  using (public.current_app_role() in ('System Administrator','Traffic Control Operator'))
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator'));

create policy "read corridors" on public.emergency_corridors for select to authenticated using (true);
create policy "authorized create corridors" on public.emergency_corridors for insert to authenticated
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Emergency Dispatch'));
create policy "authorized update corridors" on public.emergency_corridors for update to authenticated
  using (public.current_app_role() in ('System Administrator','Traffic Control Operator','Emergency Dispatch'))
  with check (public.current_app_role() in ('System Administrator','Traffic Control Operator','Emergency Dispatch'));

create policy "authorized read audit logs" on public.audit_logs for select to authenticated
  using (public.current_app_role() in ('System Administrator','Technical & Cybersecurity'));
create policy "authenticated create audit logs" on public.audit_logs for insert to authenticated
  with check (actor_id = auth.uid());
