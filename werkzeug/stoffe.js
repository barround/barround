// Rechnet die Oberflächen für das Startbild: sechzehn Kacheln zu je 512 Punkten, vier nebeneinander. Je Kachel eine Farbe (mittleres Grau heißt
// „so lassen“), eine Höhe (hell = steht vor) und eine Rauheit (hell = stumpf). Alle Kacheln schließen nahtlos an sich selbst an. Alles ist gerechnet, kein Foto.
// Läuft im Browser, aufgerufen von stoffe.py. An der Reihenfolge hängen die Nummern im Zeichner (web/src/lib/umsehen/umsehen.ts, Abschnitt FEIN).
const N = 512;
const zufall = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n, klemm = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), weich = (a, b, x) => { const t = klemm((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Rauschen, das sich nach px mal py Feldern wiederholt; u und v von 0 bis 1. */
function rau(u, v, px, py, s) {
  const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), z = (m, n) => zufall(mod(m, px), mod(n, py), s);
  return (z(i, j) * (1 - p) + z(i + 1, j) * p) * (1 - q) + (z(i, j + 1) * (1 - p) + z(i + 1, j + 1) * p) * q;
}
const wolke = (u, v, px, py, s, n = 5) => { let r = 0, g = 0.5, m = 0; for (let k = 0; k < n; k++) { r += g * rau(u, v, px << k, py << k, s + k * 13); m += g; g *= 0.55; } return r / m; };
/** Nächster und zweitnächster Punkt eines zufälligen Rasters (Steine, Risse), Zufall je Punkt und der Weg dorthin. */
function zellen(u, v, n, s) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0, dx = 0, dy = 0;
  for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const m = mod(i + p, n), k = mod(j + q, n), ex = i + p + zufall(m, k, s) - x, ey = j + q + zufall(m, k, s + 5) - y, d = Math.hypot(ex, ey); if (d < a) { b = a; a = d; id = zufall(m, k, s + 9); dx = ex; dy = ey; } else if (d < b) b = d; }
  return [a, b, id, dx, dy];
}
/** Steine im Verband: Abstand zum Rand in Metern, Zufall je Stein und die Lage im Stein. */
function verband(u, v, breit, hoch, w, h, krumm) {
  const y = v * hoch, r = Math.floor(y), x = u * breit + (r % 2) * 0.5, i = Math.floor(x), fx = x - i, fy = y - r, id = zufall(mod(i, breit), r, 3), k = (wolke(u, v, 16, 16, 40, 4) - 0.5) * krumm;
  return { rand: Math.min(Math.min(fx, 1 - fx) * w, Math.min(fy, 1 - fy) * h) + k, id, id2: zufall(mod(i, breit), r, 8), fx, fy };
}
const grau = (f, r = 1, g = 1, b = 1) => [f * r, f * g, f * b];
// Jede Oberfläche gibt [Farbe, Höhe] zurück. 0,5 ist die Farbe, die das Modell selbst mitbringt.
const STOFFE = [
  // 0 Putz: Kellenspuren, feines Korn, zarte Risse und Wasserläufe
  (u, v) => { const k = wolke(u, v, 6, 6, 1), f = wolke(u, v, 70, 70, 2, 3), l = wolke(u, v, 26, 2, 5, 3), [a, b] = zellen(u + 0.03 * k, v, 5, 6), riss = 1 - weich(0, 0.012, b - a); return [grau(0.42 + 0.12 * k + 0.05 * f - 0.05 * weich(0.55, 0.8, l) - 0.1 * riss, 1, 0.995, 0.98), 0.5 + 0.35 * (k - 0.5) + 0.3 * (f - 0.5) - 0.35 * riss]; },
  // 1 Ziegel: 2 m breit und hoch, acht mal sechzehn Steine
  (u, v) => { const z = verband(u, v, 8, 16, 0.25, 0.125, 0.012), f = wolke(u, v, 40, 40, 11, 4), g = wolke(u, v, 5, 5, 12), st = weich(0.004, 0.014, z.rand), t = 0.3 + 0.3 * z.id + 0.12 * (f - 0.5) + 0.08 * (g - 0.5), dunkel = z.id2 > 0.86 ? 0.62 : 1, stein = [t * dunkel * (1.04 + 0.1 * z.id2), t * dunkel, t * dunkel * (0.97 - 0.08 * z.id2)], fuge = 0.56 + 0.14 * (f - 0.5) - 0.1 * g; return [stein.map((c, k) => c * st + fuge * [1.02, 1.25, 1.35][k] * (1 - st)), 0.18 + st * (0.55 + 0.16 * (z.id2 - 0.5)) + 0.22 * (f - 0.5) - (f < 0.33 ? 0.16 * st : 0)]; },
  // 2 Bretter, laufen waagrecht: acht je 1,6 m, mit Maserung, Ästen und Nägeln
  (u, v) => { const n = 8, y = v * n, i = Math.floor(y), fy = y - i, s = zufall(i, 0, 21), q = 0.35 * Math.sin(u * 6.2832 + s * 6) * 0.2, ast = zellen(u, v, 4, 30 + 0), nah = Math.exp(-ast[0] * ast[0] * 60) * (ast[2] > 0.86 ? 1 : 0), m = wolke(u + s, v + q * 0.02, 4, 90, 22 + i, 3), linie = 0.5 + 0.5 * Math.sin((fy * 26 + wolke(u, v, 5, 8, 25, 3) * 14 + nah * 16)), rand = weich(0.0, 0.07, Math.min(fy, 1 - fy)), ab = Math.abs(mod(u - zufall(i, 3, 27) + 0.5, 1) - 0.5) * 1.6, nagel = Math.max(1 - weich(0.002, 0.005, ab), Math.hypot(ab - 0.025, (Math.abs(fy - 0.5) - 0.25) * 0.2) < 0.005 ? 0.8 : 0); const t = (0.38 + 0.2 * s + 0.12 * (m - 0.5) + 0.07 * linie - 0.2 * nah) * (0.45 + 0.55 * rand) * (1 - 0.5 * nagel); return [grau(t, 1.03, 1, 0.95), 0.1 + 0.62 * rand + 0.12 * linie * rand + 0.2 * (m - 0.5) - 0.2 * nagel]; },
  // 3 Dachschiefer: 2 m breit, zehn Reihen; jede liegt unten auf der nächsten auf
  (u, v) => { const z = verband(u, v, 7, 10, 0.286, 0.2, 0.004), f = wolke(u, v, 22, 60, 31, 4), g = wolke(u, v, 4, 4, 33), unten = z.fy, fuge = weich(0.0, 0.012, Math.min(z.fx, 1 - z.fx) * 0.286), moos = weich(0.62, 0.78, wolke(u, v, 9, 9, 36)) * weich(0.5, 0, unten), t = (0.3 + 0.32 * z.id + 0.16 * (f - 0.5) + 0.1 * (g - 0.5)) * (0.5 + 0.5 * fuge) * (0.72 + 0.28 * weich(1, 0.86, unten)); return [[t * (0.98 + 0.12 * z.id2) * (1 - 0.25 * moos), t * (1 + 0.12 * moos), t * (1.02 - 0.1 * z.id2) * (1 - 0.45 * moos)], (0.92 - 0.62 * unten) * (0.35 + 0.65 * fuge) + 0.14 * (f - 0.5) + 0.06 * z.id2]; },
  // 4 Stroh: dichte Halme von oben nach unten
  (u, v) => { const a = wolke(u + 0.02 * wolke(u, v, 4, 4, 41), v, 120, 5, 42, 3), b = wolke(u, v, 60, 3, 45, 3), c = wolke(u, v, 5, 5, 47), t = 0.2 + 0.42 * a + 0.2 * b + 0.12 * (c - 0.5); return [grau(t, 1.04, 1, 0.9), 0.65 * a + 0.35 * b]; },
  // 5 Gehwegplatten: 1,8 m, drei mal vier, mit Fugen und Kaugummiflecken
  (u, v) => { const z = verband(u, v, 3, 4, 0.6, 0.45, 0.004), f = wolke(u, v, 80, 80, 51, 3), g = wolke(u, v, 5, 5, 53), st = weich(0.004, 0.016, z.rand), [a, , id] = zellen(u, v, 12, 55), fleck = id > 0.82 ? weich(0.2, 0.1, a) : 0, t = (0.4 + 0.12 * z.id + 0.14 * (f - 0.5) + 0.14 * (g - 0.5) - 0.12 * fleck) * (0.5 + 0.5 * st); return [grau(t), 0.2 + 0.5 * st + 0.2 * (f - 0.5) + 0.06 * (z.id2 - 0.5)]; },
  // 6 Asphalt: Körnung, ausgebesserte Stellen, Risse
  (u, v) => { const [a, , id] = zellen(u, v, 90, 61), k = weich(0.6, 0.15, a), g = wolke(u, v, 4, 4, 63), [c, d] = zellen(u + 0.05 * g, v + 0.05 * wolke(u, v, 7, 7, 64), 3, 65), riss = 1 - weich(0, 0.02, d - c); return [grau(0.4 + 0.16 * (id - 0.5) * k + 0.18 * (g - 0.5) - 0.16 * riss + 0.04), 0.35 + 0.35 * k * (0.5 + id * 0.5) - 0.3 * riss]; },
  // 7 Gras: Büschel aus vielen kurzen Halmen
  (u, v) => { let h = 0, t = 0; for (let k = 0; k < 3; k++) { const w = [0.35, -0.5, 1.2][k], c = Math.cos(w), s = Math.sin(w), q = rau(u, v, 9, 9, 71 + k), m = wolke(u, v, 46 + k * 9, 46 + k * 7, 73 + k * 5, 3), l = 0.5 + 0.5 * Math.sin((u * c + v * s) * 0 + m * 22 + q * 9); if (m + 0.2 * l > h) { h = m + 0.2 * l; t = l; } } const g = wolke(u, v, 5, 5, 78); return [[(0.28 + 0.3 * h + 0.1 * (t - 0.5) + 0.12 * (g - 0.5)) * (0.94 + 0.2 * g), 0.29 + 0.31 * h + 0.1 * (t - 0.5) + 0.1 * (g - 0.5), (0.26 + 0.24 * h) * 0.92], 0.8 * h]; },
  // 8 Kies und fester Weg
  (u, v) => { const [a, b, id] = zellen(u, v, 34, 81), k = weich(0.02, 0.3, b - a), g = wolke(u, v, 5, 5, 83), nah = weich(0.35, 0.65, wolke(u, v, 8, 8, 86)); return [grau((0.36 + 0.2 * id * nah + 0.12 * (g - 0.5)) * (0.72 + 0.28 * (k * nah + 1 - nah)) + 0.06, 1.01, 1, 0.97), 0.3 + 0.5 * k * nah * (0.6 + 0.4 * id) + 0.1 * g]; },
  // 9 Sand: flache, unterbrochene Wellen, Mulden und Korn
  (u, v) => { const g = wolke(u, v, 4, 4, 91), m = weich(0.4, 0.66, wolke(u, v, 6, 5, 95)), l = wolke(u, v, 9, 9, 97, 4), w = (0.5 + 0.5 * Math.sin((v * 11 + 0.35 * Math.sin(u * 6.2832) + g * 2.6) * 6.2832)) * m + (1 - m) * l, f = zufall(Math.floor(u * N), Math.floor(v * N), 93); return [grau(0.42 + 0.045 * w + 0.1 * (f - 0.5) + 0.1 * (g - 0.5), 1.01, 1, 0.98), 0.32 + 0.26 * w * (0.5 + 0.5 * m) + 0.16 * l + 0.08 * f]; },
  // 10 Haustein: große, behauene Blöcke
  (u, v) => { const z = verband(u, v, 3, 5, 0.6, 0.36, 0.02), f = wolke(u, v, 24, 24, 101, 5), st = weich(0.005, 0.035, z.rand), t = 0.36 + 0.18 * z.id + 0.2 * (f - 0.5); return [grau(t * st + 0.3 * (1 - st), 1.02, 1, 0.95), 0.12 + st * 0.5 + 0.4 * (f - 0.5) * st]; },
  // 11 Lack auf Holz: fast glatt, Pinselspuren, abgestoßene Kanten
  (u, v) => { const m = wolke(u, v, 90, 3, 111, 3), g = wolke(u, v, 4, 4, 113), ab = weich(0.8, 0.86, wolke(u, v, 20, 20, 116)); return [grau(0.44 + 0.08 * (m - 0.5) + 0.1 * (g - 0.5) + 0.06 * ab), 0.5 + 0.18 * (m - 0.5) - 0.12 * ab]; },
  // 12 Fels: gekippte Bruchflächen in drei Größen, wenige Klüfte, helle Kanten
  (u, v) => { const w1 = wolke(u, v, 4, 4, 121) - 0.5, w2 = wolke(u, v, 4, 4, 123) - 0.5, x = u + 0.16 * w1, y = v + 0.16 * w2, kante = (n, s, k) => { const [a, b, id, dx, dy] = zellen(x + k * (rau(u, v, 24, 24, s + 3) - 0.5), y + k * (rau(u, v, 24, 24, s + 4) - 0.5), n, s), r = id * 6.2832; return [0.5 + 0.55 * (Math.cos(r) * dx + Math.sin(r) * dy) + 0.3 * (id - 0.5), b - a]; }; const [g1, r1] = kante(3, 125, 0.03), [g2, r2] = kante(8, 127, 0.02), [g3] = kante(19, 129, 0.01), f = wolke(u, v, 40, 40, 122, 4), g = wolke(u, v, 5, 5, 124, 5); const kluft = (1 - weich(0, 0.07, r1)) * weich(0.42, 0.62, g) + 0.4 * (1 - weich(0, 0.08, r2)) * weich(0.5, 0.7, f), h = 0.5 + 0.6 * (g1 - 0.5) + 0.36 * (g2 - 0.5) + 0.2 * (g3 - 0.5) + 0.2 * (f - 0.5) + 0.25 * (g - 0.5) - 0.3 * kluft, t = 0.41 + 0.2 * (h - 0.5) + 0.2 * (f - 0.5) + 0.2 * (g - 0.5) - 0.16 * kluft; return [grau(t, 1.03, 1, 0.96), h]; },
  // 13 Rinde: Fasern mit den Blattnarben der Palme
  (u, v) => { const n = 9, y = v * n + 0.35 * (wolke(u, v, 5, 3, 141) - 0.5), fy = mod(y, 1), f = wolke(u, v, 60, 7, 143, 4), g = wolke(u, v, 4, 4, 145), r = weich(0, 0.12, fy) * (1 - 0.45 * fy); return [grau((0.22 + 0.24 * r + 0.26 * (f - 0.5) + 0.12 * (g - 0.5) + 0.06), 1.04, 1, 0.93), 0.15 + 0.5 * r + 0.35 * (f - 0.5) + 0.1]; },
  // 14 Tuch: Gewebe, weiche Falten und ausgeblichene Stellen
  (u, v) => { const g = wolke(u, v, 3, 2, 151, 3), k = wolke(u, v, 7, 5, 153, 3), web = 0.5 + 0.25 * (Math.sin(u * 128 * 6.2832) + Math.sin(v * 128 * 6.2832)), fl = wolke(u, v, 5, 5, 155); return [grau(0.42 + 0.05 * (web - 0.5) + 0.12 * (g - 0.5) + 0.09 * (fl - 0.5)), 0.5 + 0.75 * (g - 0.5) + 0.35 * (k - 0.5) + 0.05 * (web - 0.5)]; },
  // 15 Metall: gewalzt, mit Kratzern, Wasserläufen und matten Stellen
  (u, v) => { const f = wolke(u, v, 4, 110, 161, 3), g = wolke(u, v, 5, 5, 163), l = wolke(u, v, 30, 2, 165, 3), [a, b] = zellen(u + 0.4 * v, v, 6, 167), kr = 1 - weich(0, 0.006, b - a); return [grau(0.42 + 0.08 * (f - 0.5) + 0.16 * (g - 0.5) - 0.1 * weich(0.56, 0.78, l) + 0.05 * kr), 0.5 + 0.08 * (f - 0.5) + 0.14 * (g - 0.5) - 0.08 * kr]; },
];
// Rauheit je Kachel: Grundwert, Anteil der Höhe, Anteil der Helligkeit. 0 spiegelt, 1 ist stumpf.
const RAUHEIT = [[0.92, 0, 0], [0.84, -0.1, -0.3], [0.66, 0.1, -0.3], [0.5, -0.1, -0.9], [0.86, 0, 0], [0.7, -0.3, 0.4], [0.72, -0.5, 0], [0.85, 0, 0], [0.88, -0.2, 0], [0.95, 0, 0], [0.84, -0.2, 0], [0.34, -0.5, 0],
  [0.86, -0.1, 0], [0.9, 0, 0], [0.8, 0, 0], [0.42, -0.4, -0.5]];
