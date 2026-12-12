// Zet de JSON-uitvoer van Vitest om in een leesbaar testrapport (TESTRAPPORT.md).
// Gebruik: npm run test:rapport
import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync("tests/resultaat.json", "utf8"));
const rows = [];
for (const file of data.testResults) {
  for (const t of file.assertionResults) {
    const [scenario, expected] = t.title.split(" → ");
    const ok = t.status === "passed";
    const actual = ok ? "Zoals verwacht" : (t.failureMessages[0] || "").split("\n")[0].replace(/\|/g, "/");
    rows.push(`| ${scenario.trim()} | ${(expected || "Regel geldt voor alle 2.000 testhuishoudens").trim()} | ${actual} | ${ok ? "Geslaagd" : "**Mislukt**"} |`);
  }
}
const passed = data.numPassedTests;
const total = data.numTotalTests;
const date = new Date().toISOString().slice(0, 10);
const md = `# Testrapport DQ-72 v1.0

Datum: ${date} · Resultaat: **${passed} van ${total} tests geslaagd**

| Testscenario | Verwachte uitkomst | Werkelijke uitkomst | Status |
| --- | --- | --- | --- |
${rows.join("\n")}
`;
writeFileSync("TESTRAPPORT.md", md);
console.log(`Testrapport geschreven: ${passed}/${total} geslaagd`);
