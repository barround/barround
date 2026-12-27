// Die Getränkekarte: welche Fassung gilt, was angezeigt wird, was eine Buchung kostet und wie viel Alkohol sie hat.
//
// Mischungen (z.B. „Wodka mit Red Bull“): Ein Schnaps mit `tier` gehört zu einer Preisstufe. Die Stufe kennt
// Mischungen mit eigenen Größen, Preisen und dem Schnaps-Anteil (`spirit_cl`). Welches Mischgetränk dazu passt, steht
// im Suchwort (`match`, z.B. „Red Bull“); eine Mischung ohne Suchwort gilt für alle anderen Mischgetränke.

import { cent } from "./zeit";
import { STANDARDKARTE } from "./standardkarte";
import { OHNE_ORT, type Buchung, type Getraenk, type Groesse, type Kartenfassung, type KartenDaten, type Kategorie, type Mischung } from "./typen";

/** Dichte von Ethanol: Gramm je Milliliter. */
const DICHTE = 0.789;

/** Alkohol einer Buchung: 0 nur, wenn die Karte „0 %“ sagt; fehlt Gehalt oder Menge, ist er unbekannt (null). */
const alkoholOderUnbekannt = (liter: number | undefined, abv: number | undefined): number | null =>
  abv === 0 ? 0 : liter && abv ? alkoholGramm(liter, abv) : null;

export const alkoholGramm = (liter: number | undefined, abv: number | undefined): number =>
  liter && abv ? Math.round(liter * 1000 * (abv / 100) * DICHTE * 10) / 10 : 0;

/** Die Fassung, die an diesem Tag galt (die mit dem spätesten `gueltig_ab` bis dahin). */
export function karteAm(fassungen: Kartenfassung[], ortId: string, datum = "9999-12-31"): Kartenfassung | null {
  let beste: Kartenfassung | null = null;
  for (const f of fassungen) {
    if (f.ort_id !== ortId || f.gueltig_ab > datum) continue;
    if (!beste || f.gueltig_ab > beste.gueltig_ab || (f.gueltig_ab === beste.gueltig_ab && f.gespeichert > beste.gespeichert))
      beste = f;
  }
  return beste;
}

/** Die Karte, nach der an einem Ort gebucht wird; ohne eigene die Standardkarte. Für einen Tag vor der ersten Fassung gilt
 * die älteste: Ein nachgetragener Abend soll nicht ohne Karte dastehen. */
export function karteFuer(fassungen: Kartenfassung[], ortId: string, datum?: string): KartenDaten {
  const f = karteAm(fassungen, ortId, datum);
  if (f) return f.daten;
  const alle = fassungen.filter((x) => x.ort_id === ortId).sort((a, b) => a.gueltig_ab.localeCompare(b.gueltig_ab));
  return alle[0]?.daten ?? STANDARDKARTE;
}

/** Dieselbe Karte, aber kein Preis ist bekannt. */
export function ohnePreise(k: KartenDaten): KartenDaten {
  const neu = JSON.parse(JSON.stringify(k)) as KartenDaten;
  for (const s of [...neu.drinks, ...Object.values(neu.mix_tiers).flatMap((t) => t.mixes)].flatMap((x) => x.sizes)) s.price = null;
  return neu;
}
/** Ohne Ort ist jedes Mal eine andere Bar: Die gemerkten Preise gelten nur an dem Tag, an dem sie eingetragen wurden. */
export function karteOhneOrt(fassungen: Kartenfassung[], tag: string): KartenDaten {
  const f = karteAm(fassungen, OHNE_ORT);
  return !f ? STANDARDKARTE : f.gueltig_ab === tag ? f.daten : ohnePreise(f.daten);
}

export const kategorie = (k: KartenDaten, id: string): Kategorie | undefined => k.categories.find((c) => c.id === id);

/** Kategorien, in denen etwas Sichtbares steht – in der Reihenfolge der Karte. */
export function kategorienMitInhalt(k: KartenDaten): Kategorie[] {
  const belegt = new Set(k.drinks.filter((d) => !d.hidden).map((d) => d.category));
  return k.categories.filter((c) => belegt.has(c.id));
}

export const getraenkeIn = (k: KartenDaten, kategorieId: string): Getraenk[] =>
  k.drinks.filter((d) => d.category === kategorieId && !d.hidden);

const normal = (s: string) => s.toLocaleLowerCase("de").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u")
  .replace(/ß/g, "ss").replace(/[^a-z0-9]/g, "");

/** Steht der Suchtext im Namen? Umlaute, Groß und Klein, Leer- und Satzzeichen sind egal. */
export const passtZu = (name: string, text: string): boolean => normal(name).includes(normal(text));

