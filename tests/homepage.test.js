// Inhoudscontroles voor de homepage (opdracht "Vernieuw de homepage").
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const page = readFileSync(join(root, "app", "page.js"), "utf8");
const layout = readFileSync(join(root, "app", "layout.js"), "utf8");
const flat = (s) => s.replace(/\s+/g, " ");

describe("Homepage", () => {
  it("H01 Belooft geen overlevingstijd meer", () => {
    for (const s of [page, layout]) {
      expect(s).not.toMatch(/uur houd/i);
      expect(s).not.toMatch(/72-uurs meter/i);
    }
  });

  it("H02 56% met bron van de Rijksoverheid (geen CBS)", () => {
    expect(page).toContain("56%");
    expect(page).toContain("rijksoverheid.nl/actueel/nieuws/2026/04/13/steeds-meer-nederlanders-bereiden-zich-voor-op-noodsituatie-door-denk-vooruit");
    expect(page).toContain("Rijksoverheid, Denk vooruit, 13 april 2026");
    expect(page).not.toMatch(/CBS/);
  });

  it("H03 Persoonlijk verhaal staat er letterlijk", () => {
    const f = flat(page);
    for (const zin of [
      "Ik wilde goed voorbereid zijn. Niet omdat ik verwacht dat er iets ernstigs gebeurt, want die kans acht ik klein. Maar mocht het toch gebeuren, dan wil ik niet achteraf denken: had ik maar...",
      "Toen ik ging kijken hoe goed ik voorbereid was, ontdekte ik dat ik sommige zaken al prima geregeld had, maar dat er ook dingen ontbraken.",
      "Zo ontstond Budget Noodpakket: een eenvoudige manier om te ontdekken wat je al hebt, wat je nog mist en hoe je dat betaalbaar kunt aanvullen.",
      "Want je hoeft niet van het ergste uit te gaan om er toch op voorbereid te zijn.",
    ]) expect(f).toContain(zin);
  });

  it("H04 €4,95 staat er, als 'Binnenkort beschikbaar', zonder betaallink", () => {
    expect(page).toContain("€4,95");
    expect(page).toContain("Binnenkort beschikbaar");
    expect(page).toContain("Eenmalige betaling. Geen abonnement.");
    expect(page).not.toMatch(/checkout|stripe|mollie|\/betaal|\/api\//i);
  });

  it("H05 Alle links wijzen naar bestaande pagina's of secties", () => {
    const hrefs = [...(page + layout).matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => h.startsWith("/"));
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) {
      const [path, anchor] = h.split("#");
      const file = path === "/" ? "app/page.js" : `app${path}/page.js`;
      expect(existsSync(join(root, file)), h).toBe(true);
      if (anchor) expect(page, h).toContain(`id="${anchor}"`);
    }
  });

  it("H06 Vier knoppen naar de gratis scan", () => {
    expect((page.match(/href="\/scan"/g) || []).length).toBe(4);
  });

  it("H07 Score-disclaimer en ontwerpkeuzes worden genoemd", () => {
    const f = flat(page);
    expect(f).toContain("geen voorspelling van hoelang je daadwerkelijk kunt overleven");
    expect(f).toContain("nog niet wetenschappelijk gevalideerd");
  });
});
