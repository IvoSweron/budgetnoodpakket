import "./globals.css";

export const metadata = {
  title: "Budget Noodpakket – Hoeveel uur houd jij het vol?",
  description:
    "Doe de gratis 72-uurs scan en ontdek in 4 minuten hoe goed jouw huishouden voorbereid is op stroomuitval, wateruitval of internetstoring. Voorbereid hoeft niet duur te zijn.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body>
        <header className="site-header">
          <a href="/" className="logo">Budget Noodpakket</a>
          <span className="tagline">Voorbereid hoeft niet duur te zijn.</span>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Gebaseerd op het 72-uursadvies van de Rijksoverheid (Denk vooruit).
            Budget Noodpakket is geen overheidsorganisatie.
          </p>
          <p><a href="/methode">Zo berekenen we je score</a> · <a href="/methode/technisch">Methodologie</a></p>
          <p>© {new Date().getFullYear()} budgetnoodpakket.nl</p>
        </footer>
      </body>
    </html>
  );
}
