"use client";

import { useRef, useState } from "react";
import { buildReport, formatDate, SCORE_NOTE } from "../lib/dq72/report";
import { DISCLAIMER } from "../lib/dq72/disclaimer";

const LABEL_COLOR = { voorbereid: "#2e7d32", op_weg: "#c9a400", basis: "#e07b00", kwetsbaar: "#c62828" };
const barColor = (s) => (s >= 80 ? "#2e7d32" : s >= 60 ? "#c9a400" : s >= 40 ? "#e07b00" : "#c62828");

// Uitslag op het scherm: A score, B categorieën, C tekorten, D landelijke
// noodinformatie, daarna de pdf per e-mail en delen. Dezelfde samenvatting
// (buildReport) wordt server-side gebruikt voor de pdf.
// facts + token: nodig om de pdf te laten versturen (alleen bij een verse scan).
// medical: lokale medische check (alleen in het geheugen van deze pagina).
export default function ResultView({ result, facts = null, token = null, saved = false, assessedAt = null, medical = null }) {
  const r = buildReport(result, { assessedAt });
  const v11 = r.modelVersion !== "DQ-72 v1.0";

  return (
    <>
      {/* A. Score */}
      <div className="card meter">
        <p className="meter-sub" style={{ margin: 0 }}>Jouw voorbereidingsscore</p>
        <div className="meter-hours" style={{ margin: "8px 0" }}>
          {r.score}<span style={{ fontSize: "1.5rem", fontWeight: 600 }}> van 100</span>
        </div>
        {r.label && <div className="risk-badge" style={{ background: LABEL_COLOR[r.labelKey] }}>{r.label}</div>}
        {(r.provisional || r.scorePossible > r.score) && (
          <p style={{ marginBottom: 0 }}>
            {r.provisional ? "Voorlopige score: veel antwoorden waren onbekend. " : ""}
            {r.scorePossible > r.score ? <>Kan oplopen tot <strong>{r.scorePossible}</strong> als de onzekere onderdelen in orde blijken.</> : null}
          </p>
        )}
        {medical?.criticalCount > 0 && (
          <p className="result-critical" role="alert" style={{ marginTop: 12 }}>
            <strong>Let op:</strong> er is ook een kritiek medisch aandachtspunt. Zie de medische check hieronder.
          </p>
        )}
        <p className="small">
          {SCORE_NOTE}{v11 ? " Medische omstandigheden zijn niet meegenomen in deze score." : ""} <a href="/methode">Zo berekenen we je score</a>.
          {saved && assessedAt ? ` Beoordeeld op ${formatDate(assessedAt)}.` : ""}
        </p>
        {r.critical.length > 0 && (
          <div className="result-critical">
            <strong>Let op: {r.critical.length === 1 ? "1 kritiek tekort" : `${r.critical.length} kritieke tekorten`}</strong>
            <ul>{r.critical.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        )}
      </div>

      {v11 && <MedicalCheck medical={medical} saved={saved} />}

      {/* B. Categorieën */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Jouw score per onderdeel</h2>
        {r.categories.map((c) => (
          <div key={c.label} className="bar-row">
            <div className="bar-label"><span>{c.label}</span><span>{c.score}</span></div>
            <div className="bar"><div style={{ width: `${c.score}%`, background: barColor(c.score) }} /></div>
          </div>
        ))}
      </div>

      {/* C. Tekorten */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>
          {r.shortages.length > 1 ? `Jouw ${r.shortages.length === 3 ? "drie" : "twee"} belangrijkste niet-medische tekorten` : r.shortages.length === 1 ? "Jouw belangrijkste niet-medische tekort" : "Jouw niet-medische tekorten"}
        </h2>
        {r.shortages.length === 0 && <p>Er zijn geen bevestigde niet-medische tekorten gevonden.</p>}
        <ol className="result-shortages">
          {r.shortages.map((s) => (
            <li key={s.item}>
              <strong>{s.label}</strong>{s.critical && <span className="result-tag">Kritiek</span>}
              <div>{s.text}</div>
              {s.advice && <div className="tip" style={{ marginTop: 8 }}>Wat je kunt doen: {s.advice}</div>}
            </li>
          ))}
        </ol>
      </div>

      {/* D. Landelijke noodinformatie */}
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Landelijke noodinformatie</h2>
        {r.national.map((n) => (
          <p key={n.label} style={{ margin: "6px 0" }}>
            <strong>{n.url ? <a href={n.url} target="_blank" rel="noopener noreferrer">{n.label}</a> : n.label}</strong> – {n.text}
          </p>
        ))}
      </div>

      {facts && token ? <ReportForm facts={facts} token={token} modelVersion={r.modelVersion} /> : !saved && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Ontvang jouw gratis uitslag als PDF</h2>
          <p className="small">Je uitslag kon niet worden opgeslagen, daardoor kunnen we de pdf nu niet versturen. Doe de scan later opnieuw.</p>
        </div>
      )}

      <Share />

      <p className="small">{DISCLAIMER}</p>
    </>
  );
}

// Medische check: wordt uitsluitend in deze browser berekend en getoond.
function MedicalCheck({ medical, saved }) {
  const LEVEL_TEXT = { KRITIEK: "Kritiek", AANDACHTSPUNT: "Aandachtspunt", NIET_VASTGESTELD: "Niet vastgesteld" };
  return (
    <div className={`card medical-check${medical?.criticalCount > 0 ? " medical-critical" : ""}`}>
      <h2 style={{ marginTop: 0 }}>Medische check</h2>
      <p className="small">
        Deze informatie wordt uitsluitend op jouw apparaat verwerkt en niet opgeslagen of per e-mail verstuurd.
        Medische omstandigheden zijn niet meegenomen in de algemene score.
      </p>
      {saved || !medical ? (
        <p>De medische check wordt niet bewaard en is daarom hier niet beschikbaar. Doe de scan opnieuw om hem te zien.</p>
      ) : !medical.applicable ? (
        <p>Je hebt aangegeven dat niemand in je huis afhankelijk is van dagelijkse medicijnen, een medisch hulpmiddel op stroom of bijzondere voeding.</p>
      ) : medical.points.length === 0 ? (
        <p>Op basis van je antwoorden zijn er geen medische aandachtspunten.</p>
      ) : (
        <ul className="medical-points">
          {medical.points.map((p) => (
            <li key={p.message} className={p.level === "KRITIEK" ? "is-critical" : ""}>
              <span className="medical-level">{LEVEL_TEXT[p.level] || p.level}</span> {p.message}
            </li>
          ))}
        </ul>
      )}
      {!saved && medical && (
        <p className="small" style={{ marginBottom: 0 }}>
          Deze check verdwijnt als je de pagina sluit of ververst en kan daarna niet opnieuw worden opgevraagd. Hij staat
          ook niet in de pdf.
        </p>
      )}
    </div>
  );
}

function ReportForm({ facts, token, modelVersion }) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState({ status: "idle", message: "" });
  const busy = useRef(false);

  async function submit(e) {
    e.preventDefault();
    if (busy.current || state.status === "done") return; // geen dubbele verzending
    busy.current = true;
    setState({ status: "sending", message: "" });
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelVersion, email, token, facts, website }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) setState({ status: "done", message: `De pdf is verstuurd naar ${email}. Kijk ook in je map met ongewenste e-mail als je hem niet ziet.` });
      else setState({ status: data.reason === "al_verstuurd" ? "done" : "error", message: data.message || "Het versturen is niet gelukt. Probeer het opnieuw." });
    } catch {
      setState({ status: "error", message: "Geen verbinding. Controleer je internet en probeer het opnieuw." });
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Ontvang jouw gratis uitslag als PDF</h2>
      <p>We sturen je uitslag als overzichtelijke pdf van één A4 naar je e-mail. Zo kun je hem bewaren.</p>
      {state.status === "done" ? (
        <p className="success" role="status">{state.message}</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <label htmlFor="report-email" className="small">E-mailadres</label>
          <input id="report-email" type="email" required autoComplete="email" placeholder="jouw@email.nl" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="hp" aria-hidden="true">
            <label>Laat dit veld leeg <input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
          </div>
          <button className="btn btn-block" disabled={state.status === "sending"}>
            {state.status === "sending" ? "Bezig met versturen..." : "Stuur mij de pdf"}
          </button>
          {state.status === "error" && <p className="result-error" role="alert">{state.message}</p>}
        </form>
      )}
      <p className="small">
        We gebruiken je e-mailadres alleen om deze pdf te versturen. We sturen je geen nieuwsbrieven en slaan je
        adres niet op in onze database. De e-mail wordt verstuurd via de dienst Resend.
      </p>
    </div>
  );
}

function Share() {
  const [copied, setCopied] = useState(false);
  const shareText = "Hoe goed ben jij voorbereid op 72 uur zonder stroom, water of internet? Doe de gratis scan:";
  const shareUrl = "https://budgetnoodpakket.nl/scan";
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  async function nativeShare() {
    if (navigator.share) {
      try { await navigator.share({ text: shareText, url: shareUrl }); } catch {}
    } else {
      try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); setCopied(true); } catch {}
    }
  }
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Hoe goed zijn je familie en vrienden voorbereid?</h2>
      <div className="share-row">
        <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">Deel via WhatsApp</a>
        <button className="btn btn-secondary" onClick={nativeShare}>{copied ? "Link gekopieerd" : "Andere manier delen"}</button>
      </div>
      <p className="small">We delen alleen de link naar de gratis scan, niet jouw uitslag.</p>
    </div>
  );
}
