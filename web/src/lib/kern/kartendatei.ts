// Karten aus Dateien. Eine Datei ist fremde Eingabe: Geprüft wird jedes Feld, mit Grenzen für Längen, Zahlen und Mengen,
// damit sie weder den Speicher noch die Anzeige sprengt. Unbekannte Felder fallen weg.
//
// Gelesen werden drei Formen: der Preisverlauf (`roundbook-preisverlauf`, alle Fassungen), eine Karte im Umschlag
// (`roundbook-karte`) und die blanke Karte im Format 2. Die beiden Kennungen gehören zum Dateiformat und bleiben, auch wenn
// die App anders heißt; sonst ließen sich vorhandene Dateien nicht mehr einlesen.

import { kennung, kurz, liste, nein, objekt, text, zahl, type Roh } from "./pruefen";
import type { Getraenk, Groesse, KartenDaten, Kartenfassung, Kategorie, Mischung } from "./typen";
import { istTag } from "./zeit";

export const DATEI_MAX = 5_000_000;

function groessen(x: unknown, wo: string, mitSchnaps = false): Groesse[] {
  const da = new Set<string>();
  return liste(x, wo, "Größen", 12).map((s, i) => {
    const swo = `${wo}, Größe ${i + 1}`;
    if (!objekt(s)) return nein(`${swo}: ist unvollständig`);
    const preis = zahl(s.price, swo, "Preis", 999_999.99), l = zahl(s.l, swo, "Menge", 50), cl = mitSchnaps ? zahl(s.spirit_cl, swo, "Schnaps (cl)", 500) : undefined;
    const label = text(s.label, swo, "Bezeichnung", 24);
    if (da.has(label)) nein(`${swo}: „${label}“ steht doppelt da`);
    da.add(label);
    return { label, ...(l ? { l } : {}), price: preis === undefined ? null : Math.round(preis * 100) / 100, ...(cl === undefined ? {} : { spirit_cl: cl }) };
  });
}

const angaben = (x: unknown, wo: string, was: string): string[] | undefined =>
  x === undefined || x === null ? undefined : [...new Set(liste(x, wo, was, 30).map((y) => text(y, wo, was, 40, true)))];

/** Eine Karte prüfen und nur mit bekannten Feldern zurückgeben. */
export function kartePruefen(roh: unknown): KartenDaten {
  if (!objekt(roh) || !Array.isArray(roh.drinks) || !Array.isArray(roh.categories)) return nein("Das ist keine Kartendatei.");
  const kIds = new Set<string>(), gIds = new Set<string>();
  const categories = liste(roh.categories, "Karte", "Kategorien", 60).map((c): Kategorie => {
    if (!objekt(c)) return nein("Karte: Eine Kategorie ist unvollständig");
    const wo = `Kategorie ${kurz(c.name || c.id)}`, id = kennung(c.id, wo), icon = text(c.icon, wo, "Symbol", 16);
    if (kIds.has(id)) nein(`${wo}: steht doppelt da`);
    kIds.add(id);
    return { id, name: text(c.name, wo, "Name", 80, true), ...(icon ? { icon } : {}), ...(c.mixer ? { mixer: true } : {}),
      ...(c.counts_as_drink === false ? { counts_as_drink: false } : {}) };
  });
  const stufenRoh = roh.mix_tiers ?? {};
  if (!objekt(stufenRoh) || Object.keys(stufenRoh).length > 20) return nein("Karte: Die Preisstufen sind ungültig");
  const mix_tiers: KartenDaten["mix_tiers"] = {};
  for (const [id, t] of Object.entries(stufenRoh)) {
    const wo = `Preisstufe ${kurz(id)}`;
    kennung(id, wo);
    if (!objekt(t)) return nein(`${wo}: ist unvollständig`);
    mix_tiers[id] = { name: text(t.name, wo, "Name", 80) || id, mixes: liste(t.mixes, wo, "Mischungen", 20).map((m): Mischung => {
      if (!objekt(m)) return nein(`${wo}: Eine Mischung ist unvollständig`);
      const mwo = `${wo}, Mischung ${kurz(m.name || m.id)}`, match = text(m.match, mwo, "Suchwort", 80);
      return { id: kennung(m.id, mwo), name: text(m.name, mwo, "Name", 80, true), ...(match ? { match } : {}), sizes: groessen(m.sizes, mwo, true) };
    }) };
  }
  const drinks = liste(roh.drinks, "Karte", "Getränke", 1000).map((d): Getraenk => {
    if (!objekt(d)) return nein("Karte: Ein Getränk ist unvollständig");
    const wo = `Getränk ${kurz(d.name || d.id)}`, id = kennung(d.id, wo), category = text(d.category, wo, "Kategorie", 64, true);
    if (gIds.has(id)) nein(`${wo}: steht doppelt da`);
    if (!kIds.has(category)) nein(`${wo}: Die Kategorie ${category} gibt es nicht`);
    if (d.tier && !Object.hasOwn(mix_tiers, String(d.tier))) nein(`${wo}: Die Preisstufe ${kurz(d.tier)} gibt es nicht`);
    gIds.add(id);
    const abv = zahl(d.abv, wo, "Vol.-%", 100), beschreibung = text(d.beschreibung, wo, "Beschreibung", 400), note = text(d.note, wo, "Notiz", 400);
    const allergene = angaben(d.allergene, wo, "Allergene"), zusatzstoffe = angaben(d.zusatzstoffe, wo, "Zusatzstoffe");
    return { id, name: text(d.name, wo, "Name", 80, true), category, ...(abv === undefined ? {} : { abv }), sizes: groessen(d.sizes, wo),
      ...(d.tier ? { tier: String(d.tier) } : {}), ...(d.hidden ? { hidden: true } : {}), ...(d.ex ? { ex: true } : {}), ...(note ? { note } : {}),
      ...(beschreibung ? { beschreibung } : {}), ...(allergene ? { allergene } : {}), ...(zusatzstoffe ? { zusatzstoffe } : {}) };
  });
  if (!drinks.length) nein("Auf dieser Karte steht kein Getränk.");
  // Die App rechnet nur in Euro; eine andere Währung sähe sonst aus wie Euro
  const waehrung = text(roh.currency, "Karte", "Währung", 8) || "EUR";
  if (waehrung !== "EUR") nein(`Die Karte ist in ${waehrung}, die App rechnet nur in Euro.`);
  return { version: 2, currency: "EUR", categories, drinks, mix_tiers };
}

