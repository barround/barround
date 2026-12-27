// Was man in der App tut: buchen, zurücknehmen, ändern, weiterziehen, Abende, Orte, Karten. Alles geht ohne Netz.

import { verschmelzen } from "../kern/aendern";
import { dazuschreiben, groessenVon, karteAm, karteFuer, karteOhneOrt, kategorie, mischName, preisMerken, preiseAusBuchungen, type ArtId, type Gewaehlt } from "../kern/karte";
import type { GeleseneFassung, GeleseneKarte } from "../kern/kartendatei";
import { auffrischen, ausBuchungen, verteilen, type Bepreist, type Tablett } from "../kern/runde";
import { kennung } from "../kern/text";
import { OHNE_ORT, type Abend, type Buchung, type KartenDaten, type Kartenfassung, type Ort } from "../kern/typen";
import { anzahl, endetUm, juengste, massgeblich, abendSumme } from "../kern/zahlen";
import { datumText, jetztIso, ms, tagesEnde, tageZwischen, tagVon, umTage } from "../kern/zeit";
import { aendern, app, buchungenVon, daten } from "./app.svelte";
import { budget, fuehlen } from "./geraet.svelte";
import { tablettAufraeumen, tablettLeeren } from "./runde.svelte";
import { abendVergessen, ortVergessen } from "./sicherung.svelte";
import type { Aenderung } from "./speicher";

export const neueId = kennung;

const zeileAbend = (a: Abend): Aenderung => ({ tabelle: "abende", zeile: a });
const zeileBuchung = (b: Buchung): Aenderung => ({ tabelle: "buchungen", zeile: b });
const wegBuchung = (b: Buchung): Aenderung => ({ tabelle: "buchungen", weg: b.id });

/** Der Ort, an dem gerade gebucht wird. */
export const hier = (): string => daten.laufend?.ort_id ?? app.ortWahl ?? "";
/** Die Buchungen des laufenden Abends am jetzigen Ort. */
export const buchungenHier = (): Buchung[] => daten.laufend ? buchungenVon(daten.laufend.id).filter((b) => b.ort_id === daten.laufend!.ort_id) : [];
/** Was „Zurück“ zurücknimmt: das zuletzt Gebuchte am jetzigen Ort. */
export const letzte = (): Buchung | null => buchungenHier().at(-1) ?? null;

// ------------------------------------------------------------------ Buchen

let nr = 0;
/** Den Stand merken, bevor sich etwas ändert: Von dort aus bewegt sich die Kachel. */
function stand(zurueck: boolean, zeile = ""): NonNullable<typeof app.regung> {
  const a = daten.laufend, l = a ? buchungenVon(a.id) : [];
  return { nr: ++nr, zurueck, zeile, summe: a ? abendSumme(a, l) : 0, anzahl: anzahl(l), pegel: massgeblich(budget, daten.ausgegeben)?.anteil ?? null };
}

const neuerAbend = (ort: string, zeit: string): Abend =>
  ({ id: neueId(), beginn: zeit, ende: null, ort_id: ort, notiz: "", trinkgeld: {}, trinkgeld_fest: {}, geaendert: zeit });

function allesBuchen(was: (Bepreist & Partial<Buchung>)[], zeile = ""): void {
  app.jetzt = Date.now();
  const ort = hier();
  vonSelbstBeenden();
  const zeit = jetztIso(), vorher = stand(false, zeile);
  const a = daten.laufend ? { ...daten.laufend, geaendert: zeit } : neuerAbend(ort, zeit);
  const neu = was.map((w, i): Buchung => ({ fuer: "", vom_haus: false, bezahlt: false, ...w, id: neueId(), abend_id: a.id, ort_id: a.ort_id, zeit,
    angelegt: new Date(ms(zeit) + i).toISOString() }));
  app.ortWahl = null;
  app.abschluss = null;
  aendern(zeileAbend(a), ...neu.map(zeileBuchung));
  app.regung = vorher;
  fuehlen("buchen");
}
export const buchen = (was: Bepreist): void => allesBuchen([was], was.name + was.groesse);

