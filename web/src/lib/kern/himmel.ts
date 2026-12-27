// Sonne, Mond und Jahreszeit aus Zeitpunkt und Lage, ohne Netz. Dazu die Lage eines Orts: lesen, runden, in Worte fassen.
// Vereinfachte Bahnformeln, der Fehler liegt zwischen wenigen Minuten und rund zehn – für ein Bild genügt das.
// Winkel in Grad, Himmelsrichtung 0 = Norden, 90 = Osten. Zeitpunkte in Millisekunden seit 1970.

/** [Breite, Länge] in Grad, auf eine Stelle gerundet (rund 10 km). */
export type Lage = [number, number];
/** Wo etwas am Himmel steht: Höhe über dem Horizont und Himmelsrichtung. */
export interface AmHimmel { hoch: number; ri: number }

export const G = Math.PI / 180;
export const rund = (x: number): number => ((x % 360) + 360) % 360;
/** Ohne Angabe gilt die Mitte Deutschlands. */
export const MITTE: Lage = [51.2, 10.4];

const tageSeit2000 = (t: number) => t / 864e5 - 10957.5;

/** Ein Punkt der Ekliptik (Länge, Breite) am Himmel über einer Lage. */
function amHimmel(t: number, [breite, laenge]: Lage, lam: number, bet: number): AmHimmel {
  const e = 23.439 * G, la = lam * G, be = bet * G, f = breite * G;
  const ra = Math.atan2(Math.sin(la) * Math.cos(e) - Math.tan(be) * Math.sin(e), Math.cos(la));
  const de = Math.asin(Math.sin(be) * Math.cos(e) + Math.cos(be) * Math.sin(e) * Math.sin(la));
  return ausAequator(t, ra / G, de / G, laenge, f);
}
function ausAequator(t: number, ra: number, de: number, laenge: number, f: number): AmHimmel {
  const h = rund(280.4606 + 360.9856474 * tageSeit2000(t) + laenge - ra) * G, d = de * G;
  return {
    hoch: Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(h)) / G,
    ri: rund(180 + Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(d) * Math.cos(f)) / G),
  };
}
function sonnenLaenge(t: number): number {
  const d = tageSeit2000(t), m = (357.5291 + 0.98560028 * d) * G;
  return rund(280.4665 + 0.98564736 * d + 1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m));
}
function mondOrt(t: number): [number, number] {
  const d = tageSeit2000(t), m = (134.963 + 13.064993 * d) * G, f = (93.272 + 13.22935 * d) * G, e = (297.85 + 12.190749 * d) * G,
    s = (357.529 + 0.98560028 * d) * G, sin = Math.sin;
  return [rund(218.316 + 13.176396 * d + 6.289 * sin(m) + 1.274 * sin(2 * e - m) + 0.658 * sin(2 * e) + 0.214 * sin(2 * m) - 0.186 * sin(s) - 0.114 * sin(2 * f)),
    5.128 * sin(f) + 0.281 * sin(m + f) + 0.278 * sin(m - f) + 0.173 * sin(2 * e - f)];
}

export const sonne = (t: number, l: Lage): AmHimmel => amHimmel(t, l, sonnenLaenge(t), 0);
export function mond(t: number, l: Lage): AmHimmel {
  const o = amHimmel(t, l, ...mondOrt(t));
  o.hoch -= 0.95 * Math.cos(o.hoch * G);      // der Mond ist so nah, dass der eigene Standort zählt
  return o;
}
/** 0 Neumond, 0,25 zunehmender Halbmond, 0,5 Vollmond. */
export const mondAlter = (t: number): number => rund(mondOrt(t)[0] - sonnenLaenge(t)) / 360;
/** Ein Stern: Rektaszension in Stunden, Deklination in Grad (Stand 2000). */
export const sternOrt = (ra: number, de: number, t: number, [b, l]: Lage): AmHimmel => ausAequator(t, ra * 15, de, l, b * G);

/** Zwischenwert aus einer Reihe [Stelle, Wert]; vor dem Anfang und nach dem Ende bleibt er stehen. */
export function reihe(a: number, r: readonly (readonly [number, number])[]): number {
  if (a <= r[0][0]) return r[0][1];
  for (let n = 1; n < r.length; n++) if (a <= r[n][0]) {
    const x = r[n - 1], y = r[n];
    return x[1] + ((y[1] - x[1]) * (a - x[0])) / (y[0] - x[0]);
  }
  return r.at(-1)![1];
}

// ------------------------------------------------------------------ Jahreszeit

