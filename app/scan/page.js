"use client";

import { useMemo, useState } from "react";
import { nextStep, viewStep, walk, answersToFacts, EMPTY_HOUSEHOLD } from "../../lib/dq72/flow";
import { computeResult } from "../../lib/dq72";
import { FREE_TIPS } from "../../lib/dq72/config/v1.0/tips";

export default function ScanPage() {
  const [answers, setAnswers] = useState({});
  const [cursor, setCursor] = useState(null); // stap die opnieuw wordt bekeken, of null = volgende open stap
  const [done, setDone] = useState(null); // { result, id }

  const current = useMemo(
    () => (cursor ? viewStep(answers, cursor) : nextStep(answers)),
    [answers, cursor]
  );
  const { visible } = useMemo(() => walk(answers), [answers]);

  async function finish(finalAnswers) {
    const facts = answersToFacts(finalAnswers);
    const local = computeResult(facts);
    setDone({ result: local, id: null });
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facts }),
      });
      const data = await res.json();
      setDone({ result: data.result || local, id: data.id || null });
    } catch {
      // Opslaan mislukt: de uitslag werkt gewoon.
    }
  }

  function answer(value) {
    const next = { ...answers, [current.step.id]: value };
    setAnswers(next);
    setCursor(null);
    if (!nextStep(next)) finish(next);
  }

  function back() {
    const id = current?.step.id;
    const idx = id ? visible.indexOf(id) : visible.length;
    const prev = visible.slice(0, idx).reverse().find((x) => x in answers);
    if (prev) setCursor(prev);
  }

  if (done) return <Result result={done.result} scanId={done.id} />;
  if (!current) return null;

  const position = visible.indexOf(current.step.id) + 1;
  const pct = Math.round(((position - 1) / Math.max(visible.length, 1)) * 100);
  const { step, title, options } = current;

  return (
    <div className="card">
      <div className="progress"><div style={{ width: `${pct}%` }} /></div>
      <div className="progress-label">Vraag {position} van ongeveer {visible.length}</div>
      <div className="category-label">{step.section}</div>
      <p className="question">{title}</p>
      {step.hint && <div className="hint">{step.hint}</div>}

      {step.type === "household" && (
        <HouseholdInput initial={answers[step.id] || EMPTY_HOUSEHOLD} onDone={answer} />
      )}
      {step.type === "number" && (
        <NumberInput key={step.id} unit={step.unit} initial={answers[step.id]} onDone={answer} />
      )}
      {step.type === "choice" &&
        options.map((o) => (
          <button
            key={String(o.value)}
            className={`option ${answers[step.id] === o.value ? "selected" : ""}`}
            onClick={() => answer(o.value)}
          >
            {o.label}
          </button>
        ))}

      {position > 1 && (
        <div className="nav-row">
          <button className="link-btn" onClick={back}>← Vorige vraag</button>
        </div>
      )}
    </div>
  );
}

function HouseholdInput({ initial, onDone }) {
  const [h, setH] = useState({ ...EMPTY_HOUSEHOLD, ...initial });
  const change = (key, delta) => {
    const min = key === "adults" ? 1 : 0;
    setH({ ...h, [key]: Math.max(min, Math.min(10, h[key] + delta)) });
  };
  return (
    <>
      {[
        ["adults", "Volwassenen"],
        ["kids0_2", "Kinderen 0–2 jaar"],
        ["kids3_12", "Kinderen 3–12 jaar"],
        ["kids13", "Kinderen 13 jaar en ouder"],
      ].map(([key, label]) => (
        <div className="counter-row" key={key}>
          <span>{label}</span>
          <div className="counter">
            <button type="button" onClick={() => change(key, -1)} aria-label={`Minder ${label}`}>−</button>
            <span>{h[key]}</span>
            <button type="button" onClick={() => change(key, 1)} aria-label={`Meer ${label}`}>+</button>
          </div>
        </div>
      ))}
      <button className="btn btn-block" style={{ marginTop: 16 }} onClick={() => onDone(h)}>Volgende</button>
    </>
  );
}

function NumberInput({ unit, initial, onDone }) {
  const [v, setV] = useState(initial ?? "");
  const valid = v !== "" && Number(v) >= 0;
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="number" inputMode="decimal" min="0" value={v}
          onChange={(e) => setV(e.target.value)} aria-label={unit}
          style={{ width: "100%", padding: 12, fontSize: "1rem", border: "2px solid var(--line)", borderRadius: 10 }}
        />
        <span>{unit}</span>
      </div>
      <button className="btn btn-block" style={{ marginTop: 12 }} disabled={!valid} onClick={() => onDone(Number(v))}>Volgende</button>
      <button className="option" style={{ marginTop: 10 }} onClick={() => onDone(null)}>Weet ik niet</button>
    </>
  );
}

const LEVEL_TEXT = { KRITIEK: "Kritiek", AANDACHTSPUNT: "Aandachtspunt", NIET_VASTGESTELD: "Niet vastgesteld" };
const LEVEL_COLOR = { KRITIEK: "#c62828", AANDACHTSPUNT: "#e07b00", NIET_VASTGESTELD: "#5b6b76" };
const LABEL_COLOR = { voorbereid: "#2e7d32", op_weg: "#c9a400", basis: "#e07b00", kwetsbaar: "#c62828" };

