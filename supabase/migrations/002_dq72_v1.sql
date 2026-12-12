-- Migratie 002: DQ-72 v1.0
-- Alleen toevoegingen. Er wordt niets verwijderd of overschreven.
-- Veilig om meer dan één keer uit te voeren.
--
-- Uitvoeren: maak eerst een back-up (Database -> Backups), daarna
-- Supabase SQL Editor -> New query -> plak dit bestand -> Run.

-- 1. Nieuwe kolommen in scans --------------------------------------------
alter table public.scans add column if not exists model_version text;
alter table public.scans add column if not exists assessed_at timestamptz;
alter table public.scans add column if not exists facts jsonb;
alter table public.scans add column if not exists audit jsonb;
alter table public.scans add column if not exists score_confirmed integer;
alter table public.scans add column if not exists score_possible integer;
alter table public.scans add column if not exists completeness numeric;
alter table public.scans add column if not exists provisional boolean;
alter table public.scans add column if not exists label text;
alter table public.scans add column if not exists critical_flags jsonb;
alter table public.scans add column if not exists uncertainties jsonb;
alter table public.scans add column if not exists region_code text;
alter table public.scans add column if not exists result_token text;

-- Bestaande scans uit versie 0.1 herkenbaar maken (alleen lege velden).
update public.scans set model_version = 'v0.1' where model_version is null;
update public.scans set assessed_at = created_at where assessed_at is null;

-- Geen standaardwaarde voor model_version: de huidige scan (v0.1) blijft rijen
-- zonder modelversie opslaan. Leeg betekent dus altijd 'v0.1'.
alter table public.scans alter column assessed_at set default now();

-- Privélink: uniek, alleen voor rijen die er een hebben.
create unique index if not exists scans_result_token_key
  on public.scans (result_token) where result_token is not null;
create index if not exists scans_assessed_at_idx on public.scans (assessed_at);

-- 2. Geschiedenis bij het bijwerken van een uitslag ------------------------
create table if not exists public.scan_history (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  created_at timestamptz not null default now(),
  model_version text not null,
  facts jsonb,
  audit jsonb,
  score_confirmed integer,
  score_possible integer,
  completeness numeric,
  critical_flags jsonb
);
create index if not exists scan_history_scan_id_idx on public.scan_history (scan_id);

-- 3. Prijzentabel voor de boodschappenlijst (los van de score) -------------
create table if not exists public.prices (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  product_key text not null,
  variant text not null check (variant in ('budget', 'standaard', 'uitgebreid')),
  name text not null,
  price_eur numeric not null check (price_eur >= 0),
  shop text not null,
  url text not null,
  checked_on date not null,
  affiliate boolean not null default false,
  own_product boolean not null default false
);
create index if not exists prices_product_key_idx on public.prices (product_key);

-- 4. Beveiliging: geen toegang vanuit de browser ----------------------------
-- RLS aan zonder policies: alleen de server (service role key) kan lezen en schrijven.
alter table public.scan_history enable row level security;
alter table public.prices enable row level security;
