// Server-side pdf van de uitslag: altijd precies één A4.
// Gebruikt de samenvatting uit lib/dq72/report.js, net als het scherm.

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatDate, SCORE_NOTE, PDF_MEDICAL_NOTE } from "../dq72/report";
import { DISCLAIMER } from "../dq72/disclaimer";

const A4 = [595.28, 841.89];
const M = 48; // marge
const INK = rgb(0.114, 0.165, 0.2);
const MUTED = rgb(0.357, 0.42, 0.463);
const ACCENT = rgb(0.878, 0.482, 0);
const RED = rgb(0.776, 0.157, 0.157);
const LINE = rgb(0.886, 0.867, 0.827);
const barColor = (s) => (s >= 80 ? rgb(0.18, 0.49, 0.196) : s >= 60 ? rgb(0.788, 0.643, 0) : s >= 40 ? ACCENT : RED);

export class PageOverflowError extends Error {}

export async function renderReportPdf(report) {
  const doc = await PDFDocument.create();
  doc.setTitle("Jouw 72-uurs voorbereidingsscore");
  doc.setAuthor("Budget Noodpakket");
  doc.setCreator("budgetnoodpakket.nl");
  const page = doc.addPage(A4);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const width = A4[0] - 2 * M;
  let y = A4[1] - M;

  // Tekens die Helvetica (WinAnsi) niet kent, vervangen in plaats van crashen.
  const safe = (t, f) => [...String(t ?? "")].map((ch) => { try { f.encodeText(ch); return ch; } catch { return "?"; } }).join("");
  const need = (h) => { if (y - h < M + 22) throw new PageOverflowError("Rapport past niet op één A4"); };
  function lines(text, f, size, maxW) {
    const words = safe(text, f).split(/\s+/).filter(Boolean);
    const out = []; let cur = "";
    for (const w of words) {
      const t = cur ? `${cur} ${w}` : w;
      if (f.widthOfTextAtSize(t, size) <= maxW) cur = t; else { if (cur) out.push(cur); cur = w; }
    }
    if (cur) out.push(cur);
    return out;
  }
  function para(text, { f = font, size = 9.5, color = INK, x = M, maxW = width, gap = 4, lh = 1.35 } = {}) {
    const ls = lines(text, f, size, maxW);
    need(ls.length * size * lh);
    for (const l of ls) { y -= size * lh; page.drawText(l, { x, y: y + size * 0.25, size, font: f, color }); }
    y -= gap;
  }
  function heading(text) { y -= 6; para(text, { f: bold, size: 12, gap: 4 }); }

  // Kop
  page.drawText("Budget Noodpakket", { x: M, y: y - 12, size: 11, font: bold, color: ACCENT });
  const meta = safe(`${formatDate(report.assessedAt)} · Model ${report.modelVersion}`, font);
  page.drawText(meta, { x: A4[0] - M - font.widthOfTextAtSize(meta, 8.5), y: y - 11, size: 8.5, font, color: MUTED });
  y -= 22;
  page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 1, color: LINE });
  y -= 8;

  // A. Score
  para("Jouw 72-uurs voorbereidingsscore", { f: bold, size: 15, gap: 2 });
  need(48);
  const scoreTxt = String(report.score);
  page.drawText(scoreTxt, { x: M, y: y - 40, size: 44, font: bold, color: INK });
  const sx = M + bold.widthOfTextAtSize(scoreTxt, 44) + 6;
  page.drawText("van 100", { x: sx, y: y - 40, size: 13, font, color: MUTED });
  if (report.label) {
    const lx = sx + font.widthOfTextAtSize("van 100", 13) + 14;
    const lw = bold.widthOfTextAtSize(report.label, 10) + 16;
    page.drawRectangle({ x: lx, y: y - 42, width: lw, height: 18, color: barColor(report.score) });
    page.drawText(report.label, { x: lx + 8, y: y - 37, size: 10, font: bold, color: rgb(1, 1, 1) });
  }
  y -= 50;
  const sub = [];
  if (report.provisional) sub.push("Voorlopige score: veel antwoorden waren onbekend.");
  if (report.scorePossible > report.score) sub.push(`Kan oplopen tot ${report.scorePossible} als de onzekere onderdelen in orde blijken.`);
  if (sub.length) para(sub.join(" "), { size: 9 });
  para(SCORE_NOTE, { size: 8.5, color: MUTED });
  if (report.critical.length) {
    para(`Let op: ${report.critical.length === 1 ? "1 kritiek tekort" : `${report.critical.length} kritieke tekorten`}`, { f: bold, size: 10, color: RED, gap: 1 });
    for (const c of report.critical) para(`• ${c}`, { size: 9, x: M + 8, maxW: width - 8, gap: 1 });
    y -= 3;
  }

  // B. Categorieën
  heading("Jouw score per onderdeel");
  const labelW = 180, barW = width - labelW - 34;
  for (const c of report.categories) {
    need(17);
    y -= 15;
    page.drawText(safe(c.label, font), { x: M, y: y + 3, size: 9.5, font, color: INK });
    page.drawRectangle({ x: M + labelW, y: y + 2, width: barW, height: 8, color: LINE });
    page.drawRectangle({ x: M + labelW, y: y + 2, width: Math.max(0, barW * c.score / 100), height: 8, color: barColor(c.score) });
    const t = String(c.score);
    page.drawText(t, { x: A4[0] - M - bold.widthOfTextAtSize(t, 9.5), y: y + 3, size: 9.5, font: bold, color: INK });
  }
  y -= 6;

  // C. Tekorten
  heading("Jouw belangrijkste niet-medische tekorten");
  if (report.shortages.length === 0) para("Er zijn geen bevestigde niet-medische tekorten gevonden.", { size: 9.5 });
  report.shortages.forEach((s, i) => {
    para(`${i + 1}. ${s.label}${s.critical ? " (kritiek)" : ""}`, { f: bold, size: 10, gap: 1 });
    para(s.text, { size: 9.5, x: M + 12, maxW: width - 12, gap: s.advice ? 2 : 5 });
    if (s.advice) para(`Wat je kunt doen: ${s.advice}`, { size: 9.5, x: M + 12, maxW: width - 12, color: rgb(0.18, 0.49, 0.196), gap: 5 });
  });

  para(PDF_MEDICAL_NOTE, { size: 9, color: MUTED, gap: 4 });

  // D. Landelijke noodinformatie
  heading("Landelijke noodinformatie");
  for (const n of report.national) {
    para(`${n.label} – ${n.text}${n.url ? ` (${n.url.replace("https://www.", "")})` : ""}`, { size: 9.5, gap: 1 });
  }

  y -= 4;
  para(DISCLAIMER, { size: 7.5, color: MUTED, gap: 0 });

  // Voettekst (ruimte is gereserveerd in need)
  page.drawLine({ start: { x: M, y: M + 16 }, end: { x: A4[0] - M, y: M + 16 }, thickness: 0.5, color: LINE });
  page.drawText(safe("budgetnoodpakket.nl · Hoe we rekenen: budgetnoodpakket.nl/methode · Budget Noodpakket is geen overheidsorganisatie.", font), { x: M, y: M + 4, size: 7.5, font, color: MUTED });

  return doc.save();
}
