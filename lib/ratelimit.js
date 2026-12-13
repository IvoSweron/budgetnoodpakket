// Misbruikpreventie: limieten per (gepseudonimiseerd) IP-adres en per dag.
//
// - Gebeurtenissen staan in public.rate_events met alleen een HMAC van het
//   IP-adres, nooit het IP-adres zelf.
// - Rijen ouder dan 24 uur worden bij elke controle verwijderd en daarnaast
//   elk kwartier door een databasetaak (migratie 005).
// - Alle limieten zijn instelbaar via omgevingsvariabelen.

export const RETENTION_MS = 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;

const int = (v, d) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export function limitsFromEnv(env = process.env) {
  return {
    reportsPerIpPerHour: int(env.RATE_LIMIT_REPORTS_PER_HOUR, 5),
    scansPerIpPerHour: int(env.RATE_LIMIT_SCANS_PER_HOUR, 30),
    reportsPerDay: int(env.REPORT_DAILY_LIMIT, 30),
  };
}

// Verwijdert verlopen gebeurtenissen (ouder dan 24 uur).
export async function purgeExpired(supabase, now = Date.now()) {
  const cutoff = new Date(now - RETENTION_MS).toISOString();
  const { error } = await supabase.from("rate_events").delete().lt("created_at", cutoff);
  if (error) console.error("Rate limit: opschonen mislukt:", error.code);
}

// Telt gebeurtenissen in het venster en registreert deze aanvraag als die
// binnen de limiet valt. Geeft { ok, count }.
export async function hit(supabase, { bucket, keyHash, limit, windowMs = HOUR_MS, now = Date.now() }) {
  await purgeExpired(supabase, now);
  const since = new Date(now - windowMs).toISOString();
  const { count, error } = await supabase
    .from("rate_events")
    .select("id", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("key_hash", keyHash)
    .gte("created_at", since);
  if (error) {
    // Bij een databasefout liever weigeren dan onbeperkt doorlaten.
    console.error("Rate limit: tellen mislukt:", error.code);
    return { ok: false, count: null, error: true };
  }
  if ((count ?? 0) >= limit) return { ok: false, count };
  const ins = await supabase.from("rate_events").insert({ bucket, key_hash: keyHash });
  if (ins.error) console.error("Rate limit: registreren mislukt:", ins.error.code);
  return { ok: true, count: (count ?? 0) + 1 };
}

// Totaal aantal verzonden pdf's in de afgelopen 24 uur (alle bezoekers samen).
export async function reportsLast24h(supabase, now = Date.now()) {
  const since = new Date(now - RETENTION_MS).toISOString();
  const { count, error } = await supabase
    .from("report_sends")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if (error) {
    console.error("Daglimiet: tellen mislukt:", error.code);
    return null;
  }
  return count ?? 0;
}