/** Alles vom Tablett buchen. Die Runde bleibt an ihrer Kennung erkennbar. */
export function rundeBuchen(t: Tablett): void {
  const runde = neueId(), meins = t.posten[t.ich]?.was;
  tablettLeeren();
  allesBuchen(verteilen(t).map(({ was, fuer }) => ({ ...was, fuer, runde })), meins ? meins.name + meins.groesse : "");
}

export const rundeVon = (id: string): Buchung[] => (daten.laufend ? buchungenVon(daten.laufend.id).filter((b) => b.runde === id) : []);
/** Dieselbe Runde noch einmal aufs Tablett, zu den Preisen von jetzt. */
export const rundeNochmal = (id: string): Tablett => auffrischen(ausBuchungen(rundeVon(id)), karteVon(hier()));
export function rundeLoeschen(id: string): void {
  const vorher = stand(true);
  buchungenSetzen(daten.laufend!, [], rundeVon(id));
  app.regung = vorher;
  fuehlen("weg");
}

/** Noch eins davon: wie die Buchung, die schon dasteht. */
export function nochEins(b: Buchung): void {
  const { id: _i, abend_id: _a, ort_id: _o, fuer: _f, vom_haus: _h, bezahlt: _b, zeit: _z, angelegt: _n, runde: _r, ...was } = b;
  buchen(was);
}

/** Der Abend nach einer Änderung an seinen Buchungen. Ohne Buchung verschwindet er spurlos. */
function abendNach(a: Abend, buchungen: Buchung[]): Aenderung[] {
  if (!buchungen.length) {
    if (!a.ende) app.ortWahl = a.ort_id;
    abendVergessen(a);
    return daten.abende.some((x) => x.id === a.id) ? [{ tabelle: "abende", weg: a.id }] : [];
  }
  const zeiten = buchungen.map((b) => ms(b.zeit)), orte = new Set(buchungen.map((b) => b.ort_id));
  // Trinkgeld bleibt nur an Orten, an denen noch etwas steht
  const nur = (r: Record<string, number>) => Object.fromEntries(Object.entries(r).filter(([o, c]) => c && orte.has(o)));
  return [zeileAbend({ ...a, beginn: new Date(Math.min(...zeiten)).toISOString(), geaendert: jetztIso(),
    ende: a.ende && new Date(Math.max(ms(a.ende), ...zeiten)).toISOString(),
    trinkgeld: nur(a.trinkgeld), trinkgeld_fest: nur(a.trinkgeld_fest) })];
}

/** Buchungen eines Abends ändern, ergänzen oder löschen, samt allem, was am Abend daran hängt. */
export function buchungenSetzen(a: Abend, neu: Buchung[], weg: Buchung[] = []): void {
  const wegIds = new Set(weg.map((b) => b.id)), neuIds = new Set(neu.map((b) => b.id));
  const danach = [...buchungenVon(a.id).filter((b) => !wegIds.has(b.id) && !neuIds.has(b.id)), ...neu];
  aendern(...abendNach(a, danach), ...neu.map(zeileBuchung), ...weg.map(wegBuchung));
  if (app.entwurf?.id === a.id) app.entwurf = null;
}

export function zuruecknehmen(): void {
  const b = letzte(), a = daten.laufend;
  if (!b || !a) return;
  const vorher = stand(true);
  // Eine Runde geht als Ganzes zurück
  buchungenSetzen(a, [], b.runde ? rundeVon(b.runde) : [b]);
  app.regung = vorher;
  fuehlen("zurueck");
}

/** Das zuletzt Gebuchte war für jemand anderen. */
export function letztesFuer(name: string): void {
  const b = letzte();
  if (b) buchungenSetzen(daten.laufend!, [{ ...b, fuer: name }]);
}

/** Das zuletzt Gebuchte ging aufs Haus: getrunken, aber nicht bezahlt. */
export function letztesVomHaus(): void {
  const b = letzte();
  if (!b) return;
  const vorher = stand(true);
  buchungenSetzen(daten.laufend!, [{ ...b, vom_haus: true, preis_cent: 0 }]);
  app.regung = vorher;
  fuehlen("zurueck");
}

/** Mehrere gleiche: Kopien mit eigener Kennung, die gleich hinter dem Original stehen. */
export function kopien(b: Buchung, wieviele: number): Buchung[] {
  const ab = ms(b.angelegt) + 1;
  return Array.from({ length: wieviele }, (_, i) => ({ ...b, id: neueId(), angelegt: new Date(ab + i).toISOString() }));
}

