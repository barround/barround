import { describe, expect, it } from "vitest";
import { GRUPPEN, motivVon, MOTIVNAME } from "../src/lib/bild/motive";
import { ortsBild } from "../src/lib/bild/zeichnen";
import { jahreszeit, lageLesen, lageRunden, lageText, MITTE, mond, mondAlter, richtungLesen, richtungText, sonne, sternOrt, type Lage } from "../src/lib/kern/himmel";

const utc = (s: string) => Date.parse(s + "Z");
const NEUSEELAND: Lage = [-41.3, 174.8], BERLIN: Lage = [52.5, 13.4];

describe("Sonne und Mond", () => {
  /** Erster Zeitpunkt in Minuten nach Mitternacht (UTC), an dem die Sonne auf- (1) oder untergeht (-1) */
  const wechsel = (tag: string, l: Lage, auf: boolean) => {
    for (let m = 0; m < 1440; m++) {
      const t = utc(tag + "T00:00") + m * 6e4;
      if ((sonne(t, l).hoch < -0.833) === auf && (sonne(t + 6e4, l).hoch >= -0.833) === auf) return m;
    }
    return null;
  };
  it("geht in Berlin ungefähr zur richtigen Zeit auf und unter", () => {
    // 21. Juni: 4:43 bis 21:33 Sommerzeit, 21. Dezember: 8:15 bis 15:54 Winterzeit
    expect(Math.abs(wechsel("2026-06-21", BERLIN, true)! - (2 * 60 + 43))).toBeLessThan(8);
    expect(Math.abs(wechsel("2026-06-21", BERLIN, false)! - (19 * 60 + 33))).toBeLessThan(8);
    expect(Math.abs(wechsel("2026-12-21", BERLIN, true)! - (7 * 60 + 15))).toBeLessThan(8);
    expect(Math.abs(wechsel("2026-12-21", BERLIN, false)! - (14 * 60 + 54))).toBeLessThan(8);
  });
  it("steht mittags im Süden, südlich des Äquators im Norden", () => {
    expect(sonne(utc("2026-06-21T11:20"), MITTE).ri).toBeCloseTo(180, -1);
    const n = sonne(utc("2026-06-21T00:23"), NEUSEELAND).ri;
    expect(Math.min(n, 360 - n)).toBeLessThan(5);
  });
  it("bleibt im Norden im Sommer oben und im Winter unten", () => {
    for (let h = 0; h < 24; h++) {
      expect(sonne(utc("2026-06-21T00:00") + h * 36e5, [69.6, 18.9]).hoch).toBeGreaterThan(0);
      expect(sonne(utc("2026-12-21T00:00") + h * 36e5, [69.6, 18.9]).hoch).toBeLessThan(0);
    }
  });
  it("kennt Neumond und Vollmond", () => {
    // Totale Sonnenfinsternis am 12. August 2026: Neumond, Mond und Sonne stehen beieinander
    const t = utc("2026-08-12T17:37"), a = mondAlter(t);
    expect(Math.min(a, 1 - a)).toBeLessThan(0.01);
    expect(Math.abs(mond(t, [43.4, -4]).hoch - sonne(t, [43.4, -4]).hoch)).toBeLessThan(2);
    // Mondfinsternis am 28. August 2026: Vollmond
    expect(mondAlter(utc("2026-08-28T04:18"))).toBeCloseTo(0.5, 1);
  });
  it("stellt den Polarstern in den Norden, so hoch wie der Breitengrad", () => {
    const p = sternOrt(2.53, 89.264, utc("2026-12-27T21:00"), MITTE);
    expect(Math.abs(p.hoch - MITTE[0])).toBeLessThan(1);
    expect(Math.min(p.ri, 360 - p.ri)).toBeLessThan(2);
  });
});

describe("Jahreszeit", () => {
  const am = (tag: string, l: Lage) => jahreszeit(new Date(tag + "T12:00").getTime(), l).n;
  it("folgt dem Datum, im Süden um ein halbes Jahr versetzt", () => {
    expect([am("2026-01-10", MITTE), am("2026-04-20", MITTE), am("2026-07-20", MITTE), am("2026-10-20", MITTE)]).toEqual(["winter", "fruehling", "sommer", "herbst"]);
    expect([am("2026-01-20", NEUSEELAND), am("2026-07-20", NEUSEELAND)]).toEqual(["sommer", "winter"]);
    expect(am("2026-01-10", [1.3, 103.8])).toBe("sommer");
  });
});

