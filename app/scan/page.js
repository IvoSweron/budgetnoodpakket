"use client";

import { useMemo, useState } from "react";
import {
  CATEGORIES,
  FREE_TIPS,
  PROFILE_QUESTIONS,
  QUESTIONS,
} from "../../lib/questions";
import { calculateResult, cashGuideline } from "../../lib/scoring";

const STEPS = [...PROFILE_QUESTIONS, ...QUESTIONS];

export default function ScanPage() {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({
    household: { adults: 1, kids0_2: 0, kids3_12: 0, kids13: 0 },
  });
  const [answers, setAnswers] = useState({}); // q-id -> punten
  const [chosen, setChosen] = useState({}); // q-id -> index gekozen optie
  const [result, setResult] = useState(null);
  const [scanId, setScanId] = useState(null);

  const current = STEPS[step];
  const progress = Math.round((step / STEPS.length) * 100);

  const visibleOptions = useMemo(() => {
    if (!current?.options) return [];
    return current.options
      .map((o, i) => ({ ...o, index: i }))
      .filter((o) => {
        if (!o.onlyIf) return true;
        return Object.entries(o.onlyIf).every(([k, v]) => profile[k] === v);
      });
  }, [current, profile]);

  async function finish(finalAnswers) {
    const r = calculateResult(finalAnswers);
    setResult(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, answers: finalAnswers, result: r }),
      });
      const data = await res.json();
      if (data.id) setScanId(data.id);
    } catch {
      // Opslaan mislukt: de uitslag werkt gewoon.
    }
  }

  function next() {
    if (step < STEPS.length - 1) setStep(step + 1);
  }

  function chooseProfile(id, value) {
    setProfile({ ...profile, [id]: value });
    setTimeout(next, 150);
  }

  function chooseAnswer(q, option) {
    const newAnswers = { ...answers, [q.id]: option.points };
    setAnswers(newAnswers);
    setChosen({ ...chosen, [q.id]: option.index });
    if (step === STEPS.length - 1) {
      finish(newAnswers);
    } else {
      setTimeout(next, 150);
    }
  }

  function changeCount(key, delta) {
    const h = { ...profile.household };
    const min = key === "adults" ? 1 : 0;
    h[key] = Math.max(min, Math.min(10, h[key] + delta));
    setProfile({ ...profile, household: h });
  }

  if (result) {
    return <Result result={result} scanId={scanId} />;
  }

  const isProfile = current.id.startsWith("p");

  return (
    <div className="card">
      <div className="progress"><div style={{ width: `${progress}%` }} /></div>
      <div className="progress-label">Vraag {step + 1} van {STEPS.length}</div>

      {!isProfile && (
        <div className="category-label">{CATEGORIES[current.category].label}</div>
      )}
      <p className="question">{current.question}</p>

      {current.hint === "cash" && (
        <div className="hint">
          Richtlijn voor jouw huishouden: <strong>€{cashGuideline(profile.household)}</strong>{" "}
          (€70 per volwassene, €30 per kind).
        </div>
      )}

      {current.type === "household" ? (
        <>
          {[
            ["adults", "Volwassenen"],
            ["kids0_2", "Kinderen 0–2 jaar"],
            ["kids3_12", "Kinderen 3–12 jaar"],
            ["kids13", "Kinderen 13+"],
          ].map(([key, label]) => (
            <div className="counter-row" key={key}>
              <span>{label}</span>
              <div className="counter">
                <button type="button" onClick={() => changeCount(key, -1)} aria-label={`Minder ${label}`}>−</button>
                <span>{profile.household[key]}</span>
                <button type="button" onClick={() => changeCount(key, 1)} aria-label={`Meer ${label}`}>+</button>
              </div>
            </div>
          ))}
          <button className="btn btn-block" style={{ marginTop: 16 }} onClick={next}>
            Volgende
          </button>
        </>
      ) : isProfile ? (
        current.options.map((o) => (
          <button
            key={o.value}
            className={`option ${profile[current.id] === o.value ? "selected" : ""}`}
            onClick={() => chooseProfile(current.id, o.value)}
          >
            {o.label}
          </button>
        ))
      ) : (
        visibleOptions.map((o) => (
          <button
            key={o.index}
            className={`option ${chosen[current.id] === o.index ? "selected" : ""}`}
            onClick={() => chooseAnswer(current, o)}
          >
            {o.label}
          </button>
        ))
      )}

      {step > 0 && (
        <div className="nav-row">
          <button className="link-btn" onClick={() => setStep(step - 1)}>← Vorige vraag</button>
        </div>
      )}
    </div>
  );
}

