// Vragenroute: welke stap komt hierna, en welke feiten volgen uit de antwoorden.
// Alles is een pure functie van de antwoorden, zodat terugbladeren en
// wijzigen altijd een kloppende set feiten oplevert: antwoorden op stappen
// die niet (meer) zichtbaar zijn, tellen niet mee.

import { STEPS } from "./config/v1.0/questions";

export const EMPTY_HOUSEHOLD = { adults: 1, kids0_2: 0, kids3_12: 0, kids13: 0 };

function makeContext(answers, facts) {
  const h = facts.household;
  const children = (h.kids0_2 || 0) + (h.kids3_12 || 0) + (h.kids13 || 0);
  return { answers, facts, children, persons: (h.adults || 1) + children };
}

function newFacts() {
  return { household: { ...EMPTY_HOUSEHOLD, pets: 0, phones: 1, hasCar: false, cooking: "anders" }, dependencies: { dailyMedication: false, poweredDevice: false } };
}

const resolve = (v, ctx) => (typeof v === "function" ? v(ctx) : v);

// Loopt alle stappen door. Geeft de feiten en de lijst zichtbare stappen terug.
export function walk(answers, steps = STEPS) {
  const facts = newFacts();
  const visible = [];
  for (const step of steps) {
    const ctx = makeContext(answers, facts);
    if (step.when && !step.when(ctx)) continue;
    visible.push(step.id);
    if (step.id in answers) {
      const opts = resolve(step.options, ctx);
      const a = answers[step.id];
      // Een antwoord dat niet (meer) bij de getoonde keuzes hoort, telt niet.
      if (step.type === "choice" && opts && !opts.some((o) => o.value === a)) continue;
      step.apply(a, facts, ctx);
    }
  }
  return { facts, visible };
}

export function answersToFacts(answers) {
  return walk(answers).facts;
}

// De eerste zichtbare stap die nog geen (geldig) antwoord heeft.
export function nextStep(answers, steps = STEPS) {
  const facts = newFacts();
  for (const step of steps) {
    const ctx = makeContext(answers, facts);
    if (step.when && !step.when(ctx)) continue;
    const opts = resolve(step.options, ctx);
    const answered = step.id in answers && !(step.type === "choice" && opts && !opts.some((o) => o.value === answers[step.id]));
    if (!answered) return { step, ctx, title: resolve(step.title, ctx), options: opts };
    step.apply(answers[step.id], facts, ctx);
  }
  return null;
}

// Context en teksten voor een specifieke stap (om terug te bladeren).
export function viewStep(answers, stepId, steps = STEPS) {
  const facts = newFacts();
  for (const step of steps) {
    const ctx = makeContext(answers, facts);
    if (step.when && !step.when(ctx)) continue;
    if (step.id === stepId) return { step, ctx, title: resolve(step.title, ctx), options: resolve(step.options, ctx) };
    const opts = resolve(step.options, ctx);
    if (step.id in answers && !(step.type === "choice" && opts && !opts.some((o) => o.value === answers[step.id]))) {
      step.apply(answers[step.id], facts, ctx);
    }
  }
  return null;
}

export function progress(answers) {
  const { visible } = walk(answers);
  const done = visible.filter((id) => id in answers).length;
  return { done, total: visible.length };
}
