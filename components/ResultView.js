"use client";

import { useState } from "react";
import { FREE_TIPS, FLAG_ACTIONS } from "../lib/dq72/config/v1.0/tips";
import { topShortages, explanation, contributionTotal, pct } from "../lib/dq72/present";

const LEVEL_TEXT = { KRITIEK: "Kritiek", AANDACHTSPUNT: "Aandachtspunt", NIET_VASTGESTELD: "Niet vastgesteld" };
const LEVEL_COLOR = { KRITIEK: "#c62828", AANDACHTSPUNT: "#e07b00", NIET_VASTGESTELD: "#5b6b76" };
const LABELS = { voorbereid: "Voorbereid", op_weg: "Op weg", basis: "Basis", kwetsbaar: "Kwetsbaar" };
const LABEL_COLOR = { voorbereid: "#2e7d32", op_weg: "#c9a400", basis: "#e07b00", kwetsbaar: "#c62828" };
const barColor = (s) => (s >= 80 ? "#2e7d32" : s >= 60 ? "#c9a400" : s >= 40 ? "#e07b00" : "#c62828");

// saved = true: uitslag is opgehaald via de privélink (zonder medische gegevens).
export default function ResultView({ result, scanId = null, token = null, saved = false, assessedAt = null }) {
  const { scoreConfirmed, scorePossible, completeness, provisional, categories, flags = [], uncertainties = [] } = result;
  const labelKey = typeof result.label === "string" ? result.label : result.label?.key;
  const critical = flags.filter((f) => f.level === "KRITIEK");
  const others = flags.filter((f) => f.level !== "KRITIEK");
  const cats = Object.entries(categories || {}).filter(([, c]) => c.applicable);
  const weakest = cats.slice().sort((a, b) => a[1].scoreConfirmed - b[1].scoreConfirmed)[0]?.[0];
  const shortages = topShortages(result, 3);

  return (
    <>
      {critical.length > 0 && (
        <div className="card" style={{ borderLeft: "6px solid #c62828" }}>
          <h2 style={{ marginTop: 0 }}>
            {scoreConfirmed >= 60 ? "Je hebt een goede voorbereidingsscore, maar " : ""}
            {scoreConfirmed >= 60 ? "er " : "Er "}
            {critical.length === 1 ? "is 1 belangrijk tekort dat" : `zijn ${critical.length} belangrijke tekorten die`} eerst aandacht {critical.length === 1 ? "verdient" : "verdienen"}.
          </h2>
          {critical.map((f, i) => (
            <div key={i} style={{ marginBottom: 12 }}>
              <p style={{ margin: "0 0 4px" }}><strong>{f.message}</strong></p>
              {FLAG_ACTIONS[f.item] && <p className="tip" style={{ margin: "4px 0" }}>Wat je vandaag kunt doen: {FLAG_ACTIONS[f.item]}</p>}
              <p className="small" style={{ margin: 0 }}>Regel: {f.rule}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card meter">
        <p className="meter-sub" style={{ margin: 0 }}>Jouw 72-uurs voorbereidingsscore</p>
        <div className="meter-hours" style={{ margin: "8px 0" }}>
          {scoreConfirmed}<span style={{ fontSize: "1.5rem", fontWeight: 600 }}> / 100</span>
        </div>
        {labelKey && <div className="risk-badge" style={{ background: LABEL_COLOR[labelKey] }}>{LABELS[labelKey]}</div>}
        {scorePossible > scoreConfirmed && (
          <p>Kan oplopen tot <strong>{scorePossible}</strong> als de onzekere onderdelen in orde blijken.</p>
        )}
        <p className="small">
          Volledigheid van de beoordeling: {Math.round(completeness * 100)}%{provisional ? " · voorlopige score" : ""}.
          Gebaseerd op je eigen antwoorden, niet onafhankelijk gecontroleerd.
          {assessedAt ? ` Beoordeeld op ${new Date(assessedAt).toLocaleDateString("nl-NL")}.` : ""}
        </p>
      </div>

      {shortages.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Je drie belangrijkste tekorten</h2>
          {shortages.map((s) => (
            <p key={s.item} style={{ margin: "8px 0" }}>
              <strong>{s.label}:</strong> {s.text}
            </p>
          ))}
        </div>
      )}

      {uncertainties.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Controleer dit, dan kan je score stijgen</h2>
          {uncertainties.slice(0, 5).map((u) => (
            <p key={u.item} style={{ margin: "6px 0" }}>
              • {u.label} <span className="small">({u.status === "onbekend" ? "onbekend" : "niet gecontroleerd"}, tot {Math.round(u.possibleGainPoints)} punten)</span>
            </p>
          ))}
        </div>
      )}

      {others.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Aandachtspunten</h2>
          {others.map((f, i) => (
            <p key={i} style={{ margin: "6px 0" }}>
              <span style={{ color: LEVEL_COLOR[f.level], fontWeight: 600 }}>{LEVEL_TEXT[f.level]}:</span> {f.message}
            </p>
          ))}
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Jouw score per onderdeel</h2>
        {cats.map(([key, c]) => (
          <div key={key} className={`bar-row ${key === weakest ? "weakest" : ""}`}>
            <div className="bar-label"><span>{c.label}</span><span>{c.scoreConfirmed}</span></div>
            <div className="bar"><div style={{ width: `${c.scoreConfirmed}%`, background: barColor(c.scoreConfirmed) }} /></div>
          </div>
        ))}
      </div>

      {weakest && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Gratis actie voor vandaag</h2>
          <div className="tip">{FREE_TIPS[weakest]}</div>
        </div>
      )}

      <EmergencyBasics />

      <Explanation result={result} saved={saved} />

      {token && <SaveLink token={token} />}

      {!saved && <LeadForm scanId={scanId} score={scoreConfirmed} />}

      <Share score={scoreConfirmed} />

      <p className="small">
        De voorbereidingsscore is gebaseerd op officiële voorbereidingsrichtlijnen en een eigen beoordelingsmodel.
        De gewichten en scoregrenzen zijn ontwerpkeuzes en zijn nog niet wetenschappelijk gevalideerd. De score geeft
        inzicht in de voorbereiding van een huishouden, maar vormt geen garantie voor veiligheid of zelfredzaamheid
        tijdens een daadwerkelijke noodsituatie.
      </p>
    </>
  );
}

function EmergencyBasics() {
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Belangrijke nummers en kanalen</h2>
      <p style={{ margin: "6px 0" }}><strong>112</strong> – bij levensgevaar of als elke seconde telt.</p>
      <p style={{ margin: "6px 0" }}><strong>0900-8844</strong> – politie, als het geen spoed is.</p>
      <p style={{ margin: "6px 0" }}><strong>NL-Alert</strong> – waarschuwing van de overheid op je mobiele telefoon.</p>
      <p style={{ margin: "6px 0" }}><strong>Regionale omroep</strong> – bij een ramp de officiële rampenzender in jouw regio. Schrijf de FM-frequentie op.</p>
      <p className="small">Jouw regionale omroep en veiligheidsregio volgen in een volgende versie, op basis van je postcode.</p>
    </div>
  );
}

function Explanation({ result, saved }) {
  const [open, setOpen] = useState(false);
  const groups = explanation(result);
  const total = contributionTotal(result);
  return (
    <div className="card">
      <button className="btn btn-secondary btn-block" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "Verberg de berekening" : "Bekijk hoe jouw score is berekend"}
      </button>
      {open && (
        <div style={{ marginTop: 16 }}>
          <p>
            Je score is de som van 19 onderdelen in 6 categorieën. Per onderdeel kijken we wat jouw huishouden nodig
            heeft, wat er is en of het bruikbaar is. Alleen wat je als werkend hebt bevestigd telt mee in de score; wat
            onzeker is telt alleen mee in het bereik.
          </p>
          <p className="small">
            Onderdeelscore = dekking (0–100%). Categoriescore = gewogen som van de onderdelen. Totaalscore = gewogen som
            van de categorieën. Onderdelen die niet op jou van toepassing zijn tellen niet mee; hun gewicht gaat naar de
            andere onderdelen in dezelfde categorie.
          </p>
          {groups.map((g) => (
            <div key={g.key} style={{ marginTop: 16 }}>
              <h3 style={{ marginBottom: 4 }}>
                {g.label} – {g.applicable ? `${g.scoreConfirmed} van 100` : "niet van toepassing"}
              </h3>
              <p className="small" style={{ marginTop: 0 }}>
                Gewicht in de totaalscore: {g.effectiveWeight != null ? pct(g.effectiveWeight) : "–"}
              </p>
              {g.rows.map((r) => (
                <div key={r.item} style={{ borderTop: "1px solid var(--line)", padding: "8px 0", fontSize: "0.9rem" }}>
                  <strong>{r.label}</strong>
                  {r.redacted ? (
                    <div className="small">{r.note}</div>
                  ) : (
                    <>
                      {" "}– {r.status}
                      {r.need && <div>Nodig: {r.need} · Aanwezig: {r.available}{r.shortage ? ` · Tekort: ${r.shortage}` : ""}{r.reserve ? ` · Reserve: ${r.reserve}` : ""}</div>}
                      {r.coverage && <div>
                        Dekking: {r.coverage}{r.coveragePossible ? ` (mogelijk ${r.coveragePossible})` : ""}
                        {r.weightInCategory ? ` · Gewicht: ${r.weightInCategory} · Bijdrage: ${r.contribution} punten` : ""}
                      </div>}
                      {r.guideline && (
                        <div className="small">
                          Richtlijn: {r.guideline.origin === "officieel" ? "officieel" : "eigen ontwerpkeuze"}
                          {r.guideline.url ? <> – <a href={r.guideline.url} target="_blank" rel="noopener noreferrer">{r.guideline.source}</a> (geraadpleegd {r.guideline.checked})</> : r.guideline.note ? ` – ${r.guideline.note}` : ""}
                        </div>
                      )}
                      {r.dependencies.map((d, i) => <div key={i} className="small">Afhankelijk: {d}</div>)}
                      {r.notes.map((n, i) => <div key={i} className="small">{n}</div>)}
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
          <p style={{ marginTop: 16 }}>
            <strong>Totaal:</strong> {(Math.round(total * 10) / 10).toLocaleString("nl-NL")} punten, afgerond {result.scoreConfirmed}.
          </p>
          <p className="small">
            Model: {result.modelVersion}. Gewichten en grenzen zijn eigen ontwerpkeuzes; de hoeveelheden water en
            contant geld komen uit de richtlijnen van de Rijksoverheid.
            {saved ? " Medische onderdelen worden niet opgeslagen en ontbreken daarom in deze bewaarde uitslag." : ""}
          </p>
        </div>
      )}
    </div>
  );
}

function SaveLink({ token }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${window.location.origin}/uitslag/${token}` : `/uitslag/${token}`;
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Bewaar je uitslag</h2>
      <p>Met deze persoonlijke link kun je je uitslag later terugzien. Iedereen met de link kan hem openen, dus deel hem alleen met wie je vertrouwt.</p>
      <input type="text" readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Persoonlijke link" />
      <div className="share-row">
        <button className="btn btn-secondary" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch {} }}>
          {copied ? "Gekopieerd" : "Kopieer link"}
        </button>
        <button className="btn btn-secondary" onClick={() => window.print()}>Afdrukken</button>
      </div>
      <p className="small">Medische antwoorden worden niet opgeslagen en staan niet in de bewaarde uitslag.</p>
    </div>
  );
}

function Share({ score }) {
  const shareText = `Mijn 72-uurs voorbereidingsscore is ${score} van 100. Hoe goed ben jij voorbereid op 72 uur zonder stroom, water of internet? Doe de gratis scan:`;
  const shareUrl = "https://budgetnoodpakket.nl/scan";
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  async function nativeShare() {
    if (navigator.share) {
      try { await navigator.share({ text: shareText, url: shareUrl }); } catch {}
    } else {
      try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); alert("Link gekopieerd"); } catch {}
    }
  }
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Hoe goed zijn je familie en vrienden voorbereid?</h2>
      <div className="share-row">
        <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">Deel via WhatsApp</a>
        <button className="btn btn-secondary" onClick={nativeShare}>Andere manier delen</button>
      </div>
      <p className="small">We delen alleen je score, geen persoonlijke gegevens.</p>
    </div>
  );
}

function LeadForm({ scanId, score }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState("idle");

  async function submit(e) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, scanId }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return <div className="card"><p className="success">Gelukt! Je bent ingeschreven voor praktische tips per e-mail.</p></div>;
  }
  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Ontvang tips om je score te verhogen</h2>
      <p>Praktische stappen om je score van {score} te verhogen, zonder dure aankopen.</p>
      <form onSubmit={submit}>
        <input type="email" required placeholder="jouw@email.nl" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mailadres" />
        <label className="consent">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Ik wil mijn uitslag en praktische tips van Budget Noodpakket ontvangen. Afmelden kan altijd.</span>
        </label>
        <button className="btn btn-block" disabled={status === "sending"}>{status === "sending" ? "Bezig..." : "Stuur mij tips"}</button>
        {status === "error" && <p className="small">Er ging iets mis. Probeer het nog eens.</p>}
      </form>
    </div>
  );
}