export interface Jahreszeit {
  n: "winter" | "fruehling" | "sommer" | "herbst";
  /** Tag im Jahr, im Süden um ein halbes Jahr versetzt, in den Tropen immer Hochsommer. */
  d: number;
  /** Leichter Farbton für die ganze Szene und wie matt sie ist. */
  ton: [number, number, number]; matt: number;
  /** Laub an den Bäumen, Blüte und wie weit es verfärbt ist, je 0 bis 1. */
  dicht: number; bluete: number; herbst: number;
  /** `suedlich`: unter dem 42. Breitengrad liegt von selbst kein Schnee. */
  sued: boolean; suedlich: boolean;
}

export function jahreszeit(t: number, l: Lage): Jahreszeit {
  const b = l[0], tag = new Date(t);
  const r = (Date.UTC(tag.getFullYear(), tag.getMonth(), tag.getDate()) - Date.UTC(tag.getFullYear(), 0, 1)) / 864e5;
  const d = Math.abs(b) < 23.5 ? 200 : b < 0 ? (r + 182.5) % 365 : r;
  const z = (...s: [number, number][]) => reihe(d, s);
  return {
    n: d < 59 || d >= 334 ? "winter" : d < 151 ? "fruehling" : d < 258 ? "sommer" : "herbst", d,
    ton: [z([0, .9], [52, .93], [95, 1], [150, 1.03], [200, 1.07], [245, 1.07], [285, 1.15], [318, 1.08], [345, .92], [365, .9]),
      z([0, .98], [52, 1], [95, 1.05], [150, 1.04], [200, 1.01], [245, 1], [285, .96], [318, .95], [345, .97], [365, .98]),
      z([0, 1.12], [52, 1.08], [95, 1.01], [150, .95], [200, .9], [245, .9], [285, .8], [318, .88], [345, 1.08], [365, 1.12])],
    matt: z([0, .22], [60, .12], [95, 0], [290, 0], [330, .16], [365, .22]),
    dicht: z([78, 0], [92, .45], [118, 1], [292, 1], [328, .12], [336, 0]),
    bluete: z([84, 0], [98, 1], [122, 1], [138, 0]), herbst: z([250, 0], [288, 1]), sued: b < 0, suedlich: Math.abs(b) < 42,
  };
}

// ------------------------------------------------------------------ Lage eines Orts

const zahl = (s: string) => Number(s.replace(",", "."));
/** Genauer als rund 10 km wird nichts gespeichert. */
export function lageRunden(b: number, l: number): Lage | null {
  return Math.abs(b) <= 90 && Math.abs(l) <= 180 ? [Math.round(b * 10) / 10 || 0, Math.round(l * 10) / 10 || 0] : null;
}
/** Die genaue Stelle aus Koordinaten oder dem Link einer Karte (Google Maps, OpenStreetMap). Kurzlinks tragen keine in sich. */
export function stelleLesen(text: string): [number, number] | null {
  const t = text.trim();
  const link = t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
    || t.match(/[?&](?:q|ll|query)=(-?\d+\.\d+)(?:,|%2C)\+?(-?\d+\.\d+)/i) || t.match(/mlat=(-?\d+\.\d+)&mlon=(-?\d+\.\d+)/)
    || t.match(/#map=[\d.]+\/(-?\d+\.\d+)\/(-?\d+\.\d+)/);
  const m = link || t.match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*(?:[;\s]|,\s)\s*(-?\d{1,3}(?:[.,]\d+)?)$/) || t.match(/^(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)$/);
  return m && lageRunden(zahl(m[1]), zahl(m[2])) ? [zahl(m[1]), zahl(m[2])] : null;
}
export const lageLesen = (text: string): Lage | null => { const s = stelleLesen(text); return s && lageRunden(...s); };
/** Street View und gedrehte Karten nennen im Link auch die Blickrichtung, z. B. 210.5h. */
export function richtungLesen(text: string): number | null {
  const h = /@[^/]*,(\d+(?:\.\d+)?)h[,/]/.exec(text);
  return h ? Math.round(Number(h[1])) % 360 : null;
}
export const RICHTUNGEN = ["Norden", "Nordosten", "Osten", "Südosten", "Süden", "Südwesten", "Westen", "Nordwesten"];
export const achtel = (r: number): number => Math.round(r / 45) % 8;
const grad = (x: number) => String(Math.abs(x)).replace(".", ",") + "°";
export const lageText = ([b, l]: Lage): string => `rund um ${grad(b)} ${b < 0 ? "Süd" : "Nord"}, ${grad(l)} ${l < 0 ? "West" : "Ost"}`;
export const richtungText = (r: number | null | undefined, l: Lage = MITTE): string =>
  r == null ? `${l[0] < 0 ? "Norden" : "Süden"}, von selbst` : RICHTUNGEN[achtel(r)];

/** Lage und Blickrichtung in einer Zeile; leer, wenn beides fehlt. */
export const bildText = (lage?: Lage, richtung?: number | null): string =>
  [lage && lageText(lage), richtung != null && "Blick nach " + RICHTUNGEN[achtel(richtung)]].filter(Boolean).join(", ");
