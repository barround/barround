// Kleinigkeiten für die Anzeige: wo ein Text umbrechen darf.

/** Zahl und Einheit bleiben in einer Zeile: „0,5 l“, „2 cl“. */
export const fest = (t: string): string => t.replace(/(\d) (?=(?:l|cl|ml|kg|€|‰)(?![a-zäöü]))/g, "$1\u00a0");

const FUGE = /(schorle|schnaps|likör|wein|wasser|saft|nektar|bier|weizen|brezel|strudel|meister|limonade|energy|drink)/gi;
/** Lange zusammengesetzte Namen brechen an der Wortfuge, nie mitten im Wort. */
export const fuge = (t: string): string => t.replace(/(\p{L})\/(?=\p{L})/gu, "$1/\u200b")
  .replace(/[a-zäöüßé]{10,}/gi, (w) => w.replace(FUGE, (m, _g, ort: number) => (ort > 2 ? "\u00ad" + m : m)));

/** Eine neue Kennung. `crypto.randomUUID` gibt es nur mit https; beim Ausprobieren übers Heimnetz fehlt es. */
export function kennung(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}
