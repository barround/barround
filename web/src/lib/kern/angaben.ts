// Allergene und Zusatzstoffe eines Getränks. Die App zeigt nur, was jemand eingetragen hat, und rät nichts aus dem Namen.
// Drei Zustände, die nie gleich aussehen dürfen: eine Liste, „keine“ (geprüft) und „Keine Angabe“.

import type { Getraenk } from "./typen";

export type Angabe = [kennung: string, name: string];

export const ALLERGENE: Angabe[] = [["gluten", "Gluten"], ["krebstiere", "Krebstiere"], ["eier", "Eier"], ["fisch", "Fisch"], ["erdnuesse", "Erdnüsse"],
  ["soja", "Soja"], ["milch", "Milch"], ["schalenfruechte", "Schalenfrüchte"], ["sellerie", "Sellerie"], ["senf", "Senf"], ["sesam", "Sesam"],
  ["sulfite", "Sulfite"], ["lupinen", "Lupinen"], ["weichtiere", "Weichtiere"]];
export const ZUSATZSTOFFE: Angabe[] = [["farbstoff", "Farbstoff"], ["konservierungsstoff", "Konservierungsstoff"], ["antioxidationsmittel", "Antioxidationsmittel"],
  ["geschmacksverstaerker", "Geschmacksverstärker"], ["geschwefelt", "Geschwefelt"], ["phosphat", "Phosphat"], ["suessungsmittel", "Süßungsmittel"],
  ["phenylalanin", "Phenylalaninquelle"], ["koffein", "Koffein"], ["chinin", "Chinin"]];

export type AngabenFeld = "allergene" | "zusatzstoffe";
export const LISTEN: Record<AngabenFeld, Angabe[]> = { allergene: ALLERGENE, zusatzstoffe: ZUSATZSTOFFE };

/** Eine unbekannte Kennung aus einer Datei steht mit ihrem Text da, statt still zu verschwinden. */
export function angabeText(g: Getraenk, feld: AngabenFeld): string {
  const l = g[feld];
  if (!l) return "Keine Angabe";
  return l.length ? l.map((x) => LISTEN[feld].find(([k]) => k === x)?.[1] ?? x).join(", ") : "keine";
}

/** Beides in einer Zeile, für die Karte im Änderungsmodus und für Änderungslisten. */
export function angabenText(g: Getraenk): string {
  if (g.allergene && g.zusatzstoffe && !g.allergene.length && !g.zusatzstoffe.length) return "geprüft, nichts enthalten";
  return (["allergene", "zusatzstoffe"] as const).filter((f) => g[f]?.length).map((f) => angabeText(g, f)).join(", ") || "Keine Angabe";
}

/** Ein Häkchen setzen oder nehmen. Nimmt man das letzte, heißt es wieder „Keine Angabe“, außer die Karte ist geprüft. */
export function angabeUmschalten(g: Getraenk, feld: AngabenFeld, kennung: string, geprueft: boolean): void {
  const da = g[feld] ?? [], reihe = LISTEN[feld].map(([k]) => k), stelle = (k: string) => (reihe.indexOf(k) + 99) % 99;
  const neu = da.includes(kennung) ? da.filter((x) => x !== kennung) : [...da, kennung].sort((a, b) => stelle(a) - stelle(b));
  if (neu.length || geprueft) g[feld] = neu; else delete g[feld];
}

/** „Geprüft, sonst nichts enthalten“: Was nicht angehakt ist, ist wirklich nicht drin. */
export function geprueftSetzen(g: Getraenk, an: boolean): void {
  for (const f of ["allergene", "zusatzstoffe"] as const) if (an) g[f] ??= []; else if (!g[f]?.length) delete g[f];
}