/** Suche über die ganze Karte, ohne das, was nicht mehr darauf steht. */
export function suchen(k: KartenDaten, text: string): Getraenk[] {
  const q = normal(text);
  if (!q) return [];
  const treffer = k.drinks.filter((d) => !d.hidden && normal(d.name).includes(q));
  return treffer.sort((a, b) => Number(normal(b.name).startsWith(q)) - Number(normal(a.name).startsWith(q)));
}

export const mischungenFuer = (k: KartenDaten, g: Getraenk): Mischung[] =>
  g.tier ? k.mix_tiers[g.tier]?.mixes ?? [] : [];

/** Welches Getränk gemeint ist, wenn es noch auf der Karte steht. */
export const getraenk = (k: KartenDaten, id: string): Getraenk | undefined => k.drinks.find((d) => d.id === id && !d.hidden);

/** Alles, womit man mischen kann. */
export function mischer(k: KartenDaten): Getraenk[] {
  const kats = new Set(k.categories.filter((c) => c.mixer).map((c) => c.id));
  return k.drinks.filter((d) => kats.has(d.category) && !d.hidden);
}

/** Die Mischung, die zu einem Mischgetränk gehört: die mit passendem Suchwort, sonst die ohne. `null`: egal womit. */
export function mischungMit(k: KartenDaten, g: Getraenk, womit: Getraenk | null): Mischung | null {
  const alle = mischungenFuer(k, g);
  const passt = womit && alle.find((m) => m.match && normal(womit.name).includes(normal(m.match)));
  return passt || alle.find((m) => !m.match) || alle[0] || null;
}

export const mischName = (g: Getraenk, womit: Getraenk | null): string => womit ? `${g.name} mit ${womit.name}` : `${g.name} gemischt`;

/** Der kleinste bekannte Preis der Mischungen, für die Tafel „ab …“. */
export function mischungAb(k: KartenDaten, g: Getraenk): number | null {
  const preise = mischungenFuer(k, g).flatMap((m) => m.sizes.map((s) => s.price)).filter((p) => p !== null);
  return preise.length ? Math.min(...preise) : null;
}

/** Was gebucht wird. `preis_cent` null: Die Karte kennt den Preis noch nicht. */
export type Gewaehlt = Pick<Buchung, "getraenk_id" | "mischer_id" | "name" | "kategorie" | "groesse" | "liter" | "alkohol_g" |
  "zaehlt" | "ex"> & { preis_cent: number | null };

/** Liter aus dem, was als Größe dasteht: „0,5 l“, „2 cl“, „200 ml“. */
export function literAus(text: string): number | null {
  const m = /([\d,.]+)\s*(cl|ml|l)/.exec(text);
  if (!m) return null;
  const v = parseFloat(m[1].replace(",", "."));
  return Number.isFinite(v) && v > 0 ? v / { l: 1, cl: 100, ml: 1000 }[m[2] as "l"] : null;
}

/** Kurze trinkt man auf einmal. */
const istKurzer = (groesse: string, liter: number | null): boolean => /cl/.test(groesse) && liter !== null && liter <= 0.06;

/** Ein Getränk in einer Größe, oder (mit `womit`) gemischt: null heißt „egal womit“, undefined heißt pur. */
export function waehlen(k: KartenDaten, g: Getraenk, s: Groesse, womit?: Getraenk | null): Gewaehlt {
  const kat = kategorie(k, g.category);
  const basis = { getraenk_id: g.id, kategorie: kat?.name ?? "Sonstiges", groesse: s.label, preis_cent: s.price === null ? null : cent(s.price),
    zaehlt: kat?.counts_as_drink !== false, liter: s.l ?? null };
  if (womit !== undefined)
    return { ...basis, mischer_id: womit?.id ?? "", name: mischName(g, womit), alkohol_g: alkoholOderUnbekannt((s.spirit_cl ?? 0) / 100, g.abv), ex: false };
  return { ...basis, mischer_id: null, name: g.name, alkohol_g: basis.zaehlt ? alkoholOderUnbekannt(s.l, g.abv) : 0,
    ex: !!g.ex || istKurzer(s.label, basis.liter) };
}

/** Alle Größen von dem, was gebucht wurde, je fertig zum Buchen. Leer, wenn es nicht (mehr) auf der Karte steht. */
export function groessenVon(k: KartenDaten, b: Pick<Buchung, "getraenk_id" | "mischer_id">): Gewaehlt[] {
  const g = k.drinks.find((d) => d.id === b.getraenk_id);
  if (!g) return [];
  if (b.mischer_id === null) return g.sizes.map((s) => waehlen(k, g, s));
  const womit = k.drinks.find((d) => d.id === b.mischer_id) ?? null;
  return mischungMit(k, g, womit)?.sizes.map((s) => waehlen(k, g, s, womit)) ?? [];
}

