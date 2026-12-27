// Die Motive der Startseite: achtzehn erfundene Orte in sechs Gruppen. Gezeichnet werden sie in
// zeichnen.ts; fünf gibt es auch zum Umsehen in 3D (lib/umsehen).

export const GRUPPEN = [
  { name: "Bars", motive: { kneipe: "Eckkneipe", pub: "Pub", cocktail: "Cocktailbar" } },
  { name: "Draußen", motive: { biergarten: "Biergarten", strandbar: "Strandbar", volksfest: "Volksfest" } },
  { name: "Festivals", motive: { festival: "Große Bühne", zelt: "Festivalzelt", waldbuehne: "Waldbühne" } },
  { name: "Häuser", motive: { garten: "Haus mit Garten", fachwerk: "Fachwerkhaus", fabrik: "Alte Fabrik" } },
  { name: "Stadt", motive: { skyline: "Skyline", dach: "Dachterrasse", neon: "Neonstraße" } },
  { name: "Landschaft", motive: { weinberg: "Weinberge", bergsee: "Bergsee", kueste: "Küste" } },
];
export const MOTIVNAME: Record<string, string> = Object.assign({}, ...GRUPPEN.map((g) => g.motive));

/** Ein Ort ohne Motiv oder mit einem, das es nicht mehr gibt, zeigt die Eckkneipe. */
export const motivVon = (m?: string): string => (m && Object.hasOwn(MOTIVNAME, m) ? m : "kneipe");
const RUNDUM = ["pub", "kueste", "strandbar", "festival", "bergsee"];
export const kannUmsehen = (m?: string): boolean => RUNDUM.includes(motivVon(m));
