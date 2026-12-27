// Die Sicherungsdatei: schreiben, öffnen, prüfen und mit dem Gerät abgleichen. Alles ohne Oberfläche und ohne Netz.
//
// Die Datei ist Text: ein Kopf und darunter die Daten, mit Passwort als AES-GCM-verschlüsselter Block. Der Schlüssel kommt
// mit PBKDF2 aus dem Passwort; Salz und Startwert sind je Datei neu, der Rechenaufwand steht im Kopf. So bleibt eine alte
// Datei lesbar, auch wenn die App später mehr rechnet. Ältere Fassungen (`fassung`) müssen immer lesbar bleiben.

import { kartePruefen } from "./kartendatei";
import type { Lage } from "./himmel";
import { kennung, liste, nein, objekt, tag, text, wahl, zahl, zeitpunkt, type Roh } from "./pruefen";
import { karteAm } from "./karte";
import type { Abend, Buchung, Kartenfassung, Ort } from "./typen";
import type { Budget } from "./zahlen";
import { ms } from "./zeit";

const FORMAT = "bar-tracker-sicherung";
export const FASSUNG = 1;
export const SICHERUNG_MAX = 80_000_000;
/** So viel Rechnen kostet jeder Versuch, das Passwort zu raten. Am Handy rund eine halbe Sekunde. */
const RUNDEN = 600_000;
export const PASSWORT_MIN = 8;

export interface Bestand { orte: Ort[]; karten: Kartenfassung[]; abende: Abend[]; buchungen: Buchung[] }
export interface Einstellungen {
  budget: Budget;
  promille: { an: boolean; gewicht: number; geschlecht: "m" | "w" };
  aussehen: { farbe: string; modus: "auto" | "hell" | "dunkel"; ruhe: boolean; vibration: boolean };
  sternbilder: string[];
}
export interface Inhalt extends Bestand { einstellungen: Einstellungen }
interface Schutz { runden: number; salz: string; start: string }
/** Eine Datei, deren Kopf stimmt. `schutz`: Sie braucht ein Passwort. */
export interface Umschlag { gesichert: string; schutz: Schutz | null; daten: unknown }

// ------------------------------------------------------------------ Verschlüsseln

const zuText = (b: Uint8Array): string => {
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const ausText = (t: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(t), (z) => z.charCodeAt(0));

/** Verschlüsseln kann der Browser nur auf einer Seite mit https. */
export const kannVerschluesseln = (): boolean => !!globalThis.crypto?.subtle;
/** Leerzeichen am Rand setzen manche Tastaturen von selbst; Umlaute gibt es in zwei Schreibweisen. */
export const passwortOrdnen = (p: string): string => p.trim().normalize("NFC");

async function schluessel(passwort: string, salz: Uint8Array<ArrayBuffer>, runden: number): Promise<CryptoKey> {
  const roh = await crypto.subtle.importKey("raw", new TextEncoder().encode(passwortOrdnen(passwort)), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salz, iterations: runden }, roh, { name: "AES-GCM", length: 256 }, false,
    ["encrypt", "decrypt"]);
}
// Der Kopf ist lesbar, aber an den Inhalt gebunden: Wer ihn ändert, macht die Datei unlesbar
const kopf = (gesichert: string) => new TextEncoder().encode(`${FORMAT}|${FASSUNG}|${gesichert}`);

/** Der Text der Datei. Vorher liest die App den Inhalt einmal so, wie sie es später beim Einlesen tut: Was sie nicht wieder
 * annähme, soll man beim Sichern erfahren, nicht erst auf dem neuen Handy. */