// ------------------------------------------------------------------ Ort wechseln

/** Am neuen Ort weiterbuchen. `mit`: Was am alten Ort steht, gehört an den neuen. `bezahlt`: Man zieht weiter und hat bezahlt. */
export function ortWechseln(neu: string, { mit = false, bezahlt = false } = {}): void {
  const a = daten.laufend;
  if (!a) { app.ortWahl = neu; return; }
  const alt = a.ort_id;
  if (alt === neu) return;
  tablettLeeren();
  const alle = buchungenVon(a.id), dort = alle.filter((b) => b.ort_id === alt), geaendert: Buchung[] = [];
  const trinkgeld = { ...a.trinkgeld }, fest = { ...a.trinkgeld_fest };
  if (mit) {
    geaendert.push(...dort.map((b) => ({ ...b, ort_id: neu, bezahlt: false })));
    trinkgeld[neu] = (trinkgeld[neu] ?? 0) + (trinkgeld[alt] ?? 0);
    fest[neu] = 0;
    delete trinkgeld[alt];
    delete fest[alt];
  } else {
    if (bezahlt) { geaendert.push(...dort.map((b) => ({ ...b, bezahlt: true }))); if (dort.length) fuehlen("bezahlt"); }
    // Nichts gebucht und wieder zurück: Dann war man dort doch noch nicht fertig
    else if (!dort.length) geaendert.push(...alle.filter((b) => b.ort_id === neu && b.bezahlt).map((b) => ({ ...b, bezahlt: false })));
    fest[alt] = trinkgeld[alt] ?? 0;
    fest[neu] = trinkgeld[neu] ?? 0;
  }
  aendern(zeileAbend({ ...a, ort_id: neu, trinkgeld, trinkgeld_fest: fest, geaendert: jetztIso() }), ...geaendert.map(zeileBuchung));
  if (mit) preiseMitnehmen(alt, neu, dort);
}
/** Bekommt „Ohne Ort“ nachträglich einen Namen, kennt der Ort die Preise schon. Von einem Ort zum anderen gehen sie nicht mit. */
function preiseMitnehmen(alt: string, neu: string, buchungen: Buchung[]): void {
  if (alt !== OHNE_ORT || neu === OHNE_ORT) return;
  const karte = preiseAusBuchungen(karteVon(neu), karteVon(alt), buchungen);
  if (karte) karteSpeichern(neu, karte);
}

// ------------------------------------------------------------------ Abend

export const abendAendern = (a: Abend, felder: Partial<Abend>): void => { aendern(zeileAbend({ ...a, ...felder, geaendert: jetztIso() })); };

export function trinkgeldSetzen(a: Abend, ort: string, betrag: number): void {
  abendAendern(a, { trinkgeld: { ...a.trinkgeld, [ort]: betrag } });
}

/** „Weiter buchen“ nimmt das gewählte Trinkgeld wieder heraus, außer es ist schon bezahlt. */
export function trinkgeldAbwaehlen(): void {
  const a = daten.laufend;
  if (!a) return;
  const fest = a.trinkgeld_fest[a.ort_id] ?? 0;
  if ((a.trinkgeld[a.ort_id] ?? 0) !== fest) trinkgeldSetzen(a, a.ort_id, fest);
}

export function abendBeenden(): void {
  const a = daten.laufend;
  if (!a) return;
  app.jetzt = Date.now();
  app.abschluss = a.id;
  tablettLeeren();
  abendAendern(a, { ende: jetztIso() });
  fuehlen("bezahlt");
}

/** Wieder öffnen: „Doch nicht“ gleich nach dem Beenden oder später bis 8 Uhr. */
export function abendOeffnen(a: Abend): void {
  app.abschluss = null;
  app.ortWahl = null;
  abendAendern(a, { ende: null });
}

/** Der Abend von heute, der sich noch öffnen lässt. */
export function nochOffen(): Abend | null {
  const a = daten.laufend ? undefined : daten.vergangene[0];
  return a && tagVon(a.beginn) === daten.heute && app.jetzt < tagesEnde(daten.heute) ? a : null;
}

