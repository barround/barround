// Fremde Eingabe prüfen: gemeinsame Handgriffe für Kartendateien und Sicherungen. Jede Angabe hat eine Grenze, damit eine
// Datei weder den Speicher noch die Anzeige sprengt.

import { istTag } from "./zeit";

export const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;

/** Was mit der Datei nicht stimmt, in einem Satz mit der Stelle. */
export class DateiFehler extends Error {}
export const nein = (text: string): never => { throw new DateiFehler(text); };

export type Roh = Record<string, unknown>;
export const objekt = (x: unknown): x is Roh => typeof x === "object" && x !== null && !Array.isArray(x);
export const kurz = (x: unknown) => String(x ?? "").slice(0, 40);

export function text(x: unknown, wo: string, was: string, hoechstens: number, pflicht = false): string {
  if (x !== undefined && x !== null && typeof x !== "string") nein(`${wo}: ${was} ist kein Text`);
  // Steuerzeichen und Zeichen, die die Schreibrichtung umdrehen, könnten die Anzeige fälschen
  const t = ((x as string) ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, " ").trim();
  if (pflicht && !t) nein(`${wo}: ${was} fehlt`);
  if (t.length > hoechstens) nein(`${wo}: ${was} ist zu lang (höchstens ${hoechstens} Zeichen)`);
  return t;
}
export function zahl(x: unknown, wo: string, was: string, oben: number): number | undefined {
  if (x === undefined || x === null || x === "") return undefined;
  if (typeof x !== "number" || !Number.isFinite(x)) return nein(`${wo}: ${was} ist keine Zahl`);
  if (x < 0 || x > oben) nein(`${wo}: ${was} ${x} liegt nicht zwischen 0 und ${oben}`);
  return x;
}
export function kennung(x: unknown, wo: string): string {
  return typeof x === "string" && ID.test(x) ? x : nein(`${wo}: Die Kennung „${kurz(x)}“ ist ungültig`);
}
export function liste(x: unknown, wo: string, was: string, hoechstens: number): unknown[] {
  if (x === undefined || x === null) return [];
  if (!Array.isArray(x)) return nein(`${wo}: ${was} fehlen`);
  if (x.length > hoechstens) nein(`${wo}: ${x.length} ${was} sind zu viele (höchstens ${hoechstens})`);
  return x;
}
export function wahl<T extends string>(x: unknown, erlaubt: readonly T[], sonst: T): T {
  return erlaubt.includes(x as T) ? (x as T) : sonst;
}
/** Ein Zeitpunkt in der Schreibweise der App. Ausgedachte Tage wie der 31. Februar fallen auf. */
export function zeitpunkt(x: unknown, wo: string, was: string): string {
  if (typeof x === "string" && /^2\d{3}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/.test(x)) {
    const d = new Date(x);
    if (!Number.isNaN(d.getTime()) && d.toISOString().slice(0, 19) === x.slice(0, 19)) return d.toISOString();
  }
  return nein(`${wo}: ${was} ist kein Zeitpunkt`);
}
export const tag = (x: unknown, wo: string, was: string): string => (typeof x === "string" && istTag(x) ? x : nein(`${wo}: ${was} ist kein Datum`));
