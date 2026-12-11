// Alle vragen van de 72-uurs scan. Pas hier teksten of punten aan;
// de rest van de site past zich automatisch aan.

export const CATEGORIES = {
  water: { label: "Water en voedsel", weight: 0.25 },
  energie: { label: "Energie, licht en warmte", weight: 0.2 },
  info: { label: "Informatie en communicatie", weight: 0.15 },
  gezondheid: { label: "Gezondheid en hygiëne", weight: 0.15 },
  geld: { label: "Geld en documenten", weight: 0.1 },
  plan: { label: "Plan en netwerk", weight: 0.15 },
};

// Profielvragen: geen score, wel gebruikt voor teksten en het rapport.
export const PROFILE_QUESTIONS = [
  {
    id: "p1",
    type: "household",
    question: "Met hoeveel mensen woon je?",
  },
  {
    id: "p2",
    type: "choice",
    question: "Heb je huisdieren?",
    options: [
      { value: "geen", label: "Geen" },
      { value: "hond", label: "Hond" },
      { value: "kat", label: "Kat" },
      { value: "anders", label: "Ander huisdier" },
    ],
  },
  {
    id: "p3",
    type: "choice",
    question: "Hoe woon je?",
    options: [
      { value: "eengezinswoning", label: "Eengezinswoning" },
      { value: "appartement_lift", label: "Appartement met lift" },
      { value: "appartement_zonder_lift", label: "Appartement zonder lift" },
    ],
  },
  {
    id: "p4",
    type: "choice",
    question: "Waarop kook je?",
    options: [
      { value: "gas", label: "Gas" },
      { value: "inductie", label: "Inductie of elektrisch" },
    ],
  },
];

// Scorevragen. points: 0-3. points: null = "niet van toepassing" (telt niet mee).
// onlyIf: optie alleen tonen als het profiel klopt.
export const QUESTIONS = [
  {
    id: "q1", category: "water",
    question: "Hoeveel liter drinkwater heb je per persoon in huis (flessen of gevulde kannen)?",
    options: [
      { label: "Minder dan 1 liter", points: 0 },
      { label: "1 tot 4 liter", points: 1 },
      { label: "5 tot 8 liter", points: 2 },
      { label: "9 liter of meer", points: 3 },
    ],
  },
  {
    id: "q2", category: "water",
    question: "Voor hoeveel dagen heb je eten dat je zonder koelkast kunt bewaren?",
    options: [
      { label: "Geen", points: 0 },
      { label: "1 dag", points: 1 },
      { label: "2 dagen", points: 2 },
      { label: "3 dagen of meer", points: 3 },
    ],
  },
  {
    id: "q3", category: "water",
    question: "Kun je eten opwarmen als de stroom uitvalt?",
    options: [
      { label: "Nee, of ik weet het niet", points: 0 },
      { label: "Ja, op het gasfornuis (aansteken met een lucifer)", points: 2, onlyIf: { p4: "gas" } },
      { label: "Ja, met een campingbrander of fondueset op brandpasta", points: 3 },
    ],
  },
  {
    id: "q4", category: "water",
    question: "Heb je extra water voor wassen en de wc?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ik weet hoe, maar heb niets klaarstaan", points: 1 },
      { label: "Een paar liter", points: 2 },
      { label: "10 liter of meer", points: 3 },
    ],
  },
  {
    id: "q5", category: "energie",
    question: "Hoe laad je je telefoon op als de stroom 2 dagen uitvalt?",
    options: [
      { label: "Dat kan ik niet", points: 0 },
      { label: "Powerbank, maar ik weet niet of die vol is", points: 1 },
      { label: "Via de auto", points: 2 },
      { label: "Met een volle powerbank", points: 3 },
    ],
  },
  {
    id: "q6", category: "energie",
    question: "Waarmee maak je licht als de stroom uitvalt?",
    options: [
      { label: "Alleen het lampje van mijn telefoon", points: 0 },
      { label: "Kaarsen", points: 1 },
      { label: "Een zaklamp, maar ik weet niet of de batterijen goed zijn", points: 2 },
      { label: "Een zaklamp of hoofdlamp met reservebatterijen", points: 3 },
    ],
  },
  {
    id: "q7", category: "energie",
    question: "Hoe blijf je warm als de verwarming in de winter uitvalt?",
    options: [
      { label: "Weet ik niet", points: 0 },
      { label: "Met extra kleding en dekens", points: 2 },
      { label: "Ook met slaapzakken of warmtedekens", points: 3 },
    ],
  },
  {
    id: "q8", category: "energie",
    question: "Weet je hoe je gas, water en stroom in je meterkast afsluit?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ongeveer", points: 1 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q9", category: "info",
    question: "Heb je een radio die werkt zonder stroom of internet?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Alleen de autoradio", points: 2 },
      { label: "Ja, een batterij- of slingerradio", points: 3 },
    ],
  },
  {
    id: "q10", category: "info",
    question: "Staan belangrijke telefoonnummers op papier?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Een paar", points: 1 },
      { label: "Ja, compleet", points: 3 },
    ],
  },
  {
    id: "q11", category: "info",
    question: "Weet je welke zender in een noodsituatie informatie geeft (de calamiteitenzender)?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ongeveer", points: 1 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q12", category: "gezondheid",
    question: "Heb je de medicijnen die je dagelijks nodig hebt voor minstens 7 dagen in huis?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Deels", points: 1 },
      { label: "Ja", points: 3 },
      { label: "Niet van toepassing", points: null },
    ],
  },
  {
    id: "q13", category: "gezondheid",
    question: "Heb je een complete EHBO-doos?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ja, maar ik weet niet of hij compleet is", points: 1 },
      { label: "Ja, gecontroleerd", points: 3 },
    ],
  },
  {
    id: "q14", category: "gezondheid",
    question: "Heb je hygiënespullen voor als er geen stromend water is (doekjes, handgel, wc-papier, vuilniszakken)?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Deels", points: 2 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q15", category: "geld",
    question: "Hoeveel contant geld heb je in huis?",
    hint: "cash", // toont de persoonlijke richtlijn
    options: [
      { label: "Niets", points: 0 },
      { label: "Minder dan €50", points: 1 },
      { label: "Meer dan €50, maar minder dan de richtlijn", points: 2 },
      { label: "De richtlijn of meer", points: 3 },
    ],
  },
  {
    id: "q16", category: "geld",
    question: "Heb je kopieën van belangrijke documenten (ID, verzekeringen) op één plek?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ik weet waar de originelen liggen", points: 1 },
      { label: "Ja, kopieën bij elkaar", points: 3 },
    ],
  },
  {
    id: "q17", category: "geld",
    question: "Liggen reservesleutels van huis en auto op een vaste plek?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q18", category: "plan",
    question: "Hebben jullie een vaste plek afgesproken als telefoons niet werken?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Besproken, maar niet vastgelegd", points: 1 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q19", category: "plan",
    question: "Liggen je noodspullen op één plek die iedereen in huis kent?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Verspreid door het huis", points: 1 },
      { label: "Ja", points: 3 },
    ],
  },
  {
    id: "q20", category: "plan",
    question: "Heb je afspraken met buren of familie in de buurt om elkaar te helpen?",
    options: [
      { label: "Nee", points: 0 },
      { label: "Ik ken ze, maar we hebben geen afspraken", points: 1 },
      { label: "Ja", points: 3 },
    ],
  },
];

