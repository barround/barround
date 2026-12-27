// Rückblick: Zahlen zu einem Monat („2026-12“) oder Jahr („2026“), gerechnet aus den vergangenen Abenden. Zur Menge nur die
// Anzahl: keine Liter, kein Promille, kein Rekord nach Menge, keine Namen anderer.

import type { Abend, Buchung } from "./typen";
import { abendSumme, istGetraenk, kosten, orteDesAbends, trinkgeldSumme } from "./zahlen";
import { monatText, ms, tagVon } from "./zeit";

export interface Rueck { abend: Abend; buchungen: Buchung[]; tag: string; summe: number }
export const rueck = (abend: Abend, buchungen: Buchung[]): Rueck => ({ abend, buchungen, tag: tagVon(abend.beginn), summe: abendSumme(abend, buchungen) });
export const summeVon = (l: Rueck[]): number => l.reduce((s, x) => s + x.summe, 0);

// ------------------------------------------------------------------ Zeitraum

export const istJahr = (z: string): boolean => z.length === 4;

/** Der Zeitraum `n` weiter: Monate bei einem Monat, Jahre bei einem Jahr. */
export function weiter(z: string, n: number): string {
  if (istJahr(z)) return String(Number(z) + n);
  const m = Number(z.slice(0, 4)) * 12 + Number(z.slice(5)) - 1 + n;
  return `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
}

export const imZeitraum = (l: Rueck[], z: string): Rueck[] => l.filter((x) => x.tag.startsWith(z));

/** Die Monate für die Balken: das ganze Jahr, sonst bis zu sechs, nie vor dem ersten Abend. */
export function balkenMonate(z: string, erster: string, heute: string): string[] {
  if (istJahr(z)) return Array.from({ length: 12 }, (_, i) => `${z}-${String(i + 1).padStart(2, "0")}`);
  const jetzt = heute.slice(0, 7), ende = z > weiter(jetzt, -6) ? jetzt : z;
  return Array.from({ length: 6 }, (_, i) => weiter(ende, i - 5)).filter((m) => m >= erster || m === z);
}

/** „43 € mehr als bis 26. November“. Läuft der Zeitraum noch, wird nur bis zum selben Tag verglichen; sonst sähe jeder
 * Monatsanfang sparsam aus. Leer, wenn es davor noch keinen Abend gab. */
export function vergleich(alle: Rueck[], z: string, heute: string): string {
  const davor = weiter(z, -1), erster = alle.reduce((a, x) => (x.tag < a ? x.tag : a), heute);
  if (erster.slice(0, z.length) > davor) return "";
  const laeuft = heute.startsWith(z), ab = z.length + 1;
  const damals = imZeitraum(alle, davor).filter((x) => !laeuft || x.tag.slice(ab) <= heute.slice(ab));
  const d = Math.round((summeVon(imZeitraum(alle, z)) - summeVon(damals)) / 100);
  let name: string;
  if (istJahr(z)) name = laeuft ? `bis ${tagLang(`${davor}-${heute.slice(5)}`)} ${davor}` : davor;
  else name = laeuft ? `bis ${Math.min(Number(heute.slice(8)), letzterTag(davor))}. ${monatText(davor)}` : `im ${monatText(davor)}`;
  return d ? `${Math.abs(d)} € ${d > 0 ? "mehr" : "weniger"} als ${name}` : `so viel wie ${name}`;
}
const letzterTag = (monat: string) => new Date(Number(monat.slice(0, 4)), Number(monat.slice(5)), 0).getDate();
const tagLang = (tag: string) => `${Number(tag.slice(8))}. ${new Date(2000, Number(tag.slice(5, 7)) - 1, 1).toLocaleDateString("de-DE", { month: "long" })}`;

// ------------------------------------------------------------------ Orte, Wofür, Lieblingsgetränke, Rekorde

export interface OrtZeile { ort: string; abende: Rueck[]; summe: number }
const summeAmOrt = (x: Rueck, ort: string) => kosten(x.buchungen.filter((b) => b.ort_id === ort)) + (x.abend.trinkgeld[ort] ?? 0);

export function nachOrten(l: Rueck[]): OrtZeile[] {
  const m = new Map<string, Rueck[]>();
  for (const x of l) for (const o of orteDesAbends(x.abend, x.buchungen)) m.set(o, [...(m.get(o) ?? []), x]);
  return [...m].map(([ort, abende]) => ({ ort, abende, summe: abende.reduce((s, x) => s + summeAmOrt(x, ort), 0) })).sort((a, b) => b.summe - a.summe);
}

/** Wofür das Geld weg ist: die fünf größten Arten, der Rest zusammen. Die Zeilen ergeben genau die Summe. */
export function wofuer(l: Rueck[]): { name: string; summe: number }[] {
  const m = new Map<string, number>();
  let andere = 0, trinkgeld = 0;
  for (const x of l) {
    trinkgeld += trinkgeldSumme(x.abend);
    for (const b of x.buchungen) if (b.fuer) andere += b.preis_cent; else m.set(b.kategorie, (m.get(b.kategorie) ?? 0) + b.preis_cent);
  }
  const arten = [...m].map(([name, summe]) => ({ name, summe })).sort((a, b) => b.summe - a.summe);
  const rest = arten.slice(5).reduce((s, a) => s + a.summe, 0);
  return [...arten.slice(0, 5), { name: "Übriges", summe: rest }, { name: "Für andere", summe: andere }, { name: "Trinkgeld", summe: trinkgeld }].filter((a) => a.summe);
}

export interface Liebling { schluessel: string; name: string; anzahl: number; summe: number; abende: { rueck: Rueck; anzahl: number }[] }
const wasGenau = (b: Buchung) => (b.getraenk_id ? `${b.getraenk_id}|${b.mischer_id ?? "-"}|${b.name}` : b.name);

export function lieblinge(l: Rueck[]): Liebling[] {
  const m = new Map<string, Liebling>();
  for (const x of l) for (const b of x.buchungen) {
    if (!istGetraenk(b)) continue;
    const k = wasGenau(b), g = m.get(k) ?? { schluessel: k, name: b.name, anzahl: 0, summe: 0, abende: [] };
    g.anzahl++;
    g.summe += b.preis_cent;
    if (g.abende.at(-1)?.rueck === x) g.abende.at(-1)!.anzahl++; else g.abende.push({ rueck: x, anzahl: 1 });
    m.set(k, g);
  }
  return [...m.values()].sort((a, b) => b.anzahl - a.anzahl || b.summe - a.summe).slice(0, 5);
}

/** Von der ersten bis zur letzten Buchung, in Minuten. */
export function dauer(x: Rueck): number {
  const t = x.buchungen.map((b) => ms(b.zeit));
  return t.length ? Math.round((Math.max(...t) - Math.min(...t)) / 60_000) : 0;
}
export const dauerText = (min: number): string => [Math.floor(min / 60) ? `${Math.floor(min / 60)} h` : "", min % 60 ? `${min % 60} min` : ""].filter(Boolean).join(" ");

/** Der teuerste und der längste Abend, ab zwei Abenden. */
export function rekorde(l: Rueck[]): { teuerster: Rueck; laengster: Rueck | null } | null {
  if (l.length < 2) return null;
  const laengster = l.reduce((a, b) => (dauer(b) > dauer(a) ? b : a));
  return { teuerster: l.reduce((a, b) => (b.summe > a.summe ? b : a)), laengster: dauer(laengster) ? laengster : null };
}