// ------------------------------------------------------------------ Karte ändern

const slug = (s: string) => s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "x";

export function freieId(name: string, vergeben: string[]): string {
  let id = slug(name), i = 2;
  while (vergeben.includes(id)) id = `${slug(name)}-${i++}`;
  return id;
}

/** Den Preis für das Gewählte eintragen; gibt eine neue Karte zurück. */
export function preisMerken(k: KartenDaten, was: Gewaehlt, preisCent: number): KartenDaten {
  const neu = JSON.parse(JSON.stringify(k)) as KartenDaten;
  const g = neu.drinks.find((d) => d.id === was.getraenk_id);
  if (!g) return neu;
  const womit = was.mischer_id ? neu.drinks.find((d) => d.id === was.mischer_id) ?? null : null;
  const groessen = was.mischer_id === null ? g.sizes : mischungMit(neu, g, womit)?.sizes ?? [];
  for (const s of groessen) if (s.label === was.groesse) s.price = preisCent / 100;
  return neu;
}

const vonHand = ["eigene", "sonstiges"];
/** Gebuchtes bekommt einen Ort: Was es gekostet hat, kommt auf dessen Karte, wo noch kein Preis steht. Selbst Dazugeschriebenes
 * kommt mit. Gibt null zurück, wenn sich nichts ändert. */
export function preiseAusBuchungen(ziel: KartenDaten, quelle: KartenDaten, buchungen: Buchung[]): KartenDaten | null {
  let k = ziel;
  for (const b of [...buchungen].reverse()) {                // der letzte Preis zählt
    if (b.vom_haus) continue;
    if (!k.drinks.some((d) => d.id === b.getraenk_id)) {
      const g = quelle.drinks.find((d) => d.id === b.getraenk_id), kat = g && vonHand.includes(g.category) ? kategorie(quelle, g.category) : undefined;
      if (!g || !kat) continue;
      k = { ...k, categories: kategorie(k, kat.id) ? k.categories : [...k.categories, kat], drinks: [...k.drinks, { ...g, sizes: g.sizes.map((s) => ({ ...s, price: null })) }] };
    }
    if (groessenVon(k, b).some((g) => g.groesse === b.groesse && g.preis_cent === null)) k = preisMerken(k, b, b.preis_cent);
  }
  return k === ziel ? null : k;
}

/** Wie stark etwas ist, das nicht auf der Karte steht. `liter` gilt, wenn man keine lesbare Größe einträgt. */
export const ARTEN = [
  { id: "bier", name: "Wie Bier", abv: 4.8, liter: 0.5 }, { id: "wein", name: "Wie Wein", abv: 12.5, liter: 0.2 },
  { id: "schnaps", name: "Wie Schnaps", abv: 38, liter: 0.02 }, { id: "ohne", name: "Ohne Alkohol", abv: 0, liter: undefined },
  { id: "unbekannt", name: "Weiß nicht", abv: undefined, liter: undefined }, { id: "keins", name: "Kein Getränk", abv: 0, liter: undefined },
] as const;
export type ArtId = (typeof ARTEN)[number]["id"];

/** Etwas, das nicht auf der Karte steht, dazuschreiben. Gibt die neue Karte und das Gewählte zurück. */
export function dazuschreiben(k: KartenDaten, name: string, groesse: string, preisCent: number, art: ArtId): { karte: KartenDaten; was: Gewaehlt } {
  const karte = JSON.parse(JSON.stringify(k)) as KartenDaten;
  const a = ARTEN.find((x) => x.id === art)!;
  const [katId, katName] = art === "keins" ? ["sonstiges", "Sonstiges"] : ["eigene", "Eigene"];
  if (!karte.categories.some((c) => c.id === katId))
    karte.categories.push({ id: katId, name: katName, ...(art === "keins" ? { counts_as_drink: false } : {}) });
  const menge = literAus(groesse), l = menge && menge <= 50 ? menge : a.liter;       // „500 l“ ist ein Tippfehler oder ein Fass
  const s: Groesse = { label: groesse, price: preisCent / 100, ...(l && art !== "keins" ? { l } : {}) };
  const g: Getraenk = { id: freieId(name, karte.drinks.map((d) => d.id)), name, category: katId, sizes: [s],
    ...(a.abv === undefined ? {} : { abv: a.abv }) };
  karte.drinks.push(g);
  return { karte, was: waehlen(karte, g, s) };
}
