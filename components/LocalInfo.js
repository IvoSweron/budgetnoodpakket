"use client";

import { useState } from "react";
import { NATIONAL } from "../lib/local-info/data";

const REASONS = {
  ongeldige_postcode: "Vul de 4 cijfers van je postcode in.",
  postcode_niet_gevonden: "Deze postcode is niet gevonden.",
  dienst_niet_bereikbaar: "De opzoekdienst is nu niet bereikbaar. Probeer het later nog eens.",
};

export function useLocalInfo() {
  const [pc, setPc] = useState("");
  const [state, setState] = useState({ status: "idle", info: null, error: null });
  async function lookup(e) {
    e?.preventDefault();
    if (!/^[1-9][0-9]{3}$/.test(pc)) return setState({ status: "error", info: null, error: REASONS.ongeldige_postcode });
    setState({ status: "loading", info: null, error: null });
    try {
      const res = await fetch(`/api/local-info?pc=${pc}`);
      const data = await res.json();
      if (!data.ok) return setState({ status: "error", info: null, error: REASONS[data.reason] || REASONS.dienst_niet_bereikbaar });
      setState({ status: "done", info: data, error: null });
    } catch {
      setState({ status: "error", info: null, error: REASONS.dienst_niet_bereikbaar });
    }
  }
  return { pc, setPc, lookup, ...state };
}

export function PostcodeForm({ pc, setPc, lookup, status, error }) {
  return (
    <form onSubmit={lookup} style={{ marginTop: 8 }}>
      <label htmlFor="pc4" className="small">Postcode (alleen de 4 cijfers, we slaan hem niet op)</label>
      <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
        <input id="pc4" type="text" inputMode="numeric" maxLength={4} placeholder="1234" value={pc}
          onChange={(e) => setPc(e.target.value.replace(/\D/g, ""))} style={{ maxWidth: 120 }} />
        <button className="btn" disabled={status === "loading"}>{status === "loading" ? "Zoeken..." : "Zoek op"}</button>
      </div>
      {error && <p className="small" style={{ color: "#c62828" }}>{error}</p>}
    </form>
  );
}

export function RegionDetails({ info }) {
  if (!info) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <p style={{ margin: "6px 0" }}>
        <strong>{info.woonplaats || info.gemeente}</strong>
        {info.gemeente && info.woonplaats !== info.gemeente ? `, gemeente ${info.gemeente}` : ""}
        {info.provincie ? ` (${info.provincie})` : ""}
      </p>
      {info.veiligheidsregio && <p style={{ margin: "6px 0" }}><strong>Veiligheidsregio:</strong> {info.veiligheidsregio}</p>}
      {info.rampenzender ? (
        <>
          <p style={{ margin: "6px 0" }}><strong>Rampenzender:</strong> {info.rampenzender.name}</p>
          <p className="small" style={{ margin: "4px 0" }}>
            FM: {info.rampenzender.fm.map(([plaats, mhz]) => `${mhz} MHz (${plaats})`).join(" · ")}. Kies de zender die het dichtst bij je woont.
            Op een DAB-radio vind je de regionale omroep automatisch.
          </p>
        </>
      ) : (
        <p className="small">De rampenzender kon niet automatisch worden bepaald. Je regionale publieke omroep is de rampenzender.</p>
      )}
      <p className="small" style={{ marginTop: 8 }}>
        Bronnen: {info.sources.map((s, i) => <span key={s.url}>{i > 0 ? " · " : ""}<a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></span>)} (gecontroleerd {info.sources[0]?.checked}).
      </p>
    </div>
  );
}

export default function LocalInfo() {
  const li = useLocalInfo();
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Belangrijke nummers en kanalen</h2>
      {NATIONAL.map((n) => (
        <p key={n.label} style={{ margin: "6px 0" }}><strong>{n.label}</strong> – {n.text}</p>
      ))}
      <p style={{ margin: "6px 0" }}><strong>Regionale omroep</strong> – bij een ramp de officiële rampenzender in jouw regio.</p>
      <h3 style={{ marginBottom: 4 }}>Wat geldt er bij jou?</h3>
      <PostcodeForm {...li} />
      {li.status === "done" && <RegionDetails info={li.info} />}
      <p style={{ marginTop: 12 }}>
        <a href={li.info ? `/noodkaart?pc=${li.info.postcode}` : "/noodkaart"} className="btn btn-secondary btn-block">Maak je printbare noodkaart</a>
      </p>
      <p className="small">
        Opvanglocaties en actuele instructies worden alleen tijdens een crisis bekendgemaakt, via NL-Alert, de rampenzender
        en de website van je veiligheidsregio. Die tonen we hier bewust niet.
      </p>
    </div>
  );
}
