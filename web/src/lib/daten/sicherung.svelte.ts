// Die Sicherung auf diesem Gerät: wann zuletzt, was seitdem fehlt, das gemerkte Passwort und was man gelöscht hat.
// Die Datei selbst baut und prüft kern/sicherung.ts.

import { abgleichen, sicherungSchreiben, type Abgleich, type Inhalt } from "../kern/sicherung";
import type { Abend, Ort } from "../kern/typen";
import { datumText, jetztIso, ms, tageZwischen } from "../kern/zeit";
import { KENNUNG, NAME } from "../name";
import { textdatei } from "../ui/ablegen";
import { app, buchungenVon, daten, ganzOderGarNicht, lokal, lokalSetzen, losGehts } from "./app.svelte";
import { aussehen, aussehenSpeichern, budget, budgetSpeichern, FARBEN, promille, promilleSpeichern } from "./geraet.svelte";
import { nackt } from "./speicher";

interface Stand {
  zeit: string;                                // von wann die letzte Sicherung ist; "": noch keine
  weg: "" | "weitergegeben" | "abgelegt" | "eingelesen";
  schutz: "" | "pw" | "ohne";                  // "": noch nicht entschieden
  pw: string;
  kennt: string;                               // was bis dahin da war, kann in einer Datei stehen
  dazu: string[];                              // eingelesene Abende, die in keiner eigenen Sicherung stehen
}
const LEER: Stand = { zeit: "", weg: "", schutz: "", pw: "", kennt: "", dazu: [] };
function lesen(): Stand {
  try { return { ...LEER, ...JSON.parse(lokal("sicherung") ?? "{}") }; } catch { return { ...LEER }; }
}
export const sicherung = $state<Stand>(lesen());
function merken(neu: Partial<Stand>): void {
  Object.assign(sicherung, neu);
  lokalSetzen("sicherung", JSON.stringify(sicherung));
}
// Hat ein zweites Fenster gesichert, soll dieses den Stand nicht mit seinem alten überschreiben
window.addEventListener("storage", (e) => { if (e.key === KENNUNG + ".sicherung") Object.assign(sicherung, lesen()); });

// ------------------------------------------------------------------ Was fehlt

