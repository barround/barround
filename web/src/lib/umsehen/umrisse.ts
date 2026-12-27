// Was rund um den eigenen Ort steht, wenn man sich unter „Umsehen“ umdreht: zwei Reihen Umrisse und dahinter Hügel. Von unten gesehen verdeckt
// der Horizont die Welt dahinter, mehr braucht es nicht. Alles in Grad: Richtung neben dem Motiv (0 bis 360) und Höhe über dem Horizont.
import { zufall as z } from "../bild/farben";

export type Punkt = [richtung: number, hoehe: number];
/** `flaechen` füllt man, `linien` zieht man nach, `lichter` leuchten abends: Mitte, Breite, Höhe. */
export interface Reihe { flaechen: Punkt[][]; linien: Punkt[][]; lichter: [number, number, number, number][] }
export interface Umrisse { huegel: Punkt[][]; reihen: Reihe[]; wasser: boolean }

type Form = (o: Reihe, w: number, g: number, s: number) => void;
const FORMEN = {
  haus(o, w, g, s) {
    const b = g * (1.15 + z(s) * 0.7), h = g * (0.55 + z(s + 1) * 0.3), f = g * (0.38 + z(s + 2) * 0.16), l = w - b / 2, r = w + b / 2;
    o.flaechen.push(z(s + 3) < 0.45
      ? [[l, 0], [l, h], [l - 0.3, h - 0.2], [w, h + f * 1.25], [r + 0.3, h - 0.2], [r, h], [r, 0]]
      : [[l, 0], [l, h], [l - 0.4, h - 0.1], [w - b * 0.36, h + f], [w + b * 0.36, h + f], [r + 0.4, h - 0.1], [r, h], [r, 0]]);
    const k = w + (z(s + 4) - 0.5) * b * 0.45, n = Math.max(2, Math.round(b / 2.4));
    o.flaechen.push([[k - 0.35, h + f * 0.3], [k - 0.35, h + f * 1.35], [k + 0.35, h + f * 1.35], [k + 0.35, h + f * 0.3]]);
    for (let i = 0; i < n; i++) for (const y of [0.2, 0.62]) if (z(s + i * 7 + y * 90) < 0.3) o.lichter.push([l + (b * (i + 0.5)) / n, h * y + 0.2, 0.8, 1.05]);
  },
  baum(o, w, g, s) {
    const b = g * (0.75 + z(s) * 0.35);
    o.flaechen.push([[w - 0.22, 0], [w - 0.16, g * 0.5], [w + 0.16, g * 0.5], [w + 0.22, 0]]);
    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) / 1.5, r = b * (0.3 + 0.1 * z(s + k)), x = w + u * b * 0.27, y = g * (0.62 + 0.12 * (1 - Math.abs(u)) + 0.06 * z(s + k + 9));
      o.flaechen.push(Array.from({ length: 12 }, (_, i): Punkt => { const a = (i / 6) * Math.PI, q = r * (0.9 + 0.2 * z(s + k * 13 + i)); return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86]; }));
    }
  },
  tanne(o, w, g) {
    const b = g * 0.42, p: Punkt[] = [[w - b / 2, g * 0.1]];
    for (let k = 1; k < 5; k++) { const u = k / 5; p.push([w - (b / 2) * (1 - u) * 0.72, g * (0.08 + u * 0.92)], [w - (b / 2) * (1 - u) * 0.98, g * (0.03 + u * 0.92)]); }
    o.flaechen.push([[w - 0.15, 0], [w - 0.15, g * 0.12], [w + 0.15, g * 0.12], [w + 0.15, 0]], [...p, [w, g], ...[...p].reverse().map(([x, y]): Punkt => [2 * w - x, y])]);
  },
  turm(o, w, g, s) {
    const b = g * (0.3 + z(s) * 0.28) + 1.6, art = z(s + 1), l = w - b / 2, r = w + b / 2;
    o.flaechen.push(art < 0.35 ? [[l, 0], [l, g * 0.8], [w - b / 4, g * 0.8], [w - b / 4, g], [w + b / 4, g], [w + b / 4, g * 0.8], [r, g * 0.8], [r, 0]] : [[l, 0], [l, g], [r, g], [r, 0]]);
    if (art > 0.8) o.flaechen.push([[w - 0.1, g], [w, g * 1.22], [w + 0.1, g]]);
    for (let x = l + 0.7; x < r - 0.5; x += 1.15) for (let y = 1.6; y < g * 0.76; y += 1.35) if (z(s + x * 31 + y * 17) < 0.24) o.lichter.push([x, y, 0.5, 0.62]);
  },
  zelt(o, w, g, s) {
    const b = g * 1.7, spitzen = z(s) < 0.5 ? 1 : 2, l = b / spitzen / 2, p: Punkt[] = [[w - b / 2, 0], [w - b / 2, g * 0.34]];
    for (let k = 0; k < spitzen; k++) {
      const x = w - b / 2 + (b * (k + 0.5)) / spitzen;
      p.push([x - l * 0.5, g * 0.5], [x - l * 0.16, g * 0.78], [x, g], [x + l * 0.16, g * 0.78], [x + l * 0.5, g * 0.5], [x + l, g * 0.34]);
      o.flaechen.push([[x - 0.07, g * 0.95], [x - 0.07, g * 1.2], [x + 0.9, g * 1.13], [x + 0.07, g * 1.05]]);
    }
    o.flaechen.push([...p, [w + b / 2, 0]]);
    for (let k = 0; k < 5; k++) o.lichter.push([w - b / 2 + (b * (k + 0.5)) / 5, g * 0.32, 0.24, 0.24]);
  },
  rad(o, w, g) {
    const m = g * 0.56, r = g * 0.44, an = (a: number): Punkt => [w + Math.cos(a) * r, m + Math.sin(a) * r];
    o.linien.push(Array.from({ length: 33 }, (_, k) => an((k / 16) * Math.PI)), [[w - g * 0.2, 0], [w, m], [w + g * 0.2, 0]]);
    for (let k = 0; k < 8; k++) o.linien.push([[w, m], an((k / 4) * Math.PI)]);
    for (let k = 0; k < 16; k++) { const [x, y] = an((k / 8) * Math.PI); o.flaechen.push([[x - 0.32, y - 0.6], [x - 0.32, y + 0.1], [x + 0.32, y + 0.1], [x + 0.32, y - 0.6]]); o.lichter.push([x, y + 0.12, 0.26, 0.26]); }
  },
  palme(o, w, g, s) {
    const n = (z(s) - 0.5) * g * 0.3, x = w + n, y = g * 0.86;
    o.flaechen.push([[w - 0.25, 0], [w + n * 0.4 - 0.18, g * 0.5], [x - 0.12, y], [x + 0.12, y], [w + n * 0.4 + 0.2, g * 0.5], [w + 0.28, 0]]);
    for (let k = 0; k < 7; k++) {
      const a = -0.5 + k * 0.69, l = g * (0.3 + 0.06 * z(s + k)), c = Math.cos(a), q = Math.sin(a), oben: Punkt[] = [], unten: Punkt[] = [];
      for (let i = 0; i <= 6; i++) {
        const u = i / 6, X = x + c * l * u, Y = y + q * l * 0.4 * u + l * (0.5 * u - 0.85 * u * u);
        oben.push([X, Y]); unten.unshift([X - c * l * 0.03, Y - l * (i % 2 ? 0.15 : 0.05) * Math.sin(Math.PI * Math.min(1, 0.15 + u))]);
      }
      o.flaechen.push([...oben, ...unten]);
    }
  },
  schlot(o, w, g) { o.flaechen.push([[w - 0.75, 0], [w - 0.45, g], [w + 0.45, g], [w + 0.75, 0]]); },
  halle(o, w, g, s) {
    const b = g * 2, l = w - b / 2, p: Punkt[] = [[l, 0], [l, g * 0.6]];
    for (let k = 0; k < 4; k++) p.push([l + (b * k) / 4, g], [l + (b * (k + 1)) / 4, g * 0.6]);
    o.flaechen.push([...p, [w + b / 2, 0]]);
    for (let k = 0; k < 7; k++) if (z(s + k) < 0.4) o.lichter.push([l + (b * (k + 0.5)) / 7, g * 0.3, 1, 0.9]);
  },
  boot(o, w, g) {
    o.flaechen.push([[w - g * 0.35, -0.9], [w - g * 0.45, -0.55], [w + g * 0.45, -0.55], [w + g * 0.3, -1]], [[w - 0.05, -0.4], [w - 0.05, g], [w + g * 0.4, -0.2]], [[w - 0.15, -0.2], [w - 0.15, g * 0.85], [w - g * 0.3, -0.2]]);
  },
} satisfies Record<string, Form>;
type Name = keyof typeof FORMEN;

