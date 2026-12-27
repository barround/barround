// Promille-Schätzung nach Widmark – nur auf dem Gerät. Gewicht und Geschlecht verlassen es nie.
//
// Kurz: Ein Getränk
// wird über eine geschätzte Trinkdauer getrunken und geht in den Magen. Wie schnell es von dort in den Darm kommt, hängt
// an Menge und Alkoholgehalt, vom Darm ins Blut sind es sechs Minuten Halbwertszeit. Verteilung r = 0,68 (Männer) bzw.
// 0,55 (Frauen). Der Abbau ist die Mitte der üblichen Spanne (0,1 bis 0,2 ‰ je Stunde): Die Schätzung kann darum zu
// hoch und zu niedrig liegen, nach Kurzen liegt sie eher zu niedrig. Kein Alkoholtest.

export interface PromilleProfil { gewicht: number; geschlecht: "m" | "w" }
/** `alkohol_g`: 0 ist alkoholfrei, null ist unbekannt. */
export interface Trunk { zeit: string; alkohol_g: number | null; liter: number | null; ex: boolean }
/** `mindestens`: Bei einem Getränk fehlt der Alkoholgehalt, der wahre Wert liegt also höher. Wann man wieder bei null
 * ist, rechnet die App absichtlich nicht aus. */
export interface Schaetzung { jetzt: number; spitze: number; spitzeUm: number | null; mindestens: boolean;
  kurve: { t: number; v: number }[] }

const DICHTE = 0.789;              // g/ml, Ethanol
const SCHRITT = 30_000;            // 30 Sekunden
const ABBAU = 0.15 / 120;          // ‰ je Schritt
const TEMPO_MITTE = 17.5, TEMPO_TIEF = 0.55;

/** Wie lange man an einem Getränk trinkt (Minuten). */
export function trinkdauerMin(liter: number | null, ex: boolean): number {
  if (ex) return 1;
  if (!liter) return 15;
  if (liter <= 0.1) return 3;
  if (liter <= 0.3) return 15;
  if (liter <= 0.5) return 25;
  return 40;
}

/** Am schnellsten geht es bei 17,5 % durch den Magen; Schwächeres und Hochprozentiges bremst. */
function tempo(volProzent: number | null): number {
  if (volProzent == null || volProzent <= 5 || volProzent > 40) return 1;
  if (volProzent <= TEMPO_MITTE) return 1 + ((volProzent - 5) / (TEMPO_MITTE - 5)) * (TEMPO_TIEF - 1);
  return TEMPO_TIEF + ((volProzent - TEMPO_MITTE) / (40 - TEMPO_MITTE)) * (1 - TEMPO_TIEF);
}

/** Halbwertszeit der Magenentleerung: nach Menge (3 min bei 2 cl, 9 min bei 0,3 l, 15 min bei 1 l) mal Tempo. */
export function magenHalbwertszeitMin(liter: number | null, alkoholG: number): number {
  if (!liter) return 9;
  const menge = liter <= 0.05 ? 3 : liter <= 0.3 ? 3 + ((liter - 0.05) / 0.25) * 6 : 9 + Math.min(1, (liter - 0.3) / 0.7) * 6;
  return menge * tempo((alkoholG / (liter * 1000 * DICHTE)) * 100);
}

const gross = (d: { l: number | null; ex: boolean }) => !d.ex && (d.l == null || d.l > 0.1);

export function schaetzen(trunks: Trunk[], profil: PromilleProfil, jetzt = Date.now()): Schaetzung {
  const r = profil.geschlecht === "w" ? 0.55 : 0.68;
  const W = profil.gewicht;
  const mindestens = trunks.some((x) => x.alkohol_g == null);
  const d = trunks.filter((x) => (x.alkohol_g ?? 0) > 0)
    .map((x) => ({ t: new Date(x.zeit).getTime(), g: x.alkohol_g as number, l: x.liter, ex: x.ex, dauer: 0, abMagen: 0 }))
    .sort((a, b) => a.t - b.t);
  if (!d.length || !(W > 0)) return { jetzt: 0, spitze: 0, spitzeUm: null, mindestens, kurve: [] };
  // Trinkdauer, gekürzt durch das nächste Getränk – ein großes nur durch das nächste große
  d.forEach((x, i) => {
    const naechstes = d.slice(i + 1).find((y) => !gross(x) || gross(y));
    const platz = naechstes ? (naechstes.t - x.t) / 60_000 : Infinity;
    x.dauer = Math.max(1, Math.min(trinkdauerMin(x.l, x.ex), platz)) * 60_000;
    x.abMagen = 1 - Math.pow(0.5, SCHRITT / (magenHalbwertszeitMin(x.l, x.g) * 60_000));
  });
  const abDarm = 1 - Math.pow(0.5, SCHRITT / (6 * 60_000));
  const start = d[0].t;
  const letztesEnde = Math.max(...d.map((x) => x.t + x.dauer));
  const magen = d.map(() => 0);
  let darm = 0, bac = 0, aktuell = 0;
  const kurve: { t: number; v: number }[] = [];
  for (let t = start; t <= Math.max(jetzt, letztesEnde) + 24 * 3600_000; t += SCHRITT) {
    d.forEach((x, j) => { if (t >= x.t && t < x.t + x.dauer) magen[j] += x.g * (SCHRITT / x.dauer); });
    let geleert = 0;
    d.forEach((x, j) => { const ab = magen[j] * x.abMagen; magen[j] -= ab; geleert += ab; });
    darm += geleert;
    const rueber = darm * abDarm;
    darm -= rueber;
    bac = Math.max(0, bac + rueber / (r * W) - (bac > 0 ? ABBAU : 0));
    kurve.push({ t, v: bac });
    if (t <= jetzt) aktuell = bac;
    if (t > jetzt && t > letztesEnde && bac <= 0.001) break;
  }
  const hoch = kurve.reduce((a, p) => (p.v > a.v ? p : a), kurve[0]);
  return { jetzt: aktuell, spitze: hoch.v, spitzeUm: hoch.t, mindestens, kurve };
}

/** Der Wert zu einem Zeitpunkt; vor dem ersten Getränk und nach dem Ende der Kurve 0. */
export function wertUm(kurve: { t: number; v: number }[], t: number): number {
  if (!kurve.length || t <= kurve[0].t) return 0;
  return kurve[Math.ceil((t - kurve[0].t) / SCHRITT)]?.v ?? 0;
}

/** Nie „0,0 ‰“: Das liest sich wie „darf fahren“ und ist kurz nach dem ersten Schluck auch falsch. */
export const promilleText = (v: number, mindestens: boolean): string => v < 0.05 ? (mindestens ? "mehr als 0\u00a0‰" : "unter 0,1\u00a0‰")
  : `${mindestens ? "mindestens " : ""}${v.toFixed(1).replace(".", ",")}\u00a0‰`;