const fehlend = (): number => {
  const dazu = new Set(sicherung.dazu), seit = ms(sicherung.zeit);
  return daten.vergangene.filter((a) => dazu.has(a.id) || ms(a.geaendert) > seit).length;
};
/** Der Kalendertag eines Zeitpunkts und wie viele Tage er her ist. */
const kalender = (t: number): string => { const d = new Date(t); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
const tageHer = (iso: string): number => tageZwischen(kalender(ms(iso)), kalender(app.jetzt));

export const FAELLIG_NACH = 30;
/** Der rote Punkt: Die letzte Sicherung ist über 30 Tage alt, und seitdem hat sich etwas geändert. Ohne Sicherung zählt, wann
 * die älteste Buchung eingetragen wurde. */
export function sicherungFaellig(): boolean {
  if (!sicherung.zeit) return daten.buchungen.some((b) => tageHer(b.angelegt) > FAELLIG_NACH);
  const seit = ms(sicherung.zeit);
  return tageHer(sicherung.zeit) > FAELLIG_NACH
    && (fehlend() > 0 || daten.orte.some((o) => ms(o.geaendert) > seit) || daten.karten.some((k) => ms(k.gespeichert) > seit));
}

/** „vor 12 Tagen · 2 Abende fehlen“. Nur eine Auskunft, keine Mahnung. */
export function sicherungText(): string {
  if (!sicherung.zeit) return "Noch keine";
  const tag = kalender(ms(sicherung.zeit)), tage = tageHer(sicherung.zeit), n = fehlend();
  const wann = tage <= 0 ? "heute" : tage === 1 ? "gestern" : tage < 60 ? `vor ${tage} Tagen` : `am ${datumText(tag)}`;
  return wann + (sicherung.weg === "abgelegt" ? ", nur auf diesem Handy" : "") + (n ? ` · ${n} ${n === 1 ? "Abend fehlt" : "Abende fehlen"}` : "");
}

export const passwortMerken = (pw: string): void => merken({ schutz: pw ? "pw" : "ohne", pw });

// ------------------------------------------------------------------ Gelöschtes

// Nur Kennung und Zeitpunkt, und nur, wenn es in einer Sicherungsdatei stehen kann. Ohne das käme ein gelöschter Abend beim
// Einlesen einer älteren Datei heimlich zurück.
function geloeschtLesen(): Record<string, string> {
  try { const x = JSON.parse(lokal("geloescht") ?? "{}"); return x && typeof x === "object" ? x : {}; } catch { return {}; }
}
function geloeschtMerken(id: string): void { lokalSetzen("geloescht", JSON.stringify({ ...geloeschtLesen(), [id]: jetztIso() })); }

/** Vor dem Löschen aufrufen: Danach sind die Buchungen nicht mehr da. */
export function abendVergessen(a: Abend): void {
  if (sicherung.kennt && buchungenVon(a.id).some((b) => ms(b.angelegt) <= ms(sicherung.kennt))) geloeschtMerken(a.id);
}
/** Wann ein Ort angelegt wurde, steht nirgends; im Zweifel wird er gemerkt. */
export function ortVergessen(o: Ort): void { if (sicherung.kennt) geloeschtMerken(o.id); }

// ------------------------------------------------------------------ Speichern

function sternbilder(): string[] {
  try { const l = JSON.parse(lokal("sternbilder") ?? "[]"); return Array.isArray(l) ? l : []; } catch { return []; }
}
/** Alles, was die App weiß, auch was gerade nicht in den vollen Speicher passt. Nicht dabei: ein angefangenes Tablett, das
 * gemerkte Passwort, Gelöschtes. */
const inhalt = (): Inhalt => nackt({ orte: daten.orte, karten: daten.karten, abende: daten.abende, buchungen: daten.buchungen,
  einstellungen: { budget, promille, aussehen, sternbilder: sternbilder() } });

export interface Sicherungsdatei { datei: File; zeit: string }
/** Die Datei muss fertig sein, bevor man „Weitergeben“ tippt; sonst verweigert der Browser das Teilen-Menü. */
export async function dateiBauen(): Promise<Sicherungsdatei> {
  const zeit = jetztIso(), text = await sicherungSchreiben(inhalt(), zeit, sicherung.schutz === "pw" ? sicherung.pw : "");
  const d = new Date(zeit), zwei = (n: number) => String(n).padStart(2, "0");
  return { zeit, datei: textdatei(text, `${NAME.toLowerCase()}-sicherung-${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`) };
}
export const gesichert = (s: Sicherungsdatei, weg: "weitergegeben" | "abgelegt"): void => merken({ zeit: s.zeit, weg, kennt: s.zeit, dazu: [] });

// ------------------------------------------------------------------ Einlesen

export const vorschau = (datei: Inhalt, zurueck: boolean): Abgleich => abgleichen(daten, datei, new Set(Object.keys(geloeschtLesen())), zurueck, jetztIso());

const ohneBudget = (): boolean => !budget.tag && !budget.woche && !budget.monat;
/** Budget und Gewicht kommen nur mit, wenn es hier noch keinen Abend und keine eigene Angabe gibt. */
export const nimmtBudget = (d: Inhalt): boolean => !daten.abende.length && ohneBudget() && Object.values(d.einstellungen.budget).some((n) => n > 0);
export const nimmtGewicht = (d: Inhalt): boolean => !daten.abende.length && !promille.gewicht && d.einstellungen.promille.gewicht > 0;

/** Übernehmen, ganz oder gar nicht. Gibt false zurück, wenn das Gerät nichts annimmt; dann ist alles wie vorher. */
export async function einlesen(datei: Inhalt, zeit: string, passwort: string, zurueck: boolean): Promise<boolean> {
  const neuesHandy = app.status === "neu", leer = !daten.abende.length, mitBudget = nimmtBudget(datei), mitGewicht = nimmtGewicht(datei);
  const a = vorschau(datei, zurueck);
  if (!(await ganzOderGarNicht(a.aenderungen))) return false;
  const e = datei.einstellungen;
  if (mitBudget) { Object.assign(budget, e.budget); budgetSpeichern(); }
  if (mitGewicht) { Object.assign(promille, e.promille); promilleSpeichern(); }
  if (neuesHandy) {
    Object.assign(aussehen, e.aussehen, FARBEN.some((f) => f.id === e.aussehen.farbe) ? {} : { farbe: "bernstein" });
    aussehenSpeichern();
  }
  const sterne = new Set([...sternbilder(), ...e.sternbilder]);
  if (sterne.size) lokalSetzen("sternbilder", JSON.stringify([...sterne]));
  const da = new Set(daten.abende.map((x) => x.id)), orte = new Set(daten.orte.map((o) => o.id)), weg = geloeschtLesen();
  if (Object.keys(weg).length) lokalSetzen("geloescht", JSON.stringify(Object.fromEntries(Object.entries(weg).filter(([id]) => !da.has(id) && !orte.has(id)))));
  // Auf einem leeren Handy ist die Datei selbst die letzte Sicherung, und ihr Passwort bleibt gemerkt
  if (leer) merken({ zeit, weg: "eingelesen", kennt: jetztIso(), dazu: [], schutz: passwort ? "pw" : "ohne", pw: passwort });
  else merken({ kennt: jetztIso(), dazu: [...new Set([...sicherung.dazu, ...a.uebernommen])] });
  return neuesHandy ? losGehts() : true;
}