/** Vier Stunden ohne Regung oder 8 Uhr: Der Abend endet von selbst. Läuft die App dann nicht, rechnet sie es beim
 * nächsten Öffnen aus. */
export function vonSelbstBeenden(): void {
  tablettAufraeumen();
  const a = daten.laufend;
  if (!a) return;
  const ende = endetUm(a);
  if (Date.now() < ende) return;
  tablettLeeren();
  const letzteBuchung = Math.max(...buchungenVon(a.id).map((b) => ms(b.zeit)));
  aendern(zeileAbend({ ...a, ende: new Date(Math.max(ende, letzteBuchung)).toISOString() }));
}

export function abendLoeschen(a: Abend): void {
  abendVergessen(a);
  aendern({ tabelle: "abende", weg: a.id }, ...buchungenVon(a.id).map(wegBuchung));
  fuehlen("weg");
}

/** Ein nachgetragener Abend. Er steht erst im Speicher, wenn das erste Getränk darin ist. */
export function abendEntwerfen(ort: string, beginn: string): Abend {
  app.entwurf = { ...neuerAbend(ort, beginn), ende: beginn };
  return app.entwurf;
}

/** Alles an diesem Abend auf einen anderen Tag schieben; die Uhrzeiten bleiben. */
export function tagAendern(a: Abend, tag: string): void {
  const n = tageZwischen(tagVon(a.beginn), tag);
  if (!n) return;
  const buchungen = buchungenVon(a.id).map((b) => ({ ...b, zeit: umTage(b.zeit, n) }));
  const spaetestens = Math.max(...buchungen.map((b) => ms(b.zeit)), Math.min(ms(umTage(a.ende!, n)), Date.now()));
  aendern(zeileAbend({ ...a, beginn: umTage(a.beginn, n), ende: new Date(spaetestens).toISOString(), geaendert: jetztIso() }), ...buchungen.map(zeileBuchung));
}

/** Bei einem vergangenen Abend einen Ort gegen einen anderen tauschen und sein Trinkgeld setzen. */
export function ortImAbendAendern(a: Abend, alt: string, neu: string, trinkgeld: number): void {
  const t = { ...a.trinkgeld, [alt]: trinkgeld };
  if (alt !== neu) { t[neu] = (a.trinkgeld[neu] ?? 0) + trinkgeld; delete t[alt]; }
  const buchungen = alt === neu ? [] : buchungenVon(a.id).filter((b) => b.ort_id === alt).map((b) => ({ ...b, ort_id: neu }));
  aendern(zeileAbend({ ...a, trinkgeld: t, trinkgeld_fest: {}, ort_id: a.ort_id === alt ? neu : a.ort_id, geaendert: jetztIso() }),
    ...buchungen.map(zeileBuchung));
  preiseMitnehmen(alt, neu, buchungen);
}

// ------------------------------------------------------------------ Orte und Karten

const gleich = (x: string, y: string) => x.toLocaleLowerCase("de") === y.toLocaleLowerCase("de");
export const nameVergeben = (name: string, ausser = ""): boolean =>
  gleich(name, "Ohne Ort") || daten.orte.some((o) => !o.entfernt && o.id !== ausser && gleich(o.name, name));

export function ortAnlegen(name: string, bild: Partial<Pick<Ort, "motiv" | "lage" | "richtung">> = {}): Ort {
  const o: Ort = { id: neueId(), name, entfernt: false, geaendert: jetztIso(), ...bild };
  aendern({ tabelle: "orte", zeile: o });
  return o;
}

export const ortUmbenennen = (o: Ort, name: string): void => { aendern({ tabelle: "orte", zeile: { ...o, name, geaendert: jetztIso() } }); };

/** Motiv, Lage, Blickrichtung oder Wetter ändern; `undefined` nimmt die Angabe weg. */
export function ortBildAendern(o: Ort, neu: Partial<Pick<Ort, "motiv" | "lage" | "richtung" | "wetter">>): void {
  aendern({ tabelle: "orte", zeile: { ...o, ...neu, geaendert: jetztIso() } });
}

export const abendeAm = (ort: string): number => new Set(daten.buchungen.filter((b) => b.ort_id === ort).map((b) => b.abend_id)).size;

