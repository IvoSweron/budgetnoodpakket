import "./globals.css";

export const metadata = {
  title: "Budget Noodpakket – Hoe goed ben jij voorbereid?",
  description:
    "Doe de gratis zelfredzaamheidsscan en ontdek hoe goed jouw huishouden is voorbereid op stroomuitval, wateruitval of internetstoring. Voorbereid zijn hoeft niet duur te zijn.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="nl">
      <body>
        <header className="site-header">
          <a href="/" className="logo">Budget Noodpakket</a>
          <nav className="site-nav" aria-label="Hoofdmenu">
            <a href="/">Home</a>
            <a href="/scan">Gratis scan</a>
            <a href="/#noodplan">Persoonlijk noodplan</a>
            <a href="/methode">Onze methode</a>
            <a href="/#ontstaan">Over ons</a>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p>
            Gebaseerd op het 72-uursadvies van de Rijksoverheid (Denk vooruit).
            Budget Noodpakket is geen overheidsorganisatie.
          </p>
          <p>
            <a href="/methode">Zo berekenen we je score</a> · <a href="/methode/technisch">Bronnen en methodologie</a> ·{" "}
            <a href="/noodkaart">Printbare noodkaart</a>
          </p>
          <p>© {new Date().getFullYear()} budgetnoodpakket.nl</p>
        </footer>
      </body>
    </html>
  );
}