export interface GeleseneFassung { stand: string; bezeichnung: string; daten: KartenDaten }
export interface GeleseneKarte { name: string; fassungen: GeleseneFassung[] }

/** Den Inhalt einer Datei lesen, älteste Fassung zuerst. `stand` ist leer, wenn die Datei kein Datum nennt. Wirft `DateiFehler`. */
export function kartendateiLesen(inhalt: string): GeleseneKarte {
  if (inhalt.length > DATEI_MAX) nein("Die Datei ist zu groß für eine Karte.");
  let d: unknown;
  try { d = JSON.parse(inhalt.replace(/^\ufeff/, "")); } catch { return nein("Das ist keine Kartendatei."); }
  if (!objekt(d)) return nein("Das ist keine Kartendatei.");
  const fassung = (f: Roh, menu: unknown): GeleseneFassung => {
    const stand = text(f.valid_from, "Datei", "Datum", 40).slice(0, 10);
    if (stand && !istTag(stand)) nein(`Datei: ${stand} ist kein Datum`);
    return { stand, bezeichnung: text(f.label, "Datei", "Bezeichnung", 80), daten: kartePruefen(menu) };
  };
  const verlauf = d.format === "roundbook-preisverlauf";
  const roh = verlauf ? liste(d.versions, "Datei", "Fassungen", 500).filter(objekt) : [d];
  const fassungen = roh.map((f) => fassung(f, verlauf || f.format === "roundbook-karte" ? f.menu : f)).sort((a, b) => a.stand.localeCompare(b.stand));
  if (!fassungen.length) nein("Die Datei enthält keine Karte.");
  const letzte = roh.at(-1)!, menu = objekt(letzte.menu) ? letzte.menu : letzte;
  return { name: text(d.ort ?? menu.bar, "Datei", "Name", 60), fassungen };
}

/** Eine Karte zum Weitergeben. Darin steht nur die Karte und der Name des Orts, nichts Gebuchtes. */
export const karteAlsDatei = (ort: string, f: Pick<Kartenfassung, "gueltig_ab" | "bezeichnung" | "daten">): object =>
  ({ format: "roundbook-karte", format_version: 1, ort, valid_from: f.gueltig_ab, label: f.bezeichnung, menu: f.daten });
export const verlaufAlsDatei = (ort: string, l: Pick<Kartenfassung, "gueltig_ab" | "bezeichnung" | "daten">[]): object =>
  ({ format: "roundbook-preisverlauf", format_version: 1, ort, versions: [...l].sort((a, b) => a.gueltig_ab.localeCompare(b.gueltig_ab))
    .map((f) => ({ valid_from: f.gueltig_ab, label: f.bezeichnung, menu: f.daten })) });