/** Karte und Ort verschwinden. War man dort, bleibt nur der Name stehen, damit die Abende stimmen. */
export function ortEntfernen(o: Ort): void {
  ortVergessen(o);
  const karten: Aenderung[] = daten.karten.filter((k) => k.ort_id === o.id).map((k) => ({ tabelle: "karten", weg: k.id }));
  aendern(abendeAm(o.id) ? { tabelle: "orte", zeile: { id: o.id, name: o.name, entfernt: true, geaendert: jetztIso() } } : { tabelle: "orte", weg: o.id }, ...karten);
  if (app.ortWahl === o.id) app.ortWahl = null;
  fuehlen("weg");
}

/** Die Karte, nach der hier gebucht wird; mit `tag` die, die an dem Tag galt. */
export const karteVon = (ort: string, tag?: string): KartenDaten =>
  ort === OHNE_ORT ? karteOhneOrt(daten.karten, tag ?? daten.heute) : karteFuer(daten.karten, ort, tag);
/** Was etwas zuletzt ohne Ort gekostet hat, als Vorschlag im Preisfeld. */
export const zuletztOhneOrt = (was: Gewaehlt): number | null => juengste(daten.buchungen.filter((b) => b.ort_id === OHNE_ORT && !b.vom_haus
  && b.getraenk_id === was.getraenk_id && b.mischer_id === was.mischer_id && b.groesse === was.groesse))?.preis_cent ?? null;

/** Woher die Karte eines Orts kommt, in einer Zeile. */
export function kartenStand(ort: string): string {
  const f = karteAm(daten.karten, ort);
  if (!f) return "Standardkarte";
  return f.basis?.stand ? `Karte vom ${datumText(f.basis.stand)}` : f.basis ? "Karte aus einer Datei" : "Eigene Karte";
}

const zeileKarte = (f: Kartenfassung): Aenderung => ({ tabelle: "karten", zeile: f });
/** Die Karte aus der Datei liegt nur bei der jüngsten Fassung; die älteren brauchen sie nicht mehr. */
const ohneBasis = (ort: string, ausser: string): Aenderung[] =>
  daten.karten.filter((k) => k.ort_id === ort && k.basis && k.id !== ausser).map(({ basis: _b, ...f }) => zeileKarte(f));

/** Ein Getränk ist seine Kennung: Heißt es jetzt anders oder steht es woanders, gilt das auch für schon Gebuchtes. Preis,
 * Menge und Alkohol bleiben, wie sie waren. */
function gebuchtesNachziehen(ort: string, alt: KartenDaten, neu: KartenDaten): Aenderung[] {
  const war = new Map(alt.drinks.map((d) => [d.id, d])), ist = new Map(neu.drinks.map((d) => [d.id, d]));
  const katName = (k: KartenDaten, id: string) => kategorie(k, id)?.name;
  const anders = new Set(neu.drinks.filter((d) => { const v = war.get(d.id); return v && (v.name !== d.name || katName(alt, v.category) !== katName(neu, d.category)); })
    .map((d) => d.id));
  if (!anders.size) return [];
  return daten.buchungen.filter((b) => b.ort_id === ort && (anders.has(b.getraenk_id) || (b.mischer_id && anders.has(b.mischer_id)))).flatMap((b) => {
    const g = ist.get(b.getraenk_id), womit = b.mischer_id ? ist.get(b.mischer_id) : null;
    if (!g || womit === undefined) return [];
    return [zeileBuchung({ ...b, name: b.mischer_id === null ? g.name : mischName(g, womit), kategorie: katName(neu, g.category) ?? b.kategorie })];
  });
}

/** Jede Änderung ist eine Fassung mit Datum. Mehrere am selben Tag gehören zu einer, sonst entstünde je Preis eine ganze Karte.
 * „Ohne Ort“ hat immer nur eine: Die Preise von gestern gehören zu einer anderen Bar. */
export function karteSpeichern(ort: string, karte: KartenDaten): void {
  const jetzige = karteAm(daten.karten, ort), gleicherTag = ort === OHNE_ORT || jetzige?.gueltig_ab === daten.heute ? jetzige : null, id = gleicherTag?.id ?? neueId();
  aendern(zeileKarte({ id, ort_id: ort, gueltig_ab: daten.heute, gespeichert: jetztIso(), bezeichnung: gleicherTag?.bezeichnung ?? "", daten: karte,
    ...(jetzige?.basis ? { basis: jetzige.basis } : {}) }), ...ohneBasis(ort, id), ...gebuchtesNachziehen(ort, karteVon(ort), karte));
}