describe("Lage eines Orts", () => {
  it("liest Koordinaten und Kartenlinks und rundet auf rund 10 km", () => {
    for (const t of ["52.5163, 13.3777", "52,5163 13,3777", "52.5163,13.3777", "52,5;13,4",
      "https://www.google.com/maps/place/Berlin/@52.5162746,13.3777041,13z/data=!3m1",
      "https://www.google.com/maps/@52.5163,13.3777,3a,75y,210.5h,90t/data=x", "https://maps.google.com/?q=52.5163,13.3777",
      "https://www.openstreetmap.org/#map=15/52.5163/13.3777", "https://www.openstreetmap.org/?mlat=52.5163&mlon=13.3777"]) expect(lageLesen(t), t).toEqual(BERLIN);
    // Im Link eines Orts zählt die Nadel, nicht der Ausschnitt
    expect(lageLesen("https://www.google.com/maps/place/X/@10.12,20.34,15z/data=!3d-33.8568!4d151.2153")).toEqual([-33.9, 151.2]);
  });
  it("nimmt nichts, was keine Lage ist", () => {
    for (const t of ["", "Berlin", "https://maps.app.goo.gl/AbCdEf", "91 9", "52,5 200", "52"]) expect(lageLesen(t), t).toBeNull();
    expect(lageRunden(NaN, 9)).toBeNull();
  });
  it("übernimmt die Blickrichtung aus Street View", () => {
    expect(richtungLesen("https://www.google.com/maps/@52.5163,13.3777,3a,75y,210.5h,90t/data=x")).toBe(211);
    expect(richtungLesen("https://www.google.com/maps/@52.5163,13.3777,13z")).toBeNull();
  });
  it("sagt Lage und Blickrichtung in Worten", () => {
    expect(lageText([-33.9, 18.4])).toBe("rund um 33,9° Süd, 18,4° Ost");
    expect(lageText([19.4, -99.1])).toBe("rund um 19,4° Nord, 99,1° West");
    expect([richtungText(null), richtungText(undefined, NEUSEELAND), richtungText(211), richtungText(350)])
      .toEqual(["Süden, von selbst", "Norden, von selbst", "Südwesten", "Norden"]);
  });
});

describe("Gezeichnete Orte", () => {
  it("zeichnet jedes Motiv zu jeder Tageszeit und Jahreszeit ohne Fehlstelle", () => {
    expect(GRUPPEN.map((g) => Object.keys(g.motive).length)).toEqual([3, 3, 3, 3, 3, 3]);
    for (const motiv of Object.keys(MOTIVNAME)) for (const tag of ["2026-01-15", "2026-04-20", "2026-07-15", "2026-10-20"]) for (const uhr of ["03:00", "12:00", "19:30"])
      for (const lage of [undefined, NEUSEELAND, [78.2, 15.6] as Lage]) {
        const b = ortsBild({ motiv, name: "Ort", lage }, new Date(`${tag}T${uhr}`).getTime(), true);
        expect(/NaN|undefined|Infinity/.exec(b)?.input.slice(0, 0) ?? "gut", `${motiv} ${tag} ${uhr}`).toBe("gut");
      }
  });
  it("ist zur gleichen Zeit gleich, und der Name steht nicht darin", () => {
    const t = new Date("2026-12-27T21:00").getTime(), ohneNr = (s: string) => s.replace(/b\d+(?=["\)])/g, "");
    const o = { motiv: "pub", name: "<script>Zum Test" };
    expect(ohneNr(ortsBild(o, t, false))).toBe(ohneNr(ortsBild(o, t, false)));
    expect(ortsBild(o, t, false)).not.toContain("Zum Test");
  });
  it("zeigt für ein unbekanntes Motiv die Eckkneipe", () => {
    expect([motivVon(undefined), motivVon("toString"), motivVon("kueste")]).toEqual(["kneipe", "kneipe", "kueste"]);
  });
});
