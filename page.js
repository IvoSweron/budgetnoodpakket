export default function Home() {
  return (
    <>
      <h1>Hoeveel uur houdt jouw huishouden het vol zonder stroom, water of internet?</h1>
      <p>
        De overheid adviseert om 72 uur voor jezelf te kunnen zorgen. Met de gratis
        scan weet je in 4 minuten hoeveel van die 72 uur jij nu haalt, en wat de
        goedkoopste manier is om de rest te halen.
      </p>
      <div className="card">
        <ul className="hero-points">
          <li>20 korte vragen, alleen aantikken</li>
          <li>Direct je persoonlijke 72-uurs meter</li>
          <li>Een gratis tip die je vandaag nog kunt doen</li>
          <li>Geen account nodig</li>
        </ul>
        <a href="/scan" className="btn btn-block">Start de gratis 72-uurs scan</a>
      </div>
      <h2>Voorbereid hoeft niet duur te zijn</h2>
      <p>
        Kant-en-klare noodpakketten kosten al snel honderden euro's. Dat is niet
        nodig: veel heb je al in huis. De scan laat zien wat je al hebt en wat je
        echt nog mist.
      </p>
    </>
  );
}
