import { CATEGORIES, QUESTIONS, RISK_LEVELS } from "./questions";

// answers: { q1: 0..3 | null, ... } (punten per vraag; null = niet van toepassing)
export function calculateResult(answers) {
  const categoryScores = {};

  for (const key of Object.keys(CATEGORIES)) {
    const qs = QUESTIONS.filter((q) => q.category === key);
    let got = 0;
    let max = 0;
    for (const q of qs) {
      const p = answers[q.id];
      if (p === null || p === undefined) continue; // n.v.t. telt niet mee
      got += p;
      max += 3;
    }
    categoryScores[key] = max === 0 ? 100 : Math.round((got / max) * 100);
  }

  let total = 0;
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    total += categoryScores[key] * cat.weight;
  }
  total = Math.round(total * 10) / 10;

  let hours = Math.round(total * 0.72);
  const caps = [];
  if (answers.q1 === 0) {
    hours = Math.min(hours, 24);
    caps.push("water");
  }
  if (answers.q12 === 0) {
    hours = Math.min(hours, 24);
    caps.push("medicijnen");
  }

  const risk = RISK_LEVELS.find((r) => total >= r.min);

  // Zwakste categorie (bij gelijke score: de zwaarst wegende)
  const weakest = Object.keys(CATEGORIES).sort(
    (a, b) =>
      categoryScores[a] - categoryScores[b] ||
      CATEGORIES[b].weight - CATEGORIES[a].weight
  )[0];

  return { total, hours, categoryScores, risk, weakest, caps };
}

export function cashGuideline(household) {
  const adults = household?.adults ?? 1;
  const kids =
    (household?.kids0_2 ?? 0) + (household?.kids3_12 ?? 0) + (household?.kids13 ?? 0);
  return adults * 70 + kids * 30;
}