// Eén gratis tip per categorie, getoond voor de zwakste categorie.
export const FREE_TIPS = {
  water: "Vul vanavond lege petflessen met kraanwater en zet ze donker weg. Reken 3 liter per persoon per dag. Dat kost niets en levert direct uren op.",
  energie: "Laad vanavond je powerbank helemaal op en leg hem bij je zaklamp. Zet in je agenda dat je hem elke 3 maanden opnieuw oplaadt.",
  info: "Schrijf de 5 belangrijkste telefoonnummers op een papiertje en leg het bij je noodspullen. Zoek ook op welke regionale omroep in jouw regio de calamiteitenzender is.",
  gezondheid: "Kijk vandaag je EHBO-doos na en vraag bij de apotheek of je een extra voorraad van je dagelijkse medicijnen kunt halen.",
  geld: "Leg elke week een klein bedrag contant opzij in een envelop, tot je de richtlijn hebt bereikt. Je hoeft het niet in één keer te doen.",
  plan: "Spreek vanavond met je huisgenoten één vaste plek af waar jullie elkaar treffen als telefoons niet werken. Dat kost niets en is een van de belangrijkste afspraken.",
};

export const RISK_LEVELS = [
  { min: 80, key: "voorbereid", label: "Voorbereid", color: "#2e7d32",
    text: "Jullie zijn goed voorbereid. Met een paar kleine aanvullingen haal je de volle 72 uur." },
  { min: 60, key: "op_weg", label: "Op weg", color: "#c9a400",
    text: "Een goede basis. Er zijn nog een paar gaten die je met weinig geld kunt dichten." },
  { min: 40, key: "basis", label: "Basis", color: "#e07b00",
    text: "Het begin is er, maar bij een langere storing kom je dingen tekort. Met een paar gerichte aankopen kom je een flink eind." },
  { min: 0, key: "kwetsbaar", label: "Kwetsbaar", color: "#c62828",
    text: "Bij een storing van meer dan een dag wordt het lastig. Goed nieuws: met gratis acties en een klein budget maak je al een groot verschil." },
];