export async function sicherungSchreiben(inhalt: Inhalt, gesichert: string, passwort: string): Promise<string> {
  const roh = JSON.stringify(ohneWaisen(inhalt));
  inhaltPruefen(JSON.parse(roh));
  const oben = { format: FORMAT, fassung: FASSUNG, gesichert };
  if (!passwort) return JSON.stringify({ ...oben, schutz: null, daten: JSON.parse(roh) });
  const salz = crypto.getRandomValues(new Uint8Array(16)), start = crypto.getRandomValues(new Uint8Array(12));
  const block = await crypto.subtle.encrypt({ name: "AES-GCM", iv: start, additionalData: kopf(gesichert) },
    await schluessel(passwort, salz, RUNDEN), new TextEncoder().encode(roh));
  return JSON.stringify({ ...oben, schutz: { art: "PBKDF2-SHA256, AES-256-GCM", runden: RUNDEN, salz: zuText(salz), start: zuText(start) },
    daten: zuText(new Uint8Array(block)) });
}

export function umschlagLesen(inhalt: string): Umschlag {
  let d: unknown;
  try { d = JSON.parse(inhalt.replace(/^\ufeff/, "")); } catch { return nein("Das ist keine Sicherung dieser App."); }
  if (!objekt(d)) return nein("Das ist keine Sicherung dieser App.");
  if (Array.isArray(d.drinks) || d.format === "roundbook-karte" || d.format === "roundbook-preisverlauf")
    nein("Das ist eine Getränkekarte. Sie lässt sich unter Orte und Karten einlesen.");
  if (d.format !== FORMAT || !Number.isInteger(d.fassung) || (d.fassung as number) < 1) return nein("Das ist keine Sicherung dieser App.");
  if ((d.fassung as number) > FASSUNG) nein("Die Datei kommt aus einer neueren Fassung der App. Lade zuerst die neue Fassung.");
  const gesichert = zeitpunkt(d.gesichert, "Datei", "Das Datum");
  if (d.schutz === null || d.schutz === undefined) return { gesichert, schutz: null, daten: d.daten };
  const s = d.schutz;
  if (!objekt(s) || typeof s.salz !== "string" || typeof s.start !== "string" || typeof d.daten !== "string") return nein("Die Datei ist beschädigt.");
  // Ohne Obergrenze könnte eine fremde Datei das Handy minutenlang rechnen lassen
  const runden = zahl(s.runden, "Datei", "Rechenaufwand", 5_000_000);
  if (!runden || !Number.isInteger(runden)) return nein("Die Datei ist beschädigt.");
  return { gesichert, schutz: { runden, salz: s.salz, start: s.start }, daten: d.daten };
}

/** Den Inhalt holen und prüfen. Falsches Passwort und beschädigte Datei sehen gleich aus. */
export async function sicherungOeffnen(u: Umschlag, passwort = ""): Promise<Inhalt> {
  if (!u.schutz) return inhaltPruefen(u.daten);
  let roh: unknown;
  try {
    const { runden, salz, start } = u.schutz;
    const block = await crypto.subtle.decrypt({ name: "AES-GCM", iv: ausText(start), additionalData: kopf(u.gesichert) },
      await schluessel(passwort, ausText(salz), runden), ausText(u.daten as string));
    roh = JSON.parse(new TextDecoder().decode(block));
  } catch { return nein("Das Passwort passt nicht, oder die Datei ist beschädigt."); }
  return inhaltPruefen(roh);
}

// ------------------------------------------------------------------ Prüfen

/** Ein Abend ohne Buchung und eine Buchung ohne Abend sind nirgends zu sehen; sie gehören nicht in die Datei. */
function ohneWaisen<T extends Bestand>(b: T): T {
  const mit = new Set(b.buchungen.map((x) => x.abend_id)), abende = b.abende.filter((a) => mit.has(a.id)), da = new Set(abende.map((a) => a.id));
  return { ...b, abende, buchungen: b.buchungen.filter((x) => da.has(x.abend_id)) };
}

