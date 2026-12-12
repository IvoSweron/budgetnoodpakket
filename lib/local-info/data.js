// Statische lokale noodinformatie. Elke regel heeft een bron en een
// controledatum. Jaarlijks controleren (zie README).

export const CHECKED = "2026-12-12";

export const SOURCES = {
  frequenties: {
    title: "Denk vooruit – Zo krijg je een waarschuwing: radio",
    url: "https://www.denkvooruit.nl/bereid-je-voor/zo-krijg-je-een-waarschuwing/radio",
    checked: CHECKED,
  },
  regio: {
    title: "CBS Gebiedsindelingen via PDOK (veiligheidsregio's)",
    url: "https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1",
    checked: CHECKED,
  },
  postcode: {
    title: "PDOK Locatieserver (Kadaster)",
    url: "https://github.com/PDOK/locatieserver/wiki/API-Locatieserver",
    checked: CHECKED,
  },
};

// FM-frequenties (MHz) per regionale omroep, volgens Denk vooruit.
export const OMROEPEN = {
  omrop_fryslan: { name: "Omrop Fryslân", fm: [["Jirnsum", "92.2"], ["Smilde", "92.5"]] },
  radio_noord: { name: "Radio Noord", fm: [["Groningen", "97.5"]] },
  radio_drenthe: { name: "Radio Drenthe", fm: [["Smilde", "90.8"], ["Emmen", "99.3"]] },
  radio_oost: { name: "Radio Oost", fm: [["Hengelo", "89.4"], ["Markelo", "95.6"], ["Deventer", "97.9"], ["Zwollekerspel", "99.4"]] },
  radio_gelderland: { name: "Radio Gelderland", fm: [["Arnhem", "88.9"], ["Ugchelen", "103.5"], ["Ruurlo", "90.4"], ["Megen", "89.1"], ["Zaltbommel", "99.6"]] },
  radio_m_utrecht: { name: "Radio M Utrecht", fm: [["Lopik", "93.1"], ["Rhenen", "97.9"]] },
  omroep_flevoland: { name: "Omroep Flevoland", fm: [["Lelystad", "89.8"]] },
  nh_radio: { name: "NH Radio", fm: [["Amsterdam", "88.9"], ["Alkmaar", "88.7"], ["Hilversum", "88.7"], ["Wieringermeer", "93.9"]] },
  radio_west: { name: "Radio West", fm: [["Den Haag", "89.3"], ["Leiden", "88.0"]] },
  radio_rijnmond: { name: "Radio Rijnmond", fm: [["Rotterdam", "93.4"]] },
  omroep_zeeland: { name: "Omroep Zeeland", fm: [["Goes", "87.9"], ["Vlissingen", "98.4"]] },
  omroep_brabant: { name: "Omroep Brabant", fm: [["West-Brabant", "91.0"], ["Midden-Brabant", "91.9"], ["Noordoost-Brabant", "95.8"], ["Zuidoost-Brabant", "87.6"]] },
  l1: { name: "L1 Radio (Limburg)", fm: [["Roermond", "100.3"], ["Emmaberg", "95.3"]] },
};

// De 25 veiligheidsregio's (codes en namen zoals CBS ze gebruikt, gecontroleerd
// op 12 december 2026 via PDOK, indeling 2025) en hun regionale omroep.
// De koppeling is afgeleid van het verzorgingsgebied van de omroepen
// (provincie; Zuid-Holland verdeeld over Radio West en Radio Rijnmond).
export const REGIONS = [
  { code: "VR01", name: "Groningen", omroep: "radio_noord" },
  { code: "VR02", name: "Fryslân", omroep: "omrop_fryslan" },
  { code: "VR03", name: "Drenthe", omroep: "radio_drenthe" },
  { code: "VR04", name: "IJsselland", omroep: "radio_oost" },
  { code: "VR05", name: "Twente", omroep: "radio_oost" },
  { code: "VR06", name: "Noord- en Oost-Gelderland", omroep: "radio_gelderland" },
  { code: "VR07", name: "Gelderland-Midden", omroep: "radio_gelderland" },
  { code: "VR08", name: "Gelderland-Zuid", omroep: "radio_gelderland" },
  { code: "VR09", name: "Utrecht", omroep: "radio_m_utrecht" },
  { code: "VR10", name: "Noord-Holland-Noord", omroep: "nh_radio" },
  { code: "VR11", name: "Zaanstreek-Waterland", omroep: "nh_radio" },
  { code: "VR12", name: "Kennemerland", omroep: "nh_radio" },
  { code: "VR13", name: "Amsterdam-Amstelland", omroep: "nh_radio" },
  { code: "VR14", name: "Gooi en Vechtstreek", omroep: "nh_radio" },
  { code: "VR15", name: "Haaglanden", omroep: "radio_west" },
  { code: "VR16", name: "Hollands-Midden", omroep: "radio_west" },
  { code: "VR17", name: "Rotterdam-Rijnmond", omroep: "radio_rijnmond" },
  { code: "VR18", name: "Zuid-Holland-Zuid", omroep: "radio_rijnmond" },
  { code: "VR19", name: "Zeeland", omroep: "omroep_zeeland" },
  { code: "VR20", name: "Midden- en West-Brabant", omroep: "omroep_brabant" },
  { code: "VR21", name: "Brabant-Noord", omroep: "omroep_brabant" },
  { code: "VR22", name: "Brabant-Zuidoost", omroep: "omroep_brabant" },
  { code: "VR23", name: "Limburg-Noord", omroep: "l1" },
  { code: "VR24", name: "Limburg-Zuid", omroep: "l1" },
  { code: "VR25", name: "Flevoland", omroep: "omroep_flevoland" },
];

const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

export function findRegion(statnaam, statcode) {
  const n = norm(statnaam);
  return REGIONS.find((r) => r.code === statcode) || REGIONS.find((r) => norm(r.name) === n) || null;
}

// Altijd geldige, landelijke informatie. Gratis voor iedereen.
export const NATIONAL = [
  { label: "112", text: "Bij levensgevaar of als elke seconde telt." },
  { label: "0900-8844", text: "Politie, als het geen spoed is." },
  { label: "NL-Alert", text: "Waarschuwing van de overheid op je mobiele telefoon." },
];
