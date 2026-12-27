// Karten ändern und vergleichen: was zwischen zwei Fassungen anders ist, wie eine neue Fassung einer fremden Karte mit
// eigenen Änderungen zusammenkommt, und die kleinen Handgriffe im Änderungsmodus. Alles ohne Oberfläche.

import { angabenText } from "./angaben";
import { freieId, kategorie, literAus } from "./karte";
import type { Getraenk, Groesse, KartenDaten } from "./typen";
import { cent, euro } from "./zeit";

export const kopie = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const gleich = (a: unknown, b: unknown): boolean => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export const zahlText = (n: number): string => String(n).replace(".", ",");
export const preisText = (p: number | null): string => (p === null ? "kein Preis" : euro(cent(p)));

// ------------------------------------------------------------------ Vergleichen

export type Aenderungsart = "Preise" | "Neu" | "Nicht mehr da" | "Sonstiges";
export interface Unterschied { art: Aenderungsart; name: string; text: string }

const mitGroesse = (name: string, s: Groesse) => [name, s.label].filter(Boolean).join(" ");

function groessenVergleichen(name: string, alt: Groesse[], neu: Groesse[]): Unterschied[] {
  const aus: Unterschied[] = [];
  for (const s of neu) {
    const v = alt.find((x) => x.label === s.label);
    if (!v) aus.push({ art: "Sonstiges", name: mitGroesse(name, s), text: "neu" });
    else if (v.price !== s.price) aus.push({ art: "Preise", name: mitGroesse(name, s), text: `${preisText(v.price)} → ${preisText(s.price)}` });
  }
  for (const s of alt) if (!neu.some((x) => x.label === s.label)) aus.push({ art: "Sonstiges", name: mitGroesse(name, s), text: "entfällt" });
  return aus;
}

/** Was sich von `alt` nach `neu` geändert hat, in Worten. */
export function unterschiede(alt: KartenDaten, neu: KartenDaten): Unterschied[] {
  const aus: Unterschied[] = [], vorher = new Map(alt.drinks.map((d) => [d.id, d])), jetzt = new Set(neu.drinks.map((d) => d.id));
  const sonst = (name: string, text: string) => aus.push({ art: "Sonstiges", name, text });
  for (const n of neu.drinks) {
    const v = vorher.get(n.id);
    if (!v) { if (!n.hidden) aus.push({ art: "Neu", name: n.name, text: "neu" }); continue; }
    if (!!n.hidden !== !!v.hidden) { aus.push(n.hidden ? { art: "Nicht mehr da", name: n.name, text: "nicht mehr auf der Karte" } : { art: "Neu", name: n.name, text: "wieder auf der Karte" }); continue; }
    if (n.hidden) continue;
    if (n.name !== v.name) sonst(v.name, `heißt jetzt ${n.name}`);
    const kn = kategorie(neu, n.category)?.name, kv = kategorie(alt, v.category)?.name;
    if (kn !== kv) sonst(n.name, `jetzt bei ${kn}`);
    if (n.abv !== v.abv) sonst(n.name, n.abv === undefined ? "Vol.-% unbekannt" : `${zahlText(n.abv)} Vol.-%`);
    if ((n.beschreibung ?? n.note ?? "") !== (v.beschreibung ?? v.note ?? "")) sonst(n.name, "Beschreibung");
    if (angabenText(n) !== angabenText(v)) sonst(n.name, angabenText(n));
    aus.push(...groessenVergleichen(n.name, v.sizes, n.sizes));
  }
  for (const v of alt.drinks) if (!v.hidden && !jetzt.has(v.id)) aus.push({ art: "Nicht mehr da", name: v.name, text: "gelöscht" });
  for (const [id, stufe] of Object.entries(neu.mix_tiers))
    for (const m of stufe.mixes) {
      const v = alt.mix_tiers[id]?.mixes.find((x) => x.id === m.id);
      if (v) aus.push(...groessenVergleichen(m.match ? `Gemischt mit ${m.match}` : "Gemischt", v.sizes, m.sizes));
    }
  return aus;
}

// ------------------------------------------------------------------ Eine neue Fassung einer fremden Karte

/** `basis`: wie die fremde Karte bisher war, `meine`: was ich daraus gemacht habe. Hat die neue Fassung eine Stelle selbst
 * geändert, gilt sie, sonst bleibt meine Änderung. Was ich dazugeschrieben habe, bleibt. */
