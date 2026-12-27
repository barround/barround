import { describe, expect, it } from "vitest";
import { MOTIVNAME } from "../src/lib/bild/motive";
import { RUNDUM, hoeheBei, umrisse, type Punkt } from "../src/lib/umsehen/umrisse";

const RAND = 25;
const flaeche = (p: Punkt[]) => p.reduce((s, [a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return s + a * d - c * b; }, 0);

describe("Umrisse rund um den eigenen Ort", () => {
  it("jedes Motiv hat eine Umgebung", () => { expect(Object.keys(RUNDUM).sort()).toEqual(Object.keys(MOTIVNAME).sort()); });
  it.each(Object.keys(MOTIVNAME))("%s: ringsum steht etwas, nur nicht vor dem Motiv", (motiv) => {
    const { huegel, reihen, wasser } = umrisse(motiv, RAND);
    for (const o of reihen) for (const p of [...o.flaechen, ...o.linien]) {
      const mitte = (Math.min(...p.map((x) => x[0])) + Math.max(...p.map((x) => x[0]))) / 2;
      expect(mitte, motiv).toBeGreaterThan(RAND - 6);
      expect(mitte, motiv).toBeLessThan(360 - RAND + 6);
    }
    // Auf dem Wasser sind nur ein paar Boote oder Palmen
    expect(reihen.flatMap((o) => o.flaechen).length).toBeGreaterThan(wasser ? 2 : 8);
    // Verschieden herum gezeichnete Flächen löschen sich gegenseitig aus, wo sie übereinanderliegen
    for (const o of reihen) for (const p of o.flaechen) expect(flaeche(p)).toBeGreaterThanOrEqual(0);
    // Der Hügelzug schließt sich: links von Norden steht dasselbe wie rechts davon
    for (const zug of huegel) {
      expect([zug[0][0], zug.at(-1)![0]]).toEqual([0, 360]);
      expect(hoeheBei(zug, 0)).toBeCloseTo(hoeheBei(zug, 359.999), 1);
      for (let w = -30; w < 400; w += 7) expect(hoeheBei(zug, w)).toBeGreaterThan(0);
    }
  });
  it("beim nächsten Öffnen sieht es genauso aus", () => { expect(umrisse("pub", RAND)).toEqual(umrisse("pub", RAND)); });
});