const ortId = (x: unknown, wo: string): string => (x === "" ? "" : kennung(x, wo));
const ganz = (x: unknown, wo: string, was: string, oben: number): number => {
  const n = zahl(x, wo, was, oben);
  return n !== undefined && Number.isInteger(n) ? n : nein(`${wo}: ${was} ist kein Betrag`);
};
const GELD = 1e9;
const jeOrt = (x: unknown, wo: string): Record<string, number> => {
  if (!objekt(x)) return nein(`${wo}: Das Trinkgeld ist unvollständig`);
  return Object.fromEntries(liste(Object.entries(x), wo, "Trinkgelder", 500).map((e) => { const [o, c] = e as [string, unknown]; return [ortId(o, wo), ganz(c, wo, "Trinkgeld", GELD)]; }));
};

/** Jede Zeile einer Liste prüfen; dieselbe Kennung darf nur einmal vorkommen. */
function zeilen<T extends { id: string }>(x: unknown, was: string, eine: string, hoechstens: number, lesen: (z: Roh, id: string, wo: string) => T): T[] {
  const da = new Set<string>();
  if (!Array.isArray(x)) nein(`Die Datei ist beschädigt: ${was} fehlen`);
  return liste(x, "Datei", was, hoechstens).map((z, i) => {
    const wo = `${eine} ${i + 1}`;
    if (!objekt(z)) return nein(`${wo}: ist unvollständig`);
    const id = kennung(z.id, wo);
    if (da.has(id)) nein(`${wo}: steht doppelt da`);
    da.add(id);
    return lesen(z, id, wo);
  });
}

function lage(x: unknown): Lage | undefined {
  if (!Array.isArray(x) || x.length !== 2 || !x.every((n) => typeof n === "number" && Number.isFinite(n))) return undefined;
  const [b, l] = x.map((n) => Math.round(n * 10) / 10);
  return Math.abs(b) <= 90 && Math.abs(l) <= 180 ? [b, l] : undefined;
}

export function inhaltPruefen(roh: unknown): Inhalt {
  if (!objekt(roh)) return nein("Die Datei ist beschädigt.");
  const orte = zeilen(roh.orte, "Orte", "Ort", 5_000, (z, id, wo): Ort => {
    const o: Ort = { id, name: text(z.name, wo, "Name", 80, true), entfernt: z.entfernt === true, geaendert: zeitpunkt(z.geaendert, wo, "Die Änderung") };
    if (o.entfernt) return o;
    const motiv = text(z.motiv, wo, "Motiv", 40), l = lage(z.lage), r = z.richtung;
    return { ...o, ...(motiv ? { motiv } : {}), ...(l ? { lage: l, ...(z.wetter === true ? { wetter: true } : {}) } : {}), ...(typeof r === "number" && r >= 0 && r <= 360 ? { richtung: r } : {}) };
  });
  const karten = zeilen(roh.karten, "Karten", "Karte", 20_000, (z, id, wo): Kartenfassung => {
    const f: Kartenfassung = { id, ort_id: ortId(z.ort_id, wo), gueltig_ab: tag(z.gueltig_ab, wo, "Das Datum"), gespeichert: zeitpunkt(z.gespeichert, wo, "Die Speicherung"),
      bezeichnung: text(z.bezeichnung, wo, "Bezeichnung", 80), daten: kartePruefen(z.daten) };
    if (!objekt(z.basis)) return f;
    return { ...f, basis: { stand: z.basis.stand ? tag(z.basis.stand, wo, "Der Stand") : "", daten: kartePruefen(z.basis.daten) } };
  });
  const abende = zeilen(roh.abende, "Abende", "Abend", 50_000, (z, id, wo): Abend => ({ id, beginn: zeitpunkt(z.beginn, wo, "Der Beginn"),
    ende: z.ende === null || z.ende === undefined ? null : zeitpunkt(z.ende, wo, "Das Ende"), ort_id: ortId(z.ort_id, wo), notiz: text(z.notiz, wo, "Notiz", 400),
    trinkgeld: jeOrt(z.trinkgeld ?? {}, wo), trinkgeld_fest: jeOrt(z.trinkgeld_fest ?? {}, wo), geaendert: zeitpunkt(z.geaendert, wo, "Die Änderung") }));
  const buchungen = zeilen(roh.buchungen, "Buchungen", "Buchung", 1_000_000, (z, id, wo): Buchung => {
    const runde = z.runde ? kennung(z.runde, wo) : "";
    return { id, abend_id: kennung(z.abend_id, wo), ort_id: ortId(z.ort_id, wo), getraenk_id: ortId(z.getraenk_id ?? "", wo),
      mischer_id: z.mischer_id === null || z.mischer_id === undefined ? null : ortId(z.mischer_id, wo), name: text(z.name, wo, "Name", 200, true),
      kategorie: text(z.kategorie, wo, "Kategorie", 80), groesse: text(z.groesse, wo, "Größe", 40), liter: zahl(z.liter, wo, "Menge", 1000) ?? null,
      alkohol_g: zahl(z.alkohol_g, wo, "Alkohol", 1e6) ?? null, preis_cent: ganz(z.preis_cent, wo, "Preis", GELD), zaehlt: z.zaehlt !== false, ex: z.ex === true,
      fuer: text(z.fuer, wo, "Für wen", 60), vom_haus: z.vom_haus === true, ...(runde ? { runde } : {}), bezahlt: z.bezahlt === true,
      zeit: zeitpunkt(z.zeit, wo, "Die Uhrzeit"), angelegt: zeitpunkt(z.angelegt, wo, "Das Anlegen") };
  });
  return { ...ohneWaisen({ orte, karten, abende, buchungen }), einstellungen: einstellungenPruefen(roh.einstellungen) };
}