export function verschmelzen(meine: KartenDaten, basis: KartenDaten, neu: KartenDaten): KartenDaten {
  const aus = kopie(neu), an = (l: { id: string }[], id: string) => l.some((x) => x.id === id);
  const groessen = (m: Groesse[], v: Groesse[], n: Groesse[]): Groesse[] => {
    const finde = (l: Groesse[], s: Groesse) => l.find((x) => x.label === s.label);
    return [
      ...n.filter((s) => !finde(v, s) || finde(m, s)).map((s) => {
        const a = finde(v, s), b = finde(m, s);
        return a && b && b.price !== a.price && s.price === a.price ? { ...s, price: b.price } : s;
      }),
      ...m.filter((s) => !finde(v, s) && !finde(n, s)),
    ];
  };
  aus.drinks = aus.drinks.flatMap((n) => {
    const v = basis.drinks.find((d) => d.id === n.id), m = meine.drinks.find((d) => d.id === n.id);
    if (!v) return [n];
    if (!m) return [];                                     // bei mir gelöscht
    const g = n as unknown as Record<string, unknown>;
    for (const f of ["name", "category", "abv", "beschreibung", "note", "allergene", "zusatzstoffe", "hidden"] as const)
      if (!gleich(m[f], v[f]) && gleich(n[f], v[f])) { if (m[f] === undefined) delete g[f]; else g[f] = kopie(m[f]); }
    n.sizes = groessen(m.sizes, v.sizes, n.sizes);
    return [n];
  });
  aus.drinks.push(...meine.drinks.filter((d) => !an(basis.drinks, d.id) && !an(neu.drinks, d.id)).map((d) => {
    const g = kopie(d);
    if (g.tier && !Object.hasOwn(aus.mix_tiers, g.tier)) delete g.tier;
    return g;
  }));
  for (const [id, stufe] of Object.entries(aus.mix_tiers))
    for (const x of stufe.mixes) {
      const v = basis.mix_tiers[id]?.mixes.find((y) => y.id === x.id), m = meine.mix_tiers[id]?.mixes.find((y) => y.id === x.id);
      if (v && m) x.sizes = groessen(m.sizes, v.sizes, x.sizes);
    }
  for (const id of new Set(aus.drinks.map((d) => d.category)))
    if (!an(aus.categories, id)) aus.categories.push(kopie(kategorie(meine, id) ?? kategorie(basis, id) ?? { id, name: "Sonstiges" }));
  return aus;
}

// ------------------------------------------------------------------ Handgriffe im Änderungsmodus

/** Fehlt hier noch ein Preis? Auch ein Getränk ganz ohne Größe lässt sich nicht buchen. */
export const preisFehlt = (g: Getraenk): boolean => !g.hidden && (!g.sizes.length || g.sizes.some((s) => s.price === null));

/** Das andere Getränk mit diesem Namen, wenn es eins gibt. */
export const gleicherName = (k: KartenDaten, name: string, ausser = ""): Getraenk | undefined =>
  k.drinks.find((d) => d.id !== ausser && d.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"));

/** Was als Größe eingetippt wurde, ordentlich geschrieben; oder was daran nicht geht. */
export function groesseLesen(text: string, andere: Groesse[]): { label: string } | { fehler: string } {
  const t = text.trim();
  if (!t) return { fehler: "" };
  if (/^[\d.,]+$/.test(t)) return { fehler: `${t} l oder ${t} cl?` };
  const label = t.replace(/^(\d+)\.(\d)/, "$1,$2").replace(/(\d)\s*(cl|ml|l)$/i, (_m, a: string, b: string) => `${a} ${b.toLowerCase()}`);
  if ((literAus(label) ?? 0) > 10) return { fehler: "So groß geht nicht" };
  if (andere.some((s) => s.label === label)) return { fehler: `${label} gibt es schon` };
  return { label };
}

export function groesseSetzen(s: Groesse, label: string): void {
  const l = literAus(label);
  s.label = label;
  if (l) s.l = l; else delete s.l;
}

/** Die häufigsten Größen der Kategorie, die dieses Getränk noch nicht hat. */
export function ueblicheGroessen(k: KartenDaten, g: Getraenk): string[] {
  const m = new Map<string, number>();
  for (const d of k.drinks) if (d.category === g.category) for (const s of d.sizes) if (s.label) m.set(s.label, (m.get(s.label) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).map(([t]) => t).filter((t) => !g.sizes.some((s) => s.label === t)).slice(0, 3);
}

/** Kleine Größen zuerst; was keine lesbare Menge hat, steht hinten. */
export function groessenSortieren(k: KartenDaten): void {
  const wie = (s: Groesse) => s.l ?? literAus(s.label) ?? 99;
  for (const d of k.drinks) d.sizes.sort((a, b) => wie(a) - wie(b));
}

/** Ein neues Getränk in einer Kategorie. Steht dort nur Alkoholfreies oder nur Kurzes, gilt das auch für das neue. */
export function neuesGetraenk(k: KartenDaten, name: string, kategorieId: string): Getraenk {
  const da = k.drinks.filter((d) => d.category === kategorieId && !d.hidden), alle = (f: (d: Getraenk) => boolean) => da.length > 0 && da.every(f);
  const g: Getraenk = { id: freieId(name, k.drinks.map((d) => d.id)), name, category: kategorieId, sizes: [],
    ...(alle((d) => d.abv === 0) ? { abv: 0 } : {}), ...(alle((d) => !!d.ex) ? { ex: true } : {}) };
  k.drinks.push(g);
  return g;
}

/** Die Kategorie mit diesem Namen; gibt es sie nicht, kommt sie hinten dazu. */
export function kategorieFinden(k: KartenDaten, name: string): string {
  const da = k.categories.find((c) => c.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"));
  if (da) return da.id;
  const id = freieId(name, k.categories.map((c) => c.id));
  k.categories.push({ id, name });
  return id;
}

/** Die Preisstufen fürs Mischen, die gerade ein Getränk benutzt. */
export function stufenMitGetraenken(k: KartenDaten): { id: string; namen: string[] }[] {
  const m = new Map<string, string[]>();
  for (const d of k.drinks) if (d.tier && !d.hidden && k.mix_tiers[d.tier]?.mixes.length) m.set(d.tier, [...(m.get(d.tier) ?? []), d.name]);
  return [...m].map(([id, namen]) => ({ id, namen }));
}
