"use client";

export default function PrintButton({ label = "Afdrukken of opslaan als PDF" }) {
  return (
    <button className="btn btn-secondary" onClick={() => window.print()}>
      {label}
    </button>
  );
}
