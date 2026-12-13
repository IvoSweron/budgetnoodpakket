-- Migratie 004: tijdelijke gebeurtenissen voor misbruikpreventie.
-- Alleen toevoegingen; bestaande gegevens blijven ongewijzigd. Herhaalbaar.
--
-- Er wordt GEEN IP-adres opgeslagen, alleen een HMAC (sleutel alleen op de
-- server). Rijen worden na maximaal 24 uur verwijderd: door de applicatie bij
-- elke controle en door de taak uit migratie 005.

create table if not exists public.rate_events (
  id bigint generated always as identity primary key,
  bucket text not null check (bucket in ('scan', 'report')),
  key_hash text not null check (char_length(key_hash) = 64),
  created_at timestamptz not null default now()
);

create index if not exists rate_events_lookup_idx on public.rate_events (bucket, key_hash, created_at);
create index if not exists rate_events_created_idx on public.rate_events (created_at);
create index if not exists report_sends_created_idx on public.report_sends (created_at);

alter table public.rate_events enable row level security;

-- Alleen de server (service_role); bezoekers (anon, authenticated) niet.
grant select, insert, delete on public.rate_events to service_role;
