// Adaptieve vragen voor DQ-72 v1.0.
//
// Elke stap heeft:
//   id       – unieke sleutel (antwoorden worden hieronder opgeslagen)
//   when     – (ctx) => true/false: wordt de stap getoond? ctx bevat de feiten tot nu toe
//   title    – tekst of (ctx) => tekst, met berekende richtlijnen
//   type     – 'choice' | 'number' | 'household'
//   options  – bij 'choice': [{ value, label }]
//   apply    – (answer, facts, ctx) => void: zet het antwoord om naar huishoudfeiten
//
// De rekenkern ziet alleen de feiten. Daardoor kan de vragenroute de score
// niet beïnvloeden; zie tests/vragen.test.js.

const WEET_NIET = { value: "weet_niet", label: "Weet ik niet" };

export const waterNeed = (ctx) => ctx.persons * 9;
export const cashNeed = (ctx) => ctx.facts.household.adults * 70 + ctx.children * 30;

const ensure = (facts, key) => (facts[key] = facts[key] || {});

export const STEPS = [
  // --- Profiel ------------------------------------------------------------
  {
    id: "p_huishouden", section: "Jouw huishouden", type: "household",
    title: "Met hoeveel mensen woon je?",
    apply: (a, f) => Object.assign(f.household, a),
  },
  {
    id: "p_huisdieren", section: "Jouw huishouden", type: "choice",
    title: "Heb je huisdieren?",
    options: [{ value: 0, label: "Nee" }, { value: 1, label: "Ja, één" }, { value: 2, label: "Ja, twee" }, { value: 3, label: "Ja, drie of meer" }],
    apply: (a, f) => { f.household.pets = Number(a); },
  },
  {
    id: "p_woning", section: "Jouw huishouden", type: "choice",
    title: "Hoe woon je?",
    options: [{ value: "eengezinswoning", label: "Eengezinswoning" }, { value: "appartement_lift", label: "Appartement met lift" }, { value: "appartement_zonder_lift", label: "Appartement zonder lift" }],
    apply: (a, f) => { f.household.housing = a; },
  },
  {
    id: "p_koken", section: "Jouw huishouden", type: "choice",
    title: "Waarop kook je normaal?",
    options: [{ value: "gas", label: "Gas" }, { value: "inductie", label: "Inductie of elektrisch" }, { value: "anders", label: "Anders" }],
    apply: (a, f) => { f.household.cooking = a; },
  },
  {
    id: "p_auto", section: "Jouw huishouden", type: "choice",
    title: "Heb je een auto?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.household.hasCar = a === true; },
  },
  {
    id: "p_telefoons", section: "Jouw huishouden", type: "choice",
    title: "Hoeveel telefoons moeten bruikbaar blijven als de stroom uitvalt?",
    options: [{ value: 0, label: "Geen" }, { value: 1, label: "1" }, { value: 2, label: "2" }, { value: 3, label: "3" }, { value: 4, label: "4 of meer" }],
    apply: (a, f) => { f.household.phones = Number(a); },
  },
  {
    id: "p_medicijnen", section: "Jouw huishouden", type: "choice",
    title: "Is iemand in je huis afhankelijk van dagelijkse medicijnen?",
    hint: "We vragen niet welke. Dit antwoord gebruiken we alleen voor je uitslag en we slaan het niet op.",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.dependencies.dailyMedication = a === true; },
  },
  {
    id: "p_hulpmiddel", section: "Jouw huishouden", type: "choice",
    title: "Gebruikt iemand een medisch hulpmiddel dat stroom nodig heeft?",
    hint: "Bijvoorbeeld zuurstof, een thuisbeademing of een elektrisch bed. Ook dit slaan we niet op.",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.dependencies.poweredDevice = a === true; },
  },
  {
    id: "p_dieet", section: "Jouw huishouden", type: "choice",
    title: "Heeft iemand bijzondere voeding nodig (dieet of allergie)?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.household.specialDiet = a === true; },
  },

  // --- Water en voedsel ---------------------------------------------------
  {
    id: "w_genoeg", section: "Water en voedsel", type: "choice",
    title: (ctx) => `Voor jullie adviseren we ${waterNeed(ctx)} liter drinkwater voor 3 dagen (3 liter per persoon per dag). Heb je minstens zoveel in huis?`,
    hint: "Flessenwater, of kraanwater dat je volgens het advies van je drinkwaterbedrijf hebt bewaard.",
    options: [{ value: "ja", label: "Ja" }, { value: "nee", label: "Nee" }, WEET_NIET],
    apply: (a, f, ctx) => { ensure(f, "drinkwater"); if (a === "ja") f.drinkwater.liters = waterNeed(ctx); },
  },
  {
    id: "w_liters", section: "Water en voedsel", type: "number", unit: "liter",
    when: (ctx) => ["nee", "weet_niet"].includes(ctx.answers.w_genoeg),
    title: "Hoeveel liter drinkwater heb je wel?",
    apply: (a, f) => { ensure(f, "drinkwater"); f.drinkwater.liters = a; },
  },
  {
    id: "w_andere_dranken", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.drinkwater?.liters == null || ctx.facts.drinkwater.liters < waterNeed(ctx),
    title: "Heb je andere dranken in huis, zoals frisdrank, sap of melk?",
    options: [{ value: 0, label: "Nee" }, { value: 3, label: "Een paar liter" }, { value: 8, label: "5 tot 10 liter" }, { value: 12, label: "Meer dan 10 liter" }],
    apply: (a, f) => { ensure(f, "drinkwater"); f.drinkwater.otherDrinksLiters = Number(a); },
  },
  {
    id: "w_bron", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.drinkwater?.liters == null || ctx.facts.drinkwater.liters < waterNeed(ctx),
    title: "Ben je van plan water uit een regenton, vijver of sloot te gebruiken als je drinkwater opraakt?",
    options: [{ value: "nee", label: "Nee" }, { value: "zuivering", label: "Ja, met zuiveringstabletten of een waterfilter" }, { value: "zonder", label: "Ja, zonder zuivering" }],
    apply: (a, f) => { ensure(f, "drinkwater"); f.drinkwater.purification = a === "zuivering"; f.drinkwater.unsafeSourcePlanned = a === "zonder"; },
  },
  {
    id: "v_genoeg", section: "Water en voedsel", type: "choice",
    title: "Heb je voor 3 dagen eten voor iedereen dat je zonder koelkast én zonder koken kunt eten?",
    hint: "Bijvoorbeeld crackers, noten, pindakaas, groente of vis in blik, gedroogd fruit.",
    options: [{ value: "ja", label: "Ja" }, { value: "nee", label: "Nee" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "voedsel"); if (a === "ja") { f.voedsel.daysCold = 3; f.voedsel.daysCook = 0; } if (a === "weet_niet") f.voedsel.daysCold = null; },
  },
  {
    id: "v_koud_dagen", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.answers.v_genoeg === "nee",
    title: "Voor hoeveel dagen heb je wel eten dat je zonder koken kunt eten?",
    options: [{ value: 0, label: "Geen" }, { value: 1, label: "1 dag" }, { value: 2, label: "2 dagen" }],
    apply: (a, f) => { ensure(f, "voedsel"); f.voedsel.daysCold = Number(a); },
  },
  {
    id: "v_kook_dagen", section: "Water en voedsel", type: "choice",
    when: (ctx) => ["nee", "weet_niet"].includes(ctx.answers.v_genoeg),
    title: "En voor hoeveel dagen heb je daarnaast eten dat gekookt of opgewarmd moet worden?",
    options: [{ value: 0, label: "Geen" }, { value: 1, label: "1 dag" }, { value: 2, label: "2 dagen" }, { value: 3, label: "3 dagen of meer" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "voedsel"); f.voedsel.daysCook = a === "weet_niet" ? null : Number(a); },
  },
  {
    id: "v_kooktoestel", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.voedsel?.daysCook === null || ctx.facts.voedsel?.daysCook > 0,
    title: "Waarmee kun je koken als de stroom uitvalt?",
    options: (ctx) => [
      ...(ctx.facts.household.cooking === "gas" ? [{ value: "gasfornuis", label: "Op het gasfornuis (aansteken met een lucifer)" }] : []),
      { value: "brander", label: "Campingbrander of fondueset, met brandstof" },
      { value: "binnen_bbq", label: "Barbecue of houtskool, binnen" },
      { value: "niets", label: "Daar heb ik niets voor" },
      WEET_NIET,
    ],
    apply: (a, f) => {
      const map = { binnen_bbq: "onveilig", niets: "niet_aanwezig", weet_niet: null };
      f.kookvoorziening = { status: a in map ? map[a] : "niet_gecontroleerd" };
    },
  },
  {
    id: "v_kooktoestel_getest", section: "Water en voedsel", type: "choice",
    when: (ctx) => ["gasfornuis", "brander"].includes(ctx.answers.v_kooktoestel) && (ctx.facts.voedsel?.daysCook === null || ctx.facts.voedsel?.daysCook > 0),
    title: (ctx) => ctx.answers.v_kooktoestel === "gasfornuis" ? "Heb je het gasfornuis weleens met een lucifer aangestoken?" : "Heb je de brander geprobeerd, en is er brandstof voor 3 dagen?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee, nog niet" }],
    apply: (a, f) => { f.kookvoorziening = { status: a === true ? "bevestigd" : "niet_gecontroleerd" }; },
  },
  {
    id: "v_baby", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.household.kids0_2 > 0,
    title: "Heb je voor 3 dagen babyvoeding in huis?",
    options: [{ value: 3, label: "Ja" }, { value: 1, label: "Voor een dag of twee" }, { value: 0, label: "Nee" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "voedsel"); f.voedsel.babyFoodDays = a === "weet_niet" ? null : Number(a); },
  },
  {
    id: "v_huisdier", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.household.pets > 0,
    title: "Voor hoeveel dagen heb je voer én water voor je huisdier(en)?",
    options: [{ value: 0, label: "Minder dan 1 dag" }, { value: 1, label: "1 dag" }, { value: 2, label: "2 dagen" }, { value: 3, label: "3 dagen of meer" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "voedsel"); f.voedsel.petSupplyDays = a === "weet_niet" ? null : Number(a); },
  },
  {
    id: "v_dieet", section: "Water en voedsel", type: "choice",
    when: (ctx) => ctx.facts.household.specialDiet === true,
    title: "Is je voorraad eten geschikt voor iedereen met bijzondere voeding?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "voedsel"); f.voedsel.specialDietCovered = a === "weet_niet" ? null : a; },
  },
  {
    id: "w_sanitair", section: "Water en voedsel", type: "choice",
    title: "Heb je extra water voor de wc en om je te wassen, naast je drinkwater?",
    hint: "Bijvoorbeeld gevulde emmers of jerrycans.",
    options: [{ value: 1, label: "Ja, genoeg voor 3 dagen" }, { value: 0.5, label: "Een beetje" }, { value: 0, label: "Nee" }, WEET_NIET],
    apply: (a, f) => { f.sanitairwater = { level: a === "weet_niet" ? null : Number(a) }; },
  },

  // --- Energie, licht en warmte -------------------------------------------
  {
    id: "e_telefoon", section: "Energie, licht en warmte", type: "choice",
    when: (ctx) => ctx.facts.household.phones > 0,
    title: "Kun je je telefoon(s) opladen als er geen stroom is?",
    options: [{ value: "ja", label: "Ja" }, { value: "nee", label: "Nee" }, WEET_NIET],
    apply: (a, f) => { f.telefoon = a === "nee" ? { charges: 0, charged: true, viaCar: false } : a === "weet_niet" ? { charges: null, viaCar: false } : { charges: 0, charged: true, viaCar: false }; },
  },
  {
    id: "e_telefoon_hoe", section: "Energie, licht en warmte", type: "choice",
    when: (ctx) => ctx.answers.e_telefoon === "ja" && ctx.facts.household.phones > 0,
    title: "Waarmee?",
    options: (ctx) => [
      { value: "powerbank", label: "Powerbank" },
      ...(ctx.facts.household.hasCar ? [{ value: "auto", label: "Via de auto" }, { value: "beide", label: "Powerbank én auto" }] : []),
    ],
    apply: (a, f) => { f.telefoon.viaCar = a === "auto" || a === "beide"; },
  },
  {
    id: "e_powerbank_keer", section: "Energie, licht en warmte", type: "choice",
    when: (ctx) => ["powerbank", "beide"].includes(ctx.answers.e_telefoon_hoe) && ctx.answers.e_telefoon === "ja",
    title: "Hoe vaak kun je met je powerbank(s) samen een telefoon helemaal opladen?",
    hint: "Ongeveer: een powerbank van 10.000 mAh laadt een telefoon zo'n 2 keer op.",
    options: [{ value: 1, label: "1 keer" }, { value: 2, label: "2 keer" }, { value: 3, label: "3 keer" }, { value: 4, label: "4 of 5 keer" }, { value: 6, label: "6 keer of vaker" }, WEET_NIET],
    apply: (a, f) => { f.telefoon.charges = a === "weet_niet" ? null : Number(a); },
  },
  {
    id: "e_powerbank_vol", section: "Energie, licht en warmte", type: "choice",
    when: (ctx) => ["powerbank", "beide"].includes(ctx.answers.e_telefoon_hoe) && ctx.answers.e_telefoon === "ja",
    title: "Is je powerbank nu opgeladen?",
    options: [{ value: true, label: "Ja, gecontroleerd" }, { value: null, label: "Weet ik niet" }],
    apply: (a, f) => { f.telefoon.charged = a === true ? true : null; },
  },
  {
    id: "e_licht", section: "Energie, licht en warmte", type: "choice",
    title: "Waarmee maak je licht als de stroom uitvalt?",
    options: [{ value: 1, label: "Zaklamp of hoofdlamp" }, { value: 0.5, label: "Alleen kaarsen" }, { value: 0, label: "Alleen het lampje van mijn telefoon" }, WEET_NIET],
    apply: (a, f) => { f.verlichting = { level: a === "weet_niet" ? null : Number(a), checked: true }; },
  },
  {
    id: "e_licht_batterijen", section: "Energie, licht en warmte", type: "choice",
    when: (ctx) => ctx.answers.e_licht === 1,
    title: "Werkt de lamp, en heb je reservebatterijen?",
    options: [{ value: true, label: "Ja, gecontroleerd" }, { value: false, label: "Niet gecontroleerd" }],
    apply: (a, f) => { f.verlichting.checked = a === true; },
  },
  {
    id: "e_warmte", section: "Energie, licht en warmte", type: "choice",
    title: "Hoe blijf je warm als de verwarming 3 dagen uitvalt?",
    options: [
      { value: "dekens", label: "Dekens of slaapzakken voor iedereen" },
      { value: "kleding", label: "Extra kleding en een paar dekens" },
      { value: "onveilig", label: "Met een barbecue, terrasverwarmer of kaarsen binnen" },
      { value: "niets", label: "Daar heb ik niets voor" },
      WEET_NIET,
    ],
    apply: (a, f) => {
      const map = { dekens: 1, kleding: 0.5, niets: 0, weet_niet: null, onveilig: 0 };
      f.warmte = { level: map[a], unsafeMethod: a === "onveilig" };
    },
  },
  {
    id: "e_afsluiten", section: "Energie, licht en warmte", type: "choice",
    title: "Weet je hoe je gas, water en stroom in je meterkast afsluit?",
    options: [{ value: "ja", label: "Ja" }, { value: "niet_zeker", label: "Niet zeker" }, { value: "nee", label: "Nee" }],
    apply: (a, f) => { f.afsluiten = { known: a }; },
  },

  // --- Informatie en communicatie -----------------------------------------
  {
    id: "c_radio", section: "Informatie en communicatie", type: "choice",
    title: "Heb je een radio die werkt zonder stroom en internet?",
    options: (ctx) => [
      { value: "batterij", label: "Ja, op batterijen" },
      { value: "slinger", label: "Ja, een slinger- of zonneradio" },
      ...(ctx.facts.household.hasCar ? [{ value: "auto", label: "Alleen de autoradio" }] : []),
      { value: "geen", label: "Nee" },
      WEET_NIET,
    ],
    apply: (a, f) => { f.ontvanger = { type: a === "weet_niet" ? null : a, checked: false }; },
  },
  {
    id: "c_radio_getest", section: "Informatie en communicatie", type: "choice",
    when: (ctx) => ["batterij", "slinger"].includes(ctx.answers.c_radio),
    title: "Werkt de radio (heb je hem onlangs aangezet, en zijn er batterijen)?",
    options: [{ value: true, label: "Ja, gecontroleerd" }, { value: false, label: "Niet gecontroleerd" }],
    apply: (a, f) => { f.ontvanger.checked = a === true; },
  },
  {
    id: "e_auto", section: "Informatie en communicatie", type: "choice",
    when: (ctx) => ctx.facts.household.hasCar && (ctx.facts.telefoon?.viaCar || ctx.answers.c_radio === "auto"),
    title: "Heeft je auto genoeg brandstof en een goede accu om er een paar dagen mee op te laden of radio te luisteren?",
    options: [{ value: "bevestigd", label: "Ja" }, { value: "niet_gecontroleerd", label: "Weet ik niet zeker" }],
    apply: (a, f) => { f.car = { usable: a }; },
  },
  {
    id: "c_contacten", section: "Informatie en communicatie", type: "choice",
    title: "Staan belangrijke telefoonnummers op papier?",
    options: [{ value: 1, label: "Ja, compleet" }, { value: 0.5, label: "Een paar" }, { value: 0, label: "Nee" }],
    apply: (a, f) => { f.contacten = { level: Number(a) }; },
  },
  {
    id: "c_kanalen", section: "Informatie en communicatie", type: "choice",
    title: "Weet je hoe de overheid je informeert bij een ramp (NL-Alert en de regionale omroep als rampenzender)?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.kanalen = { known: a === true }; },
  },

  // --- Gezondheid en hygiëne ----------------------------------------------
  {
    id: "g_medicijnen", section: "Gezondheid en hygiëne", type: "choice",
    when: (ctx) => ctx.facts.dependencies.dailyMedication,
    title: "Voor hoeveel dagen heb je de dagelijkse medicijnen in huis?",
    options: [{ value: 3, label: "3 dagen of meer" }, { value: 1, label: "1 of 2 dagen" }, { value: 0, label: "Minder dan 1 dag" }, WEET_NIET],
    apply: (a, f) => { ensure(f, "medisch"); f.medisch.medicationDays = a === "weet_niet" ? null : Number(a); },
  },
  {
    id: "g_hulpmiddel", section: "Gezondheid en hygiëne", type: "choice",
    when: (ctx) => ctx.facts.dependencies.poweredDevice,
    title: "Werkt het medische hulpmiddel 3 dagen zonder stroom?",
    options: [
      { value: "bevestigd", label: "Ja, dat is gecontroleerd" },
      { value: "niet_gecontroleerd", label: "Er is een accu of back-up, maar niet gecontroleerd" },
      { value: "powerbank", label: "Alleen via onze eigen powerbank" },
      { value: "geen", label: "Nee" },
      WEET_NIET,
    ],
    apply: (a, f) => { ensure(f, "medisch"); f.medisch.deviceBackup = a === "weet_niet" ? null : a; },
  },
  {
    id: "g_ehbo", section: "Gezondheid en hygiëne", type: "choice",
    title: "Heb je een EHBO-doos?",
    options: [{ value: "nagekeken", label: "Ja, het afgelopen half jaar nagekeken" }, { value: "niet_nagekeken", label: "Ja, maar niet nagekeken" }, { value: "nee", label: "Nee" }, WEET_NIET],
    apply: (a, f) => { f.ehbo = a === "weet_niet" ? { present: null } : { present: a !== "nee", checked: a === "nagekeken" }; },
  },
  {
    id: "g_hygiene", section: "Gezondheid en hygiëne", type: "choice",
    title: "Heb je hygiënespullen voor als er geen water uit de kraan komt (vochtige doekjes, handgel, wc-papier, vuilniszakken)?",
    options: [{ value: 1, label: "Ja" }, { value: 0.5, label: "Deels" }, { value: 0, label: "Nee" }, WEET_NIET],
    apply: (a, f) => { f.hygiene = { level: a === "weet_niet" ? null : Number(a) }; },
  },

  // --- Geld en documenten -------------------------------------------------
  {
    id: "m_contant", section: "Geld en documenten", type: "choice",
    title: (ctx) => `Het advies voor jullie is €${cashNeed(ctx)} contant geld (€70 per volwassene, €30 per kind). Heb je dat in huis?`,
    options: [{ value: "ja", label: "Ja" }, { value: "nee", label: "Nee" }, WEET_NIET],
    apply: (a, f, ctx) => { f.contant = { amount: a === "ja" ? cashNeed(ctx) : null }; },
  },
  {
    id: "m_bedrag", section: "Geld en documenten", type: "number", unit: "euro",
    when: (ctx) => ["nee", "weet_niet"].includes(ctx.answers.m_contant),
    title: "Hoeveel contant geld heb je ongeveer?",
    apply: (a, f) => { f.contant = { amount: a }; },
  },
  {
    id: "m_documenten", section: "Geld en documenten", type: "choice",
    title: "Heb je kopieën van belangrijke documenten (ID, verzekeringen) bij elkaar?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }, WEET_NIET],
    apply: (a, f) => { f.documenten = { present: a === "weet_niet" ? null : a }; },
  },
  {
    id: "m_sleutels", section: "Geld en documenten", type: "choice",
    title: "Liggen reservesleutels van je huis (en auto) op een vaste plek?",
    options: [{ value: true, label: "Ja" }, { value: false, label: "Nee" }],
    apply: (a, f) => { f.sleutels = { present: a }; },
  },

  // --- Noodplan en netwerk ------------------------------------------------
  {
    id: "n_afspraken", section: "Noodplan en netwerk", type: "choice",
    title: (ctx) => ctx.persons === 1
      ? "Weet iemand buiten je huis hoe hij je kan bereiken of vinden als telefoons niet werken?"
      : "Hebben jullie een vaste plek afgesproken waar je elkaar treft als telefoons niet werken?",
    options: [{ value: 1, label: "Ja, afgesproken" }, { value: 0.5, label: "Besproken, maar niet vastgelegd" }, { value: 0, label: "Nee" }],
    apply: (a, f) => { f.afspraken = { level: Number(a) }; },
  },
  {
    id: "n_noodspullen", section: "Noodplan en netwerk", type: "choice",
    title: "Liggen je noodspullen op één plek die iedereen in huis kent?",
    options: [{ value: 1, label: "Ja" }, { value: 0.5, label: "Verspreid door het huis" }, { value: 0, label: "Ik heb (nog) geen noodspullen" }],
    apply: (a, f) => { f.noodspullen = { level: Number(a) }; },
  },
  {
    id: "n_netwerk", section: "Noodplan en netwerk", type: "choice",
    title: "Heb je afspraken met buren of familie in de buurt om elkaar te helpen?",
    options: [{ value: 1, label: "Ja" }, { value: 0.5, label: "Ik ken ze, maar we hebben niets afgesproken" }, { value: 0, label: "Nee" }],
    apply: (a, f) => { f.netwerk = { level: Number(a) }; },
  },
];
