"use client";

import { useEffect, useState } from "react";
import { NATIONAL } from "../../lib/local-info/data";
import { useLocalInfo, PostcodeForm } from "../../components/LocalInfo";

// Printbare noodkaart. Alles wat je invult blijft in je browser: er wordt
// niets verstuurd of opgeslagen. Bewaar de kaart door hem af te drukken of
// als PDF op te slaan.

const FIELDS = [
  ["huisarts", "Huisarts"],
  ["apotheek", "Apotheek"],
  ["huisartsenpost", "Huisartsenpost"],
  ["contact1", "Noodcontact 1 (naam + nummer)"],
  ["contact2", "Noodcontact 2 (naam + nummer)"],
  ["contact3", "Noodcontact 3 (naam + nummer)"],
  ["ontmoetingsplek", "Onze ontmoetingsplek als telefoons niet werken"],
  ["ontmoetingsplek2", "Tweede plek, buiten de wijk"],
];

export default function NoodkaartPage() {
  const li = useLocalInfo();
  const [values, setValues] = useState({});

  useEffect(() => {
    const pc = new URLSearchParams(window.location.search).get("pc");
    if (pc && /^[1-9][0-9]{3}$/.test(pc)) li.setPc(pc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (li.pc.length === 4 && li.status === "idle") li.lookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [li.pc]);

  const info = li.info;

  return (
    <article>
      <style>{`
        @media print {
          .site-header, .site-footer, .no-print { display: none !important; }
          body { background: #fff; }
          .card { box-shadow: none; border: 1px solid #999; }
          input { border: none !important; border-bottom: 1px solid #999 !important; border-radius: 0 !important; }
        }
      `}</style>
      <h1 style={{ fontSize: "1.6rem" }}>Mijn noodkaart</h1>
      <p className="no-print">
        Vul je postcode en je eigen gegevens in en druk de kaart af. Hang hem op de koelkast of leg hem bij je
        noodspullen. Je gegevens blijven op je eigen apparaat: we versturen en bewaren niets.
      </p>

      <div className="no-print"><PostcodeForm {...li} /></div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Noodnummers en kanalen</h2>
        {NATIONAL.map((n) => (
          <p key={n.label} style={{ margin: "4px 0" }}><strong>{n.label}</strong> – {n.text}</p>
        ))}
        {info?.rampenzender ? (
          <p style={{ margin: "4px 0" }}>
            <strong>Rampenzender:</strong> {info.rampenzender.name} – FM {info.rampenzender.fm.map(([p, m]) => `${m} (${p})`).join(", ")}
          </p>
        ) : (
          <p style={{ margin: "4px 0" }}><strong>Rampenzender:</strong> regionale omroep, FM ______</p>
        )}
        {info?.veiligheidsregio && <p style={{ margin: "4px 0" }}><strong>Veiligheidsregio:</strong> {info.veiligheidsregio}</p>}
        {info?.gemeente && <p style={{ margin: "4px 0" }}><strong>Gemeente:</strong> {info.gemeente}</p>}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Mijn gegevens</h2>
        {FIELDS.map(([key, label]) => (
          <div key={key} style={{ marginBottom: 8 }}>
            <label htmlFor={key} className="small">{label}</label>
            <input id={key} type="text" value={values[key] || ""} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
          </div>
        ))}
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Bij een noodsituatie</h2>
        <ol style={{ margin: 0, paddingLeft: "1.2em" }}>
          <li>Bij levensgevaar: bel 112.</li>
          <li>Zet de rampenzender aan en volg de instructies van de overheid.</li>
          <li>Ga naar de ontmoetingsplek als je elkaar niet kunt bereiken.</li>
          <li>Opvanglocaties en actuele instructies hoor je via NL-Alert, de rampenzender en de website van je veiligheidsregio.</li>
        </ol>
      </div>

      <p className="no-print"><button className="btn btn-block" onClick={() => window.print()}>Afdrukken of opslaan als PDF</button></p>
      <p className="small">
        Bronnen: Denk vooruit (rampenzenders en frequenties), CBS via PDOK (veiligheidsregio&apos;s), PDOK Locatieserver
        (postcode). Gecontroleerd op 12 december 2026.
      </p>
    </article>
  );
}
