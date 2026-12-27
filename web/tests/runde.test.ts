import { describe, expect, it } from "vitest";
import { auffrischen, ausBuchungen, benennen, dazu, LEER, mehr, meinsIst, ohneNamen, tablettAnzahl, tablettSumme, verteilen, weniger, type Bepreist, type Tablett } from "../src/lib/kern/runde";
import { balkenMonate, dauerText, lieblinge, nachOrten, rekorde, rueck, summeVon, vergleich, weiter, wofuer } from "../src/lib/kern/rueckblick";
import type { Abend, Buchung, KartenDaten } from "../src/lib/kern/typen";
import { anzahl, bekannteNamen, fuerWen, gruppen, kosten } from "../src/lib/kern/zahlen";

const was = (name: string, preis_cent: number, x: Partial<Bepreist> = {}): Bepreist => ({ getraenk_id: name.toLowerCase(), mischer_id: null, name, kategorie: "Bier",
  groesse: "0,5 l", liter: 0.5, alkohol_g: 19, preis_cent, zaehlt: true, ex: false, ...x });
const HELL = was("Helles", 400), RADLER = was("Radler", 380), BREZEL = was("Brezel", 150, { zaehlt: false, kategorie: "Essen" });
const auf = (...l: Bepreist[]): Tablett => l.reduce(dazu, LEER);
const gebucht = (t: Tablett, x: Partial<Buchung> = {}): Buchung[] => verteilen(t).map((v, i) => ({ ...v.was, id: `b${i}`, abend_id: "a", ort_id: "o", fuer: v.fuer,
  runde: "r1", vom_haus: false, bezahlt: false, zeit: "2026-12-26T20:00:00.000Z", angelegt: "2026-12-26T20:00:00.000Z", ...x }));

describe("Runde", () => {
  it("vier Helle und ein Radler sind fünf Tipps, das erste ist meins", () => {
    const t = auf(HELL, HELL, RADLER, HELL, HELL);
    expect([t.posten.map((p) => p.anzahl), tablettAnzahl(t), tablettSumme(t), t.ich]).toEqual([[4, 1], 5, 1980, 0]);
    const l = gebucht(t);
    expect([anzahl(l), kosten(l)]).toEqual([1, 1980]);       // zählt für mich einmal, bezahlt habe ich alles
    expect(fuerWen(l)).toBe("für die Runde");
    expect(bekannteNamen(l)).toEqual([]);
  });
  it("Essen ist nie von selbst mein Getränk", () => { expect(auf(BREZEL, HELL).ich).toBe(-1); });
  it("jeder bekommt nur eins; ist nichts mehr frei, kommt eins dazu", () => {
    let t = benennen(auf(HELL, HELL, RADLER), 0, "Bea");
    expect(ohneNamen(t, 0)).toBe(0);
    t = benennen(t, 0, "Tom");
    expect([t.posten[0].anzahl, t.posten[0].namen]).toEqual([3, ["Bea", "Tom"]]);
    t = benennen(t, 1, "Bea");
    expect(t.posten.map((p) => p.namen)).toEqual([["Tom"], ["Bea"]]);
  });
  it("beim Wegnehmen geht zuerst, was niemandem gehört, zuletzt meins", () => {
    let t = benennen(auf(HELL, HELL, HELL), 0, "Bea");
    t = weniger(t, 0); expect([t.posten[0].namen, t.ich]).toEqual([["Bea"], 0]);
    t = weniger(t, 0); expect([t.posten[0].namen, t.ich]).toEqual([[], 0]);
    t = weniger(t, 0); expect(t).toEqual(LEER);
    expect(weniger(meinsIst(auf(HELL, RADLER), 1), 0).ich).toBe(0);
  });
  it("mehr als zwanzig geht nicht", () => {
    const t = auf(...Array(25).fill(HELL));
    expect([tablettAnzahl(t), mehr(t, 0) === t, tablettAnzahl(benennen(benennen(t, 0, "Bea"), 0, "Tom"))]).toEqual([20, true, 20]);
  });
  it("„Nochmal“ bringt dieselbe Runde mit denselben Leuten, zu den Preisen von jetzt", () => {
    const t = benennen(auf(HELL, HELL, HELL, RADLER), 1, "Bea"), wieder = ausBuchungen(gebucht(t));
    expect(verteilen(wieder).map((v) => v.was.name + v.fuer).sort()).toEqual(verteilen(t).map((v) => v.was.name + v.fuer).sort());
    const karte: KartenDaten = { version: 2, currency: "EUR", categories: [{ id: "bier", name: "Bier" }], mix_tiers: {},
      drinks: [{ id: "helles", name: "Helles", category: "bier", sizes: [{ label: "0,5 l", l: 0.5, price: 4.5 }] }] };
    expect(auffrischen(wieder, karte).posten.map((p) => p.was.preis_cent).sort()).toEqual([380, 450]);
  });
  it("auf dem Zettel steht eine Runde je Sorte zusammen, einzeln Ausgegebenes je Person", () => {
    const t = benennen(benennen(auf(HELL, HELL, HELL, HELL), 0, "Bea"), 0, "Tom"), l = gebucht(t).filter((b) => b.fuer);
    expect(gruppen(l).map((g) => [g.alle.length, fuerWen(g.alle)])).toEqual([[3, "für Bea, Tom und 1 weitere"]]);
    expect(gruppen(l.map((b) => ({ ...b, runde: undefined })))).toHaveLength(3);
  });
});

