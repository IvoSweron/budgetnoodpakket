-- Migratie 003: verzendregister voor de gratis pdf-uitslag.
-- Alleen toevoegingen; bestaande gegevens blijven ongewijzigd. Herhaalbaar.
-- Het e-mailadres zelf wordt NIET opgeslagen, alleen een hash
-- (sha256 van scan-id en adres) om dubbele verzending te voorkomen.

create table if not exists public.report_sends (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  email_hash text not null,
  provider_id text,
  created_at timestamptz not null default now(),
  unique (scan_id, email_hash)
);

create index if not exists report_sends_scan_id_idx on public.report_sends (scan_id);

alter table public.report_sends enable row level security;

-- Alleen de server (service_role) krijgt toegang; bezoekers (anon,
-- authenticated) niet. Nodig omdat Supabase nieuwe tabellen niet
-- automatisch openzet voor service_role.
grant select, insert, update, delete on public.report_sends to service_role;