function rechnen() {
  const farbe = document.createElement("canvas"), hoehe = document.createElement("canvas"), rauheit = document.createElement("canvas");
  for (const c of [farbe, hoehe, rauheit]) { c.width = N * 4; c.height = N * 4; }
  STOFFE.forEach((f, k) => {
    const a = new ImageData(N, N), b = new ImageData(N, N), d = new ImageData(N, N), [r0, rh, rf] = RAUHEIT[k];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, u = (x + 0.5) / N, v = (y + 0.5) / N, [c, h] = f(u, v), r = r0 + rh * (h - 0.5) + rf * (c[1] - 0.4) + 0.24 * (wolke(u, v, 7, 7, 131, 4) - 0.5);
      for (let q = 0; q < 3; q++) { a.data[i + q] = klemm(c[q]) * 255; b.data[i + q] = klemm(h) * 255; d.data[i + q] = klemm(r, 0.05) * 255; }
      a.data[i + 3] = b.data[i + 3] = d.data[i + 3] = 255;
    }
    [[farbe, a], [hoehe, b], [rauheit, d]].forEach(([c, bild]) => c.getContext("2d").putImageData(bild, (k % 4) * N, Math.floor(k / 4) * N));
  });
  return [farbe.toDataURL("image/webp", 0.82), hoehe.toDataURL("image/webp", 0.86), rauheit.toDataURL("image/webp", 0.7)];
}
