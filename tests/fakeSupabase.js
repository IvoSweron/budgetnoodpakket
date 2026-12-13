// Kleine nagebootste Supabase-client (alleen in tests). Ondersteunt de
// queryvormen die de app gebruikt: select (met count/head), eq, gte, lt,
// maybeSingle, single, insert, update, delete. Bewaart rijen in geheugen.

export function fakeSupabase(initial = {}) {
  const tables = { scans: [], report_sends: [], rate_events: [], ...structuredClone(initial) };
  let seq = 1000;
  const log = [];

  function from(table) {
    const rows = () => (tables[table] ||= []);
    const q = { op: "select", filters: [], count: false, head: false, values: null, returning: false };
    const match = (r) => q.filters.every(([op, k, v]) => (op === "eq" ? r[k] === v : op === "gte" ? r[k] >= v : op === "lt" ? r[k] < v : true));

    function run() {
      log.push({ table, op: q.op, values: q.values });
      if (q.op === "insert") {
        const row = { id: `${table}-${seq++}`, created_at: new Date(q.now ?? Date.now()).toISOString(), ...q.values };
        if (table === "report_sends" && rows().some((r) => r.scan_id === row.scan_id && r.email_hash === row.email_hash)) {
          return { data: null, error: { code: "23505" } };
        }
        if (table === "scans" && rows().some((r) => r.result_token === row.result_token)) return { data: null, error: { code: "23505" } };
        rows().push(row);
        return { data: q.returning ? { id: row.id } : null, error: null };
      }
      if (q.op === "update") {
        rows().filter(match).forEach((r) => Object.assign(r, q.values));
        return { data: null, error: null };
      }
      if (q.op === "delete") {
        const keep = rows().filter((r) => !match(r));
        tables[table] = keep;
        return { data: null, error: null };
      }
      const found = rows().filter(match);
      if (q.count) return { count: found.length, data: q.head ? null : found, error: null };
      return { data: found, error: null };
    }

    const chain = {
      select(_cols, opts) { if (q.op === "insert") q.returning = true; else { q.count = Boolean(opts?.count); q.head = Boolean(opts?.head); } return chain; },
      eq(k, v) { q.filters.push(["eq", k, v]); return chain; },
      gte(k, v) { q.filters.push(["gte", k, v]); return chain; },
      lt(k, v) { q.filters.push(["lt", k, v]); return chain; },
      insert(values) { q.op = "insert"; q.values = values; return chain; },
      update(values) { q.op = "update"; q.values = values; return chain; },
      delete() { q.op = "delete"; return chain; },
      maybeSingle() { const r = run(); return Promise.resolve({ data: r.data?.[0] ?? null, error: r.error }); },
      single() { return Promise.resolve(run()); },
      then(resolve, reject) { try { resolve(run()); } catch (e) { reject(e); } },
    };
    return chain;
  }

  return { from, tables, log };
}