/** Die Karte, wie sie nach dem Einlesen wäre. `behalten`: Eigene Änderungen an der bisherigen Karte aus einer Datei bleiben. */
export function karteNachEinlesen(ort: string, neu: GeleseneFassung, behalten: boolean): KartenDaten {
  const jetzige = karteAm(daten.karten, ort);
  return jetzige?.basis && behalten ? verschmelzen(jetzige.daten, jetzige.basis.daten, neu.daten) : neu.daten;
}

/** Eine Karte aus einer Datei. Sie gilt sofort, auch wenn ihr Datum älter ist als die bisherige; ältere Fassungen aus einem
 * Preisverlauf kommen mit ihrem Datum dazu. */
export function karteUebernehmen(ort: string, g: GeleseneKarte, behalten: boolean): void {
  const neu = g.fassungen.at(-1)!, jetzige = karteAm(daten.karten, ort), heute = daten.heute;
  const stand = neu.stand && neu.stand < heute ? neu.stand : heute, ab = jetzige && jetzige.gueltig_ab >= stand ? heute : stand;
  const da = new Map(daten.karten.filter((k) => k.ort_id === ort).map((k) => [k.gueltig_ab, k.id]));
  const id = da.get(ab) ?? neueId(), gespeichert = jetztIso(), karte = karteNachEinlesen(ort, neu, behalten);
  const aeltere = g.fassungen.slice(0, -1).filter((f, i, l) => f.stand && f.stand < ab && !da.has(f.stand) && l[i + 1]?.stand !== f.stand)
    .map((f) => zeileKarte({ id: neueId(), ort_id: ort, gueltig_ab: f.stand, gespeichert, bezeichnung: f.bezeichnung, daten: f.daten }));
  aendern(zeileKarte({ id, ort_id: ort, gueltig_ab: ab, gespeichert, bezeichnung: neu.bezeichnung, daten: karte, basis: { stand: neu.stand, daten: neu.daten } }),
    ...aeltere, ...ohneBasis(ort, id), ...(karte === neu.daten ? [] : gebuchtesNachziehen(ort, jetzige!.daten, karte)));
}

/** Heute schon Gebuchtes, dessen Preis sich gerade auf der Karte geändert hat. */
export function heuteZumAltenPreis(ort: string, alt: KartenDaten, neu: KartenDaten): { name: string; groesse: string; alt: number; neu: number; buchungen: Buchung[] }[] {
  const aus: ReturnType<typeof heuteZumAltenPreis> = [];
  const preis = (k: KartenDaten, b: Buchung) => groessenVon(k, b).find((g) => g.groesse === b.groesse)?.preis_cent ?? null;
  for (const b of daten.laufend ? buchungenVon(daten.laufend.id) : []) {
    if (b.ort_id !== ort || b.vom_haus || b.bezahlt) continue;
    const war = preis(alt, b), ist = preis(neu, b);
    if (war === null || ist === null || war === ist || b.preis_cent !== war) continue;
    const da = aus.find((x) => x.name === b.name && x.groesse === b.groesse);
    if (da) da.buchungen.push(b); else aus.push({ name: b.name, groesse: b.groesse, alt: war, neu: ist, buchungen: [b] });
  }
  return aus;
}

/** Den Preis auf der Karte eintragen; zurück kommt das Gewählte mit Preis. */
export function mitPreis(was: Gewaehlt, preis: number): Bepreist {
  const ort = hier();
  karteSpeichern(ort, preisMerken(karteVon(ort), was, preis));
  return { ...was, preis_cent: preis };
}

/** Etwas, das nicht auf der Karte steht, dazuschreiben. */
export function dazugeschrieben(name: string, groesse: string, preis: number, art: ArtId): Bepreist {
  const ort = hier(), { karte, was } = dazuschreiben(karteVon(ort), name, groesse, preis, art);
  karteSpeichern(ort, karte);
  return { ...was, preis_cent: preis };
}