function Result({ result, scanId }) {
  const { hours, total, categoryScores, risk, weakest, caps } = result;
  const missing = 72 - hours;
  const shareText = `Ik haal ${hours} van de 72 uur. Hoe lang houd jij het vol zonder stroom, water of internet? Doe de gratis scan:`;
  const shareUrl = "https://budgetnoodpakket.nl/scan";
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;

  async function nativeShare() {
    if (navigator.share) {
      try { await navigator.share({ text: shareText, url: shareUrl }); } catch {}
    } else {
      try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); alert("Link gekopieerd"); } catch {}
    }
  }

  const ringLength = 2 * Math.PI * 70;
  const filled = (Math.min(hours, 72) / 72) * ringLength;

  return (
    <>
      <div className="card meter">
        <svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label={`${hours} van de 72 uur`}>
          <circle cx="90" cy="90" r="70" fill="none" stroke="#e2ddd3" strokeWidth="16" />
          <circle
            cx="90" cy="90" r="70" fill="none" stroke={risk.color} strokeWidth="16"
            strokeDasharray={`${filled} ${ringLength}`} strokeLinecap="round"
            transform="rotate(-90 90 90)"
          />
          <text x="90" y="92" textAnchor="middle" fontSize="44" fontWeight="800" fill="#1d2a33">{hours}</text>
          <text x="90" y="118" textAnchor="middle" fontSize="14" fill="#5b6b76">van de 72 uur</text>
        </svg>
        <h1 style={{ fontSize: "1.5rem" }}>
          Jullie houden het ongeveer <strong>{hours} uur</strong> vol.
        </h1>
        <div className="risk-badge" style={{ background: risk.color }}>{risk.label}</div>
        <p>{risk.text}</p>
        {missing > 0 && (
          <p className="meter-sub">Het advies van de overheid is 72 uur. Jullie missen er nog {missing}.</p>
        )}
        {caps.includes("water") && (
          <p className="hint">Zonder drinkwater in huis kom je nooit verder dan 24 uur, hoe goed de rest ook is. Begin daarom met water.</p>
        )}
        {caps.includes("medicijnen") && (
          <p className="hint">Je hebt geen voorraad van je dagelijkse medicijnen. Vraag je apotheek of huisarts naar een kleine reservevoorraad.</p>
        )}
        <p className="small">Ter vergelijking: ongeveer 44% van de Nederlanders zegt een noodpakket in huis te hebben.</p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Jouw score per onderdeel</h2>
        {Object.entries(CATEGORIES).map(([key, cat]) => {
          const s = categoryScores[key];
          const color = s >= 80 ? "#2e7d32" : s >= 60 ? "#c9a400" : s >= 40 ? "#e07b00" : "#c62828";
          return (
            <div key={key} className={`bar-row ${key === weakest ? "weakest" : ""}`}>
              <div className="bar-label">
                <span>{cat.label}{key === weakest ? " – hier valt het meeste te winnen" : ""}</span>
                <span>{s}%</span>
              </div>
              <div className="bar"><div style={{ width: `${s}%`, background: color }} /></div>
            </div>
          );
        })}
        <p className="small">Totaalscore: {total} van 100</p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Gratis tip voor vandaag</h2>
        <div className="tip">{FREE_TIPS[weakest]}</div>
      </div>

      <LeadForm scanId={scanId} hours={hours} />

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Hoe lang houden je familie en vrienden het vol?</h2>
        <div className="share-row">
          <a className="btn" href={whatsapp} target="_blank" rel="noopener noreferrer">Deel via WhatsApp</a>
          <button className="btn btn-secondary" onClick={nativeShare}>Andere manier delen</button>
        </div>
      </div>
    </>
  );
}

function LeadForm({ scanId, hours }) {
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
        body: JSON.stringify({ email, consent, scanId, hours }),
      });
      setStatus(res.ok ? "done" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="card">
        <p className="success">Gelukt! Je ontvangt je uitgebreide uitslag en de eerste 3 stappen per e-mail.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Ontvang je uitgebreide uitslag gratis per e-mail</h2>
      <p>Met de eerste 3 stappen om van {hours} naar 72 uur te komen, zonder dure aankopen.</p>
      <form onSubmit={submit}>
        <input
          type="email" required placeholder="jouw@email.nl" value={email}
          onChange={(e) => setEmail(e.target.value)} aria-label="E-mailadres"
        />
        <label className="consent">
          <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Ik wil mijn uitslag en praktische tips van Budget Noodpakket ontvangen. Afmelden kan altijd.</span>
        </label>
        <button className="btn btn-block" disabled={status === "sending"}>
          {status === "sending" ? "Bezig..." : "Stuur mij mijn uitslag"}
        </button>
        {status === "error" && <p className="small">Er ging iets mis. Probeer het nog eens.</p>}
      </form>
    </div>
  );
}