function Result({ result, scanId }) {
  const { scoreConfirmed, scorePossible, completeness, provisional, label, categories, flags, uncertainties } = result;
  const critical = flags.filter((f) => f.level === "KRITIEK");
  const others = flags.filter((f) => f.level !== "KRITIEK");
  const cats = Object.entries(categories).filter(([, c]) => c.applicable);
  const weakest = cats.slice().sort((a, b) => a[1].scoreConfirmed - b[1].scoreConfirmed)[0]?.[0];

  const shareText = `Mijn 72-uurs voorbereidingsscore is ${scoreConfirmed} van 100. Hoe goed ben jij voorbereid op 72 uur zonder stroom, water of internet? Doe de gratis scan:`;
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
    <>
      {critical.length > 0 && (
        <div className="card" style={{ borderLeft: "6px solid #c62828" }}>
          <h2 style={{ marginTop: 0 }}>
            {scoreConfirmed >= 60
              ? `Je hebt een goede voorbereidingsscore, maar er ${critical.length === 1 ? "is 1 belangrijk tekort" : `zijn ${critical.length} belangrijke tekorten`} die eerst aandacht verdienen.`
              : `Er ${critical.length === 1 ? "is 1 belangrijk tekort" : `zijn ${critical.length} belangrijke tekorten`} die eerst aandacht verdienen.`}
          </h2>
          {critical.map((f, i) => (
            <p key={i}><strong>{f.message}</strong><br /><span className="small">Regel: {f.rule}</span></p>
          ))}
        </div>
      )}

      <div className="card meter">
        <p className="meter-sub" style={{ margin: 0 }}>Jouw 72-uurs voorbereidingsscore</p>
        <div className="meter-hours" style={{ margin: "8px 0" }}>{scoreConfirmed}<span style={{ fontSize: "1.5rem", fontWeight: 600 }}> / 100</span></div>
        <div className="risk-badge" style={{ background: LABEL_COLOR[label.key] }}>{label.label}</div>
        {scorePossible > scoreConfirmed && (
          <p>Kan oplopen tot <strong>{scorePossible}</strong> als de onzekere onderdelen in orde blijken.</p>
        )}
        <p className="small">
          Volledigheid van de beoordeling: {Math.round(completeness * 100)}%{provisional ? " · voorlopige score" : ""}.
          Gebaseerd op je eigen antwoorden, niet onafhankelijk gecontroleerd.
        </p>
      </div>

      {uncertainties.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Controleer dit, dan kan je score stijgen</h2>
          {uncertainties.slice(0, 3).map((u) => (
            <p key={u.item} style={{ margin: "6px 0" }}>• {u.label} <span className="small">({u.status === "onbekend" ? "onbekend" : "niet gecontroleerd"})</span></p>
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
        {cats.map(([key, c]) => {
          const s = c.scoreConfirmed;
          const color = s >= 80 ? "#2e7d32" : s >= 60 ? "#c9a400" : s >= 40 ? "#e07b00" : "#c62828";
          return (
            <div key={key} className={`bar-row ${key === weakest ? "weakest" : ""}`}>
              <div className="bar-label"><span>{c.label}</span><span>{s}</span></div>
              <div className="bar"><div style={{ width: `${s}%`, background: color }} /></div>
            </div>
          );
        })}
      </div>

      {weakest && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Gratis actie voor vandaag</h2>
          <div className="tip">{FREE_TIPS[weakest]}</div>
        </div>
      )}

      <LeadForm scanId={scanId} score={scoreConfirmed} />

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Hoe goed zijn je familie en vrienden voorbereid?</h2>
        <div className="share-row">
          <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">Deel via WhatsApp</a>
          <button className="btn btn-secondary" onClick={nativeShare}>Andere manier delen</button>
        </div>
      </div>

      <p className="small">
        De voorbereidingsscore is gebaseerd op officiële voorbereidingsrichtlijnen en een eigen beoordelingsmodel.
        De gewichten en scoregrenzen zijn ontwerpkeuzes en zijn nog niet wetenschappelijk gevalideerd. De score geeft
        inzicht in de voorbereiding van een huishouden, maar vormt geen garantie voor veiligheid of zelfredzaamheid
        tijdens een daadwerkelijke noodsituatie.
      </p>
    </>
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
    return (
      <div className="card">
        <p className="success">Gelukt! Je ontvangt je uitslag en praktische tips per e-mail.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Ontvang je uitslag en tips gratis per e-mail</h2>
      <p>Met praktische stappen om je score van {score} te verhogen, zonder dure aankopen.</p>
      <form onSubmit={submit}>
        <input type="email" required placeholder="jouw@email.nl" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mailadres" />
        <label className="consent">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Ik wil mijn uitslag en praktische tips van Budget Noodpakket ontvangen. Afmelden kan altijd.</span>
        </label>
        <button className="btn btn-block" disabled={status === "sending"}>{status === "sending" ? "Bezig..." : "Stuur mij mijn uitslag"}</button>
        {status === "error" && <p className="small">Er ging iets mis. Probeer het nog eens.</p>}
      </form>
    </div>
  );
}