describe("Rückblick", () => {
  const um = (tag: string, uhr = "20:00") => new Date(`${tag}T${uhr}:00`).toISOString();
  const r = (tag: string, l: Partial<Buchung>[], x: Partial<Abend> = {}) => {
    const buchungen = l.map((b, i): Buchung => ({ ...HELL, id: tag + i, abend_id: tag, ort_id: "o1", fuer: "", vom_haus: false, bezahlt: false, zeit: um(tag), angelegt: um(tag), ...b }));
    return rueck({ id: tag, beginn: um(tag), ende: um(tag, "23:00"), ort_id: "o1", notiz: "", trinkgeld: {}, trinkgeld_fest: {}, geaendert: um(tag), ...x }, buchungen);
  };
  const alle = [r("2026-12-20", [{}, { zeit: um("2026-12-20", "22:30") }], { trinkgeld: { o1: 100 } }), r("2026-12-05", [{ preis_cent: 1500, ort_id: "o2", kategorie: "Wein", name: "Rotwein" }]),
    r("2026-11-28", [{ preis_cent: 5000 }]), r("2026-11-10", [{ preis_cent: 600, fuer: "Bea" }])];
  const dezember = alle.slice(0, 2);

  it("blättert über die Jahresgrenze", () => { expect([weiter("2026-12", 1), weiter("2026-01", -1), weiter("2026", -1)]).toEqual(["2027-01", "2025-12", "2025"]); });
  it("ein laufender Monat wird nur bis zum selben Tag verglichen", () => {
    expect(vergleich(alle, "2026-12", "2026-12-26")).toBe("18 € mehr als bis 26. November");   // 24 € gegen 6 €
    expect(vergleich(alle, "2026-12", "2027-01-03")).toContain("weniger als im November");      // vorbei: gegen den ganzen Monat
    expect(vergleich(alle, "2026-11", "2026-12-26")).toBe("");
    expect(vergleich(alle, "2026", "2026-12-26")).toBe("");
  });
  it("ein kürzerer Vormonat heißt bis zu seinem letzten Tag", () => { expect(vergleich(alle, "2026-12", "2026-12-31")).toContain("bis 30. November"); });
  it("die Balken beginnen beim ersten Abend", () => {
    expect(balkenMonate("2026-12", "2026-11", "2026-12-26")).toEqual(["2026-11", "2026-12"]);
    expect(balkenMonate("2026-06", "2020-01", "2026-12-26").at(-1)).toBe("2026-06");
    expect(balkenMonate("2026", "2026-11", "2026-12-26")).toHaveLength(12);
  });
  it("„Wofür“ ergibt genau die Summe, auch mit Übrigem, Trinkgeld und dem, was andere bekamen", () => {
    const viele = [...alle, r("2026-12-06", ["a", "b", "c", "d", "e", "f"].map((k, i) => ({ kategorie: k, preis_cent: 111 * (i + 1) })))];
    const w = wofuer(viele);
    expect(w.reduce((s, x) => s + x.summe, 0)).toBe(summeVon(viele));
    expect(w.slice(-3).map((x) => x.name)).toEqual(["Übriges", "Für andere", "Trinkgeld"]);
  });
  it("Orte, Lieblingsgetränke und Rekorde", () => {
    expect(nachOrten(dezember).map((o) => [o.ort, o.summe])).toEqual([["o2", 1500], ["o1", 900]]);
    expect(lieblinge(alle).map((x) => [x.name, x.anzahl])).toEqual([["Helles", 3], ["Rotwein", 1]]);
    expect(lieblinge(alle)[0].abende.map((a) => a.anzahl)).toEqual([2, 1]);
    const rek = rekorde(dezember)!;
    expect([rek.teuerster.tag, rek.laengster?.tag]).toEqual(["2026-12-05", "2026-12-20"]);
    expect(rekorde(dezember.slice(1))).toBeNull();
    expect([dauerText(150), dauerText(60), dauerText(5)]).toEqual(["2 h 30 min", "1 h", "5 min"]);
  });
});
