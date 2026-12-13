-- Migratie 005: automatische opschoning van rate_events, ook zonder verkeer.
-- Vereist de extensie pg_cron (Supabase: Database → Extensions → pg_cron).
-- Verwijdert elk kwartier alleen rijen uit rate_events die ouder zijn dan 24 uur.
-- Raakt geen andere tabellen. Herhaalbaar: een bestaande taak met dezelfde
-- naam wordt eerst uitgeschreven.

create extension if not exists pg_cron with schema extensions;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'rate-events-opschonen') then
    perform cron.unschedule('rate-events-opschonen');
  end if;
end $$;

select cron.schedule(
  'rate-events-opschonen',
  '*/15 * * * *',
  $$delete from public.rate_events where created_at < now() - interval '24 hours'$$
);

-- Controle (alleen lezen): toont de taak en de laatste uitvoeringen.
-- select jobname, schedule, active from cron.job where jobname = 'rate-events-opschonen';
-- select status, start_time from cron.job_run_details order by start_time desc limit 5;
