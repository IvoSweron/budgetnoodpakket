-- Plak dit in Supabase: SQL Editor -> New query -> Run

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  profile jsonb,
  answers jsonb,
  total_score numeric,
  hours integer,
  risk_level text,
  weakest_category text,
  category_scores jsonb
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null,
  scan_id uuid references public.scans(id) on delete set null,
  hours integer,
  consent boolean not null default false,
  consent_text text
);

create index if not exists leads_email_idx on public.leads (email);

-- Beveiliging: niemand kan vanuit de browser lezen of schrijven.
-- De website schrijft alleen via de server (service role key).
alter table public.scans enable row level security;
alter table public.leads enable row level security;
