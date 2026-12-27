// Eine Runde ausgeben: Jeder Tipp auf der Karte legt eins aufs Tablett, gebucht wird erst danach. Namen sind freiwillig.
// Alle Funktionen geben ein neues Tablett zurück.

import { groessenVon, type Gewaehlt } from "./karte";
import type { Buchung, KartenDaten } from "./typen";
import { DIE_RUNDE } from "./zahlen";

export const RUNDE_MAX = 20;
export type Bepreist = Gewaehlt & { preis_cent: number };
export interface Posten { was: Bepreist; anzahl: number; namen: string[] }
/** `ich`: welcher Posten meiner ist, -1: keiner. */
export interface Tablett { posten: Posten[]; ich: number }

export const LEER: Tablett = { posten: [], ich: -1 };
export const tablettAnzahl = (t: Tablett): number => t.posten.reduce((s, p) => s + p.anzahl, 0);
export const tablettSumme = (t: Tablett): number => t.posten.reduce((s, p) => s + p.anzahl * p.was.preis_cent, 0);
export const voll = (t: Tablett): boolean => tablettAnzahl(t) >= RUNDE_MAX;

/** Wie viele von diesem Posten noch niemandem gehören. */
export const ohneNamen = (t: Tablett, i: number): number => t.posten[i].anzahl - t.posten[i].namen.length - (t.ich === i ? 1 : 0);

const dasselbe = (a: Bepreist, b: Bepreist) =>
  a.getraenk_id === b.getraenk_id && a.mischer_id === b.mischer_id && a.groesse === b.groesse && a.preis_cent === b.preis_cent && a.name === b.name;
const mit = (t: Tablett, i: number, p: Partial<Posten>): Tablett => ({ ...t, posten: t.posten.map((x, j) => (j === i ? { ...x, ...p } : x)) });

/** Eins dazulegen. Das erste Getränk ist erst einmal meins. */
export function dazu(t: Tablett, was: Bepreist): Tablett {
  if (voll(t)) return t;
  const i = t.posten.findIndex((p) => dasselbe(p.was, was));
  if (i >= 0) return mit(t, i, { anzahl: t.posten[i].anzahl + 1 });
  return { posten: [...t.posten, { was, anzahl: 1, namen: [] }], ich: !t.posten.length && was.zaehlt ? 0 : t.ich };
}
export const mehr = (t: Tablett, i: number): Tablett => (voll(t) ? t : mit(t, i, { anzahl: t.posten[i].anzahl + 1 }));

/** Eins weniger: zuerst eins ohne Namen, dann das des zuletzt Genannten, zuletzt meins. */
export function weniger(t: Tablett, i: number): Tablett {
  const p = t.posten[i];
  if (p.anzahl <= 1) return { posten: t.posten.filter((_, j) => j !== i), ich: t.ich === i ? -1 : t.ich > i ? t.ich - 1 : t.ich };
  if (ohneNamen(t, i) > 0) return mit(t, i, { anzahl: p.anzahl - 1 });
  return p.namen.length ? mit(t, i, { anzahl: p.anzahl - 1, namen: p.namen.slice(0, -1) }) : { ...mit(t, i, { anzahl: p.anzahl - 1 }), ich: -1 };
}

/** Welches ist meins? Sind alle schon vergeben, kommt eins dazu. */
export function meinsIst(t: Tablett, i: number): Tablett {
  if (i < 0 || t.ich === i) return { ...t, ich: i };
  if (ohneNamen(t, i) > 0) return { ...t, ich: i };
  return voll(t) ? t : { ...mehr(t, i), ich: i };
}

/** Einen Namen dazu oder weg. Jeder bekommt je Runde nur eins. */
export function benennen(t: Tablett, i: number, name: string): Tablett {
  if (t.posten[i].namen.includes(name)) return mit(t, i, { namen: t.posten[i].namen.filter((n) => n !== name) });
  const frei: Tablett = { ...t, posten: t.posten.map((p) => ({ ...p, namen: p.namen.filter((n) => n !== name) })) };
  const platz = ohneNamen(frei, i) > 0 ? frei : mehr(frei, i);
  return ohneNamen(platz, i) > 0 ? mit(platz, i, { namen: [...platz.posten[i].namen, name] }) : t;
}

/** Wer es bekommt, je Getränk: „“ bin ich. Meins kommt zuletzt, dann nimmt „Für …“ und „Zurück“ das Richtige. */
export function verteilen(t: Tablett): { was: Bepreist; fuer: string }[] {
  const l = t.posten.flatMap((p, i) => [...p.namen, ...Array<string>(ohneNamen(t, i)).fill(DIE_RUNDE)].map((fuer) => ({ was: p.was, fuer })));
  return t.ich >= 0 ? [...l, { was: t.posten[t.ich].was, fuer: "" }] : l;
}

/** Eine gebuchte Runde wieder aufs Tablett, mit denselben Leuten. */
export function ausBuchungen(l: Buchung[]): Tablett {
  const t: Tablett = { posten: [], ich: -1 };
  for (const b of l) {
    const { getraenk_id, mischer_id, name, kategorie, groesse, liter, alkohol_g, zaehlt, ex, preis_cent } = b;
    const was = { getraenk_id, mischer_id, name, kategorie, groesse, liter, alkohol_g, zaehlt, ex, preis_cent };
    let i = t.posten.findIndex((p) => dasselbe(p.was, was));
    if (i < 0) i = t.posten.push({ was, anzahl: 0, namen: [] }) - 1;
    t.posten[i].anzahl++;
    if (!b.fuer) t.ich = i; else if (b.fuer !== DIE_RUNDE) t.posten[i].namen.push(b.fuer);
  }
  return t;
}

/** Preise frisch von der Karte; sie können sich inzwischen geändert haben. */
export const auffrischen = (t: Tablett, k: KartenDaten): Tablett => ({ ...t, posten: t.posten.map((p) => {
  const jetzt = groessenVon(k, p.was).find((g) => g.groesse === p.was.groesse)?.preis_cent;
  return jetzt === undefined || jetzt === null || jetzt === p.was.preis_cent ? p : { ...p, was: { ...p.was, preis_cent: jetzt } };
}) });
