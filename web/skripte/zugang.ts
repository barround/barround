// Stellt vor die gebaute App (web/dist) die Abfrage nach einem Satz. Läuft nur beim Veröffentlichen, nach allen Tests:
//   SATZ="…" node skripte/zugang.ts
// Der Satz selbst steht danach nirgends, nur seine Prüfsumme. Suchmaschinen werden gebeten, die Seite nicht aufzunehmen.
import { readFileSync, writeFileSync } from "node:fs";
import { pruefsumme, satzOrdnen } from "../src/lib/kern/zugang.ts";

const satz = process.env.SATZ ?? "", runden = 300_000;
if (satzOrdnen(satz).length < 12) {
  console.error("Der Satz fehlt oder ist zu kurz: Es braucht mindestens 12 Buchstaben oder Ziffern. Nichts geändert.");
  process.exit(1);
}
const salz = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
const z = { salz, runden, summe: await pruefsumme(satz, salz, runden) };
writeFileSync("dist/zugang.js", `window.zugang = ${JSON.stringify(z)};\n`);
const seite = readFileSync("dist/index.html", "utf8");
writeFileSync("dist/index.html", seite.replace("<title>", '<meta name="robots" content="noindex">\n  <title>'));
console.log("Die Abfrage steht vor der App.");