/** Je Umgebung die Hügel (Höhe, Wellenlänge, zackig) und zwei Reihen: hinten viele kleine, vorn wenige große (Formen, Höhe von, bis, Abstand). */
interface Umgebung { huegel: [number, number, boolean?]; wasser?: boolean; reihen: [Name[], number, number, number][] }
const UMGEBUNGEN = {
  dorf: { huegel: [4.5, 26], reihen: [[["baum", "haus", "baum"], 4.5, 7, 5.5], [["baum", "haus", "baum", "haus"], 8, 13, 13]] },
  haeuser: { huegel: [3, 30], reihen: [[["haus"], 6, 9, 7], [["haus", "haus", "baum"], 10, 16, 14.5]] },
  stadt: { huegel: [2, 40], reihen: [[["turm"], 9, 20, 5], [["turm", "turm", "haus"], 8, 15, 13]] },
  laub: { huegel: [4, 28], reihen: [[["baum"], 5, 8, 4.4], [["baum"], 10, 17, 12]] },
  tannen: { huegel: [5, 24], reihen: [[["tanne"], 8, 13, 3], [["tanne"], 13, 22, 7.5]] },
  fest: { huegel: [4, 30], reihen: [[["zelt", "baum", "zelt"], 4, 7, 8], [["zelt", "rad", "baum", "zelt"], 8, 14, 21]] },
  werk: { huegel: [3, 34], reihen: [[["halle", "haus"], 5, 8, 11], [["schlot", "halle", "baum"], 9, 17, 17]] },
  huegel: { huegel: [7, 34], reihen: [[["baum", "haus", "baum"], 2.6, 4, 12], [["baum"], 5, 9, 21]] },
  berge: { huegel: [11, 19, true], reihen: [[["tanne"], 5, 8, 3], [["tanne"], 9, 15, 9.5]] },
  strand: { huegel: [2.4, 40], wasser: true, reihen: [[["palme"], 6, 10, 17], [["palme"], 12, 18, 27]] },
  meer: { huegel: [1.6, 60], wasser: true, reihen: [[["boot"], 2, 3.4, 47]] },
} satisfies Record<string, Umgebung>;
/** Welche Umgebung zu welchem Motiv gehört. */
export const RUNDUM: Record<string, keyof typeof UMGEBUNGEN> = {
  kneipe: "haeuser", pub: "dorf", cocktail: "stadt", biergarten: "laub", strandbar: "strand", volksfest: "fest", festival: "fest", zelt: "fest", waldbuehne: "tannen",
  garten: "dorf", fachwerk: "haeuser", fabrik: "werk", skyline: "stadt", dach: "stadt", neon: "stadt", weinberg: "huegel", bergsee: "berge", kueste: "meer",
};

