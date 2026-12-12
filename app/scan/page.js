"use client";

import { useMemo, useState } from "react";
import { nextStep, viewStep, walk, answersToFacts, EMPTY_HOUSEHOLD } from "../../lib/dq72/flow";
import { computeResult } from "../../lib/dq72";
import ResultView from "../../components/ResultView";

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
    setDone({ result: local, id: null, token: null, facts });
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ facts }),
      });
      const data = await res.json();
      setDone({ result: data.result || local, id: data.id || null, token: data.token || null, facts });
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

  if (done) return <ResultView result={done.result} facts={done.facts} token={done.token} />;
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