/** An einer unlesbaren Einstellung soll das Einlesen der Abende nicht scheitern: Es gilt die Vorgabe. */
function einstellungenPruefen(x: unknown): Einstellungen {
  const e = objekt(x) ? x : {}, b = objekt(e.budget) ? e.budget : {}, p = objekt(e.promille) ? e.promille : {}, a = objekt(e.aussehen) ? e.aussehen : {};
  const grenze = (n: unknown) => (typeof n === "number" && Number.isInteger(n) && n > 0 && n <= GELD ? n : 0);
  const kg = typeof p.gewicht === "number" && p.gewicht >= 30 && p.gewicht <= 300 ? p.gewicht : 0;
  return {
    budget: { tag: grenze(b.tag), woche: grenze(b.woche), monat: grenze(b.monat) },
    promille: { an: p.an === true, gewicht: kg, geschlecht: wahl(p.geschlecht, ["m", "w"], "m") },
    aussehen: { farbe: typeof a.farbe === "string" ? a.farbe.slice(0, 20) : "", modus: wahl(a.modus, ["auto", "hell", "dunkel"], "auto"), ruhe: a.ruhe === true, vibration: a.vibration !== false },
    sternbilder: Array.isArray(e.sternbilder) ? [...new Set(e.sternbilder.filter((n): n is string => typeof n === "string" && n.length > 0 && n.length <= 40))].slice(0, 200) : [],
  };
}

// ------------------------------------------------------------------ Abgleichen

type Tabelle = keyof Bestand;
export type Aenderung = { tabelle: Tabelle; zeile: Ort | Kartenfassung | Abend | Buchung } | { tabelle: Tabelle; weg: string };
export interface Abgleich {
  aenderungen: Aenderung[];
  /** Abende: neu, schon da, in der Datei neuer, auf dem Handy neuer. */
  neu: number; gleich: number; ersetzt: number; behalten: number;
  orteNeu: number; kartenNeuer: number;
  /** Hier gelöscht, in der Datei noch da. Kommt nur auf ausdrücklichen Wunsch zurück. */
  geloescht: { abende: Abend[]; orte: Ort[] };
  /** Abende, die aus der Datei kommen. */
  uebernommen: string[];
}

const klein = (s: string) => s.toLocaleLowerCase("de");