/** Höhe eines Hügelzugs in einer Richtung; `zug` ist nach der Richtung geordnet und reicht von 0 bis 360. */
export function hoeheBei(zug: Punkt[], richtung: number): number {
  const r = ((richtung % 360) + 360) % 360, i = Math.max(1, zug.findIndex((p) => p[0] >= r)), [a, b] = [zug[i - 1], zug[i]];
  return a[1] + ((b[1] - a[1]) * (r - a[0])) / (b[0] - a[0] || 1);
}
/** Alle Flächen laufen gleich herum, sonst heben sie sich dort auf, wo sie übereinanderliegen. */
const gleichHerum = (p: Punkt[]) => (p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - c * b; }, 0) < 0 ? p.reverse() : p);

/** Immer dieselben Umrisse für dasselbe Motiv. `rand`: So weit neben der Mitte reicht das Bild des Motivs, dort steht nichts. */
export function umrisse(motiv: string, rand: number): Umrisse {
  const u: Umgebung = UMGEBUNGEN[RUNDUM[motiv] ?? "haeuser"], saat = [...motiv].reduce((a, c) => (a * 31 % 977) + c.charCodeAt(0), 7), [hoch, welle, zackig] = u.huegel;
  const huegel = [1, 0.55].map((anteil, k) => {
    const n = zackig ? 2 * Math.round(1080 / welle) : 180;
    return Array.from({ length: n + 1 }, (_, i): Punkt => {
      const w = (360 * i) / n, b = (w * Math.PI) / 180;
      return [w, hoch * anteil * (zackig ? (0.45 + 0.7 * z(saat + (i % n) + k * 99)) * (i % 2 ? 1 : 0.55) : 0.62 + 0.24 * Math.sin(b * Math.round(360 / welle) + saat + k) + 0.16 * Math.sin(b * Math.round(700 / welle) + k * 2 + saat))];
    });
  });
  const reihen = u.reihen.map(([formen, von, bis, abstand], k) => {
    const o: Reihe = { flaechen: [], linien: [], lichter: [] }, weit = 360 - 2 * rand, n = Math.round(weit / abstand);
    for (let i = 0; i < n; i++) {
      const s = saat + k * 300 + i * 11, w = rand + (weit * (i + 0.5 + (z(s + 5) - 0.5) * 0.6)) / n, neben = Math.min(w - rand, 360 - rand - w);
      if (z(s + 6) < (k ? 0.18 : 0.04)) continue;
      FORMEN[formen[Math.floor(z(s + 7) * formen.length)]](o, w, (von + (bis - von) * z(s + 8)) * Math.min(1, 0.62 + 0.047 * neben), s);
    }
    o.flaechen = o.flaechen.map(gleichHerum);
    return o;
  });
  return { huegel, reihen, wasser: !!u.wasser };
}