/** Was sich ändert, wenn die Datei dazukommt. Es wird nur ergänzt: Was auf dem Handy liegt, bleibt; ist derselbe Abend anders,
 * gilt die zuletzt geänderte Fassung. `geloescht`: Kennungen, die man hier gelöscht hat. `zurueck`: sie doch wieder holen. */
export function abgleichen(hier: Bestand, datei: Bestand, geloescht: ReadonlySet<string>, zurueck: boolean, jetzt: string): Abgleich {
  const aus: Abgleich = { aenderungen: [], neu: 0, gleich: 0, ersetzt: 0, behalten: 0, orteNeu: 0, kartenNeuer: 0, geloescht: { abende: [], orte: [] }, uebernommen: [] };
  const setze = (tabelle: Tabelle, zeile: Ort | Kartenfassung | Abend | Buchung) => { aus.aenderungen.push({ tabelle, zeile }); };

  // Orte. `ziel`: Wie ein Ort aus der Datei hier heißt. Derselbe Name auf zwei Handys ist derselbe Ort.
  const orte = new Map(hier.orte.map((o) => [o.id, o])), namen = new Map(hier.orte.filter((o) => !o.entfernt).map((o) => [klein(o.name), o.id]));
  const offen = new Set(["", ...namen.values()]), ziel = new Map([["", ""]]), nurName = new Map<string, Ort>();
  const dazu = (o: Ort) => { setze("orte", o); namen.set(klein(o.name), o.id); offen.add(o.id); aus.orteNeu++; };
  for (const o of datei.orte) {
    const h = orte.get(o.id), namensgleich = namen.get(klein(o.name));
    ziel.set(o.id, o.id);
    if (h && !h.entfernt) {
      if (o.entfernt || ms(o.geaendert) <= ms(h.geaendert)) continue;
      const frei = !namensgleich || namensgleich === o.id;
      setze("orte", frei ? o : { ...o, name: h.name });
      if (frei) { namen.delete(klein(h.name)); namen.set(klein(o.name), o.id); }
    } else if (h || geloescht.has(o.id)) {
      if (!h) nurName.set(o.id, o);
      if (o.entfernt || namensgleich) continue;
      aus.geloescht.orte.push(o);
      if (zurueck) { nurName.delete(o.id); dazu({ ...o, geaendert: jetzt }); }
    } else if (o.entfernt) nurName.set(o.id, o);
    else if (namensgleich) ziel.set(o.id, namensgleich);
    else dazu(o);
  }
  const wohin = (id: string) => ziel.get(id) ?? id;

  // Abende, jeder mit seinen Buchungen als Ganzes
  const abende = new Map(hier.abende.map((a) => [a.id, a])), jeAbend = gruppiert(datei.buchungen);
  const buchungen = new Map(hier.buchungen.map((b) => [b.id, b])), gebraucht = new Set<string>();
  let laufend = hier.abende.find((a) => !a.ende)?.id ?? null;
  const uebernehmen = (a: Abend, meine: Buchung[]) => {
    const l = jeAbend.get(a.id)!.filter((b) => { const da = buchungen.get(b.id); return !da || da.abend_id === a.id; }).map((b) => ({ ...b, ort_id: wohin(b.ort_id) }));
    if (!l.length) return;
    const jeZiel = (r: Record<string, number>) => {
      const s: Record<string, number> = {};
      for (const [o, c] of Object.entries(r)) s[wohin(o)] = (s[wohin(o)] ?? 0) + c;
      return s;
    };
    const neu: Abend = { ...a, ort_id: wohin(a.ort_id), trinkgeld: jeZiel(a.trinkgeld), trinkgeld_fest: jeZiel(a.trinkgeld_fest) };
    // Es läuft immer nur ein Abend
    if (!neu.ende && laufend && laufend !== a.id) neu.ende = new Date(l.reduce((m, b) => Math.max(m, ms(b.zeit)), 0)).toISOString();
    if (!neu.ende) laufend = a.id;
    else if (laufend === a.id) laufend = null;
    setze("abende", neu);
    for (const b of l) setze("buchungen", b);
    const da = new Set(l.map((b) => b.id));
    for (const b of meine) if (!da.has(b.id)) aus.aenderungen.push({ tabelle: "buchungen", weg: b.id });
    for (const o of [neu.ort_id, ...Object.keys(neu.trinkgeld), ...l.map((b) => b.ort_id)]) gebraucht.add(o);
    aus.uebernommen.push(a.id);
  };
  for (const a of datei.abende) {
    if (!jeAbend.has(a.id)) continue;
    const h = abende.get(a.id);
    if (h) {
      const anders = ms(a.geaendert) - ms(h.geaendert);
      if (anders > 0) { aus.ersetzt++; uebernehmen(a, hier.buchungen.filter((b) => b.abend_id === a.id)); }
      else if (anders < 0) aus.behalten++;
      else aus.gleich++;
    } else if (geloescht.has(a.id)) {
      aus.geloescht.abende.push(a);
      if (zurueck) uebernehmen(a, []);
    } else { aus.neu++; uebernehmen(a, []); }
  }
  // Von einem entfernten Ort bleibt der Name, wenn ein Abend dort war
  for (const o of nurName.values())
    if (gebraucht.has(o.id)) setze("orte", { id: o.id, name: o.name, entfernt: true, geaendert: o.geaendert });

  // Karten: je Ort. Teilen sich beide Seiten eine Fassung, ist es dieselbe Karte und die neuere gilt. Sonst bleibt die hiesige.
  const meineKarten = gruppiert(hier.karten, "ort_id"), dateiKarten = new Map<string, Kartenfassung[]>(), ids = new Map(hier.karten.map((k) => [k.id, k.ort_id]));
  for (const f of datei.karten) {
    const o = ziel.get(f.ort_id);
    if (o === undefined || !offen.has(o) || (ids.has(f.id) && ids.get(f.id) !== o)) continue;
    const l = dateiKarten.get(o);
    if (l) l.push({ ...f, ort_id: o }); else dateiKarten.set(o, [{ ...f, ort_id: o }]);
  }
  for (const [o, neue] of dateiKarten) {
    const alte = meineKarten.get(o) ?? [], alt = new Map(alte.map((k) => [k.id, k]));
    if (alte.length && !neue.some((f) => alt.has(f.id))) continue;
    const jeId = new Map<string, Kartenfassung>(), jeTag = new Map<string, Kartenfassung>();
    for (const f of [...alte, ...neue]) { const da = jeId.get(f.id); if (!da || ms(f.gespeichert) > ms(da.gespeichert)) jeId.set(f.id, f); }
    for (const f of jeId.values()) {
      const da = jeTag.get(f.gueltig_ab);
      if (!da || ms(f.gespeichert) > ms(da.gespeichert)) jeTag.set(f.gueltig_ab, f);
    }
    const juengste = [...jeTag.keys()].sort().at(-1)!, bleibt = new Set<string>();
    for (const [t, f] of jeTag) {
      const { basis, ...ohne } = f, neu = basis && t !== juengste ? ohne : f;
      bleibt.add(f.id);
      if (alt.get(f.id) !== neu) setze("karten", neu);
    }
    for (const k of alte) if (!bleibt.has(k.id)) aus.aenderungen.push({ tabelle: "karten", weg: k.id });
    if (alte.length && jeTag.get(juengste) !== karteAm(alte, o)) aus.kartenNeuer++;
  }
  return aus;
}

function gruppiert<T extends { abend_id: string }>(l: T[]): Map<string, T[]>;
function gruppiert<T extends { ort_id: string }>(l: T[], nach: "ort_id"): Map<string, T[]>;
function gruppiert<T extends Record<string, any>>(l: T[], nach = "abend_id"): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of l) { const da = m.get(x[nach]); if (da) da.push(x); else m.set(x[nach], [x]); }
  return m;
}
