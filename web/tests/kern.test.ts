import { describe, expect, it } from "vitest";
import { alkoholGramm, dazuschreiben, groessenVon, karteAm, karteFuer, karteOhneOrt, literAus, mischer, mischungAb, mischungMit, preisMerken, preiseAusBuchungen, suchen, waehlen } from "../src/lib/kern/karte";
import { kartePruefen } from "../src/lib/kern/kartendatei";
import { magenHalbwertszeitMin, promilleText, schaetzen, wertUm } from "../src/lib/kern/promille";
import { STANDARDKARTE, ZUM_ANFANGEN } from "../src/lib/kern/standardkarte";
import { fest, fuge } from "../src/lib/kern/text";
import type { Abend, Buchung, Kartenfassung, KartenDaten } from "../src/lib/kern/typen";
import { abendSumme, anzahl, ausgegeben, bekannteNamen, endetUm, favoriten, gruppen, kosten, massgeblich, orteDesAbends, trinkgeldStufen, verlaufsZeilen } from "../src/lib/kern/zahlen";
import { betragLesen, cent, euro, euroKurz, montag, ms, tagVon, umTage, zeitAm } from "../src/lib/kern/zeit";

const KARTE: KartenDaten = {
  version: 2, currency: "EUR",
  categories: [{ id: "bier", name: "Bier" }, { id: "schnaps", name: "Schnaps" },
    { id: "alkfrei", name: "Alkoholfrei", mixer: true }, { id: "snacks", name: "Snacks", counts_as_drink: false }],
  drinks: [
    { id: "pils", name: "Pils", category: "bier", abv: 5, sizes: [{ label: "0,3 l", l: 0.3, price: 2.4 }, { label: "0,5 l", l: 0.5, price: 3.6 }] },
    { id: "wodka", name: "Wodka", category: "schnaps", abv: 40, tier: "k1", sizes: [{ label: "2 cl", l: 0.02, price: 2.8 }] },
    { id: "cola", name: "Afri-Cola", category: "alkfrei", sizes: [{ label: "0,3 l", l: 0.3, price: 2.5 }] },
    { id: "redbull", name: "Red Bull", category: "alkfrei", sizes: [{ label: "0,25 l", l: 0.25, price: 3.5 }] },
    { id: "bock", name: "Bockbier", category: "bier", abv: 7, hidden: true, sizes: [{ label: "0,33 l", l: 0.33, price: 3 }] },
    { id: "chips", name: "Chips", category: "snacks", sizes: [{ label: "", price: 1.5 }] },
  ],
  mix_tiers: { k1: { name: "2,80er", mixes: [
    { id: "mische", name: "mit Mischgetränk", sizes: [{ label: "0,4 l", l: 0.4, price: 9.9, spirit_cl: 8 }] },
    { id: "rb", name: "mit Red Bull", match: "Red Bull", sizes: [{ label: "0,4 l", l: 0.4, price: 11.5, spirit_cl: 8 }] }] } },
};

/** Ein Zeitpunkt in der Ortszeit des Geräts; so gelten die Tests in jeder Zeitzone. */
const um = (tag: string, uhr: string): string => new Date(`${tag}T${uhr}:00`).toISOString();
const abend = (id: string, beginn: string, x: Partial<Abend> = {}): Abend =>
  ({ id, ort_id: "o1", beginn, ende: null, notiz: "", trinkgeld: {}, trinkgeld_fest: {}, geaendert: beginn, ...x });
const buchung = (id: string, abendId: string, zeit: string, x: Partial<Buchung> = {}): Buchung => ({
  id, abend_id: abendId, ort_id: "o1", getraenk_id: "pils", mischer_id: null, name: "Pils", kategorie: "Bier", groesse: "0,5 l", liter: 0.5,
  alkohol_g: 19.7, preis_cent: 360, zaehlt: true, ex: false, fuer: "", vom_haus: false, bezahlt: false, zeit, angelegt: zeit, ...x });
const jeAbend = (...l: Buchung[]) => { const m = new Map<string, Buchung[]>(); for (const b of l) m.set(b.abend_id, [...(m.get(b.abend_id) ?? []), b]); return m; };

describe("Karte", () => {
  const f = (id: string, ab: string): Kartenfassung => ({ id, ort_id: "o1", gueltig_ab: ab, gespeichert: ab, bezeichnung: "", daten: { ...KARTE, currency: id } });
  const fassungen = [f("a", "2025-01-01"), f("b", "2026-03-01"), f("c", "2026-12-01")];

  it("nimmt die Fassung, die am Tag galt", () => {
    expect(karteAm(fassungen, "o1", "2026-06-01")?.id).toBe("b");
    expect(karteAm(fassungen, "o1")?.id).toBe("c");
    expect(karteAm(fassungen, "o2")).toBeNull();
  });

  it("vor der ersten Fassung gilt die älteste, ohne Karte die Standardkarte", () => {
    expect(karteFuer(fassungen, "o1", "2020-01-01").currency).toBe("a");
    expect(karteFuer(fassungen, "o2")).toBe(STANDARDKARTE);
  });

  it("findet Mischungen nach Suchwort, die übrigen ohne", () => {
    const [, wodka, cola, redbull] = KARTE.drinks;
    expect(mischungMit(KARTE, wodka, redbull)?.id).toBe("rb");
    expect(mischungMit(KARTE, wodka, cola)?.id).toBe("mische");
    expect(mischungMit(KARTE, wodka, null)?.id).toBe("mische");
  });

  it("rechnet Preis und Alkohol einer Mischung aus dem Schnaps-Anteil", () => {
    const [, wodka, , redbull] = KARTE.drinks;
    const w = waehlen(KARTE, wodka, mischungMit(KARTE, wodka, redbull)!.sizes[0], redbull);
    expect(w).toMatchObject({ name: "Wodka mit Red Bull", kategorie: "Schnaps", preis_cent: 1150, mischer_id: "redbull", liter: 0.4, ex: false });
    expect(w.alkohol_g).toBe(alkoholGramm(0.08, 40));
    expect(waehlen(KARTE, wodka, mischungMit(KARTE, wodka, null)!.sizes[0], null)).toMatchObject({ name: "Wodka gemischt", mischer_id: "" });
  });

  it("Kurze gehen auf einmal, Snacks sind kein Getränk, unbekannt ist nicht null", () => {
    expect(waehlen(KARTE, KARTE.drinks[1], KARTE.drinks[1].sizes[0]).ex).toBe(true);
    expect(waehlen(KARTE, KARTE.drinks[0], KARTE.drinks[0].sizes[0]).ex).toBe(false);
    expect(waehlen(KARTE, KARTE.drinks[5], KARTE.drinks[5].sizes[0])).toMatchObject({ zaehlt: false, alkohol_g: 0 });
    expect(waehlen(KARTE, KARTE.drinks[2], KARTE.drinks[2].sizes[0]).alkohol_g).toBeNull();
  });

  it("merkt sich einen Preis, ohne die alte Karte anzufassen", () => {
    const helles = STANDARDKARTE.drinks[0], was = waehlen(STANDARDKARTE, helles, helles.sizes[1]);
    expect(was.preis_cent).toBeNull();
    const neu = preisMerken(STANDARDKARTE, was, 450);
    expect(groessenVon(neu, was).map((g) => g.preis_cent)).toEqual([null, 450, null]);
    expect(STANDARDKARTE.drinks[0].sizes[1].price).toBeNull();
  });

  it("schreibt dazu, was nicht auf der Karte steht", () => {
    const bock = dazuschreiben(KARTE, "Bockbier", "0,3 l", 350, "bier");
    expect(bock.was).toMatchObject({ getraenk_id: "bockbier", kategorie: "Eigene", groesse: "0,3 l", liter: 0.3, preis_cent: 350, zaehlt: true });
    expect(bock.was.alkohol_g).toBeCloseTo(11.4, 1);
    expect(dazuschreiben(bock.karte, "Bockbier", "", 350, "unbekannt").was).toMatchObject({ getraenk_id: "bockbier-2", alkohol_g: null });
    expect(dazuschreiben(KARTE, "Eintritt", "", 800, "keins").was).toMatchObject({ kategorie: "Sonstiges", zaehlt: false, alkohol_g: 0 });
    expect(dazuschreiben(KARTE, "Tee", "", 300, "ohne").was).toMatchObject({ zaehlt: true, alkohol_g: 0 });
    expect(KARTE.drinks).toHaveLength(6);
  });

  it("ohne Ort gilt ein Preis nur an seinem Tag", () => {
    const helles = STANDARDKARTE.drinks[0], was = waehlen(STANDARDKARTE, helles, helles.sizes[1]);
    const bock = dazuschreiben(preisMerken(STANDARDKARTE, was, 450), "Bockbier", "0,3 l", 350, "bier");
    const f = [{ id: "k", ort_id: "", gueltig_ab: "2026-11-20", gespeichert: "2026-11-20T20:00:00.000Z", bezeichnung: "", daten: bock.karte }];
    const preis = (tag: string) => groessenVon(karteOhneOrt(f, tag), was)[1].preis_cent;
    expect([preis("2026-11-20"), preis("2026-11-21"), preis("2026-11-19")]).toEqual([450, null, null]);
    expect(groessenVon(karteOhneOrt(f, "2026-11-21"), bock.was).map((g) => g.preis_cent)).toEqual([null]);   // Dazugeschriebenes bleibt
    expect(bock.karte.drinks[0].sizes[1].price).toBe(4.5);
    expect(karteOhneOrt([], "2026-11-21")).toBe(STANDARDKARTE);
  });

  it("bekommt „Ohne Ort“ einen Namen, kommen die Preise mit, wo noch keiner steht", () => {
    const helles = STANDARDKARTE.drinks[0], wodka = STANDARDKARTE.drinks.find((d) => d.id === "wodka")!, energy = STANDARDKARTE.drinks.find((d) => d.id === "energydrink")!;
    const bock = dazuschreiben(STANDARDKARTE, "Bockbier", "0,3 l", 350, "bier");
    const b = (was: object, preis_cent: number, mehr = {}) => ({ ...was, preis_cent, vom_haus: false, ...mehr }) as Buchung;
    const h = waehlen(STANDARDKARTE, helles, helles.sizes[1]), klein = waehlen(STANDARDKARTE, helles, helles.sizes[0]);
    const we = waehlen(STANDARDKARTE, wodka, mischungMit(STANDARDKARTE, wodka, energy)!.sizes[0], energy);
    const k = preiseAusBuchungen(STANDARDKARTE, bock.karte, [b(h, 400), b(h, 420), b(klein, 0, { vom_haus: true }), b(we, 850), b(bock.was, 350)])!;
    expect(groessenVon(k, h).map((g) => g.preis_cent)).toEqual([null, 420, null]);
    expect(groessenVon(k, we)[0].preis_cent).toBe(850);
    expect(waehlen(k, wodka, mischungMit(k, wodka, null)!.sizes[0], null).preis_cent).toBeNull();            // nur mit Energy
    expect([k.drinks.at(-1)!.name, k.drinks.at(-1)!.sizes[0].price, k.categories.at(-1)!.name]).toEqual(["Bockbier", 3.5, "Eigene"]);
    expect(kartePruefen(JSON.parse(JSON.stringify(k)))).toEqual(k);
    // Ein bekannter Preis bleibt, und was die Karte des Orts nicht führt, drängt sich nicht dazu
    expect(preiseAusBuchungen(k, bock.karte, [b(h, 999)])).toBeNull();
    expect(preiseAusBuchungen(KARTE, STANDARDKARTE, [b(we, 850)])?.drinks.length ?? KARTE.drinks.length).toBe(KARTE.drinks.length);
  });

  it("die Standardkarte ist in Ordnung: gültig, plausibel, jeder Schnaps mit eigenen Mischpreisen", () => {
    expect(kartePruefen(JSON.parse(JSON.stringify(STANDARDKARTE)))).toEqual(STANDARDKARTE);
    const wodka = STANDARDKARTE.drinks.find((d) => d.id === "wodka")!, cola = STANDARDKARTE.drinks.find((d) => d.id === "cola")!;
    const gemischt = waehlen(STANDARDKARTE, wodka, mischungMit(STANDARDKARTE, wodka, cola)!.sizes[0], cola);
    expect(gemischt).toMatchObject({ name: "Wodka mit Cola", liter: 0.3, preis_cent: null });
    const nachher = preisMerken(STANDARDKARTE, gemischt, 700), whisky = nachher.drinks.find((d) => d.id === "whisky")!;
    expect(mischungAb(nachher, whisky)).toBeNull();
    for (const g of STANDARDKARTE.drinks) for (const s of g.sizes) expect(literAus(s.label), g.name).toBeCloseTo(s.l!, 5);
    // Ein Longdrink hat so viel Alkohol wie sein übliches Rezept, 10 bis 20 g
    for (const g of STANDARDKARTE.drinks.filter((d) => d.category === "longdrinks")) { const a = alkoholGramm(g.sizes[0].l, g.abv); expect(a > 10 && a < 20, g.name).toBe(true); }
    expect(mischer(STANDARDKARTE).some((d) => ["Kaffee", "Alkoholfreies Helles"].includes(d.name))).toBe(false);
  });

  it("die Standardkarte hat keine Preise und kennt, was „Zum Anfangen“ dasteht", () => {
    expect(STANDARDKARTE.drinks.flatMap((d) => d.sizes).every((s) => s.price === null)).toBe(true);
    for (const [id, groesse] of ZUM_ANFANGEN)
      expect(STANDARDKARTE.drinks.find((d) => d.id === id)?.sizes.some((s) => s.label === groesse), id).toBe(true);
  });

  it("Suche übergeht, was nicht mehr auf der Karte steht, Umlaute egal; Größen werden zu Litern", () => {
    expect(suchen(KARTE, "bock")).toEqual([]);                 // nicht mehr auf der Karte
    expect(suchen(STANDARDKARTE, "krauter").map((d) => d.id)).toEqual(["kraeuterschnaps"]);
    expect(["0,5 l", "2 cl", "200 ml", "Stück"].map(literAus)).toEqual([0.5, 0.02, 0.2, null]);
  });
});

describe("Zeit und Geld", () => {
  it("vor 8 Uhr ist noch gestern", () => {
    expect(tagVon(um("2026-11-27", "02:00"))).toBe("2026-11-26");
    expect(tagVon(um("2026-11-27", "07:59"))).toBe("2026-11-26");
    expect(tagVon(um("2026-11-27", "08:00"))).toBe("2026-11-27");
  });

  it("eine Uhrzeit vor 8 gehört zur Nacht danach", () => {
    expect(zeitAm("2026-11-26", "20:15")).toBe(um("2026-11-26", "20:15"));
    expect(zeitAm("2026-11-26", "01:30")).toBe(um("2026-11-27", "01:30"));
    expect(zeitAm("2026-11-26", "")).toBeNull();
  });

  it("die Woche beginnt am Montag, Tage verschieben behält die Uhrzeit auch über die Zeitumstellung", () => {
    expect(montag("2026-12-27")).toBe("2026-12-21");
    expect(montag("2026-12-21")).toBe("2026-12-21");
    expect(umTage(um("2026-10-24", "20:00"), 1)).toBe(um("2026-10-25", "20:00"));
  });

  it("liest Beträge und schreibt sie auf Deutsch", () => {
    expect(["4,5", "4.50", "4", "3,60 €", "", "abc", "-1", "1,234"].map(betragLesen)).toEqual([450, 450, 400, 360, null, null, null, null]);
    expect([euro(1234), euroKurz(3000), cent(2.8) + cent(0.1)]).toEqual(["12,34\u00a0€", "30\u00a0€", 290]);
  });
});

describe("Zahlen", () => {
  const T = "2026-11-26";
  const b = [
    buchung("b1", "a", um(T, "19:10")), buchung("b2", "a", um(T, "19:40")),
    buchung("b3", "a", um(T, "20:00"), { fuer: "Bea", preis_cent: 500 }),
    buchung("b4", "a", um(T, "20:10"), { vom_haus: true, preis_cent: 0 }),
    buchung("b5", "a", um(T, "21:00"), { ort_id: "o2", name: "Brezel", groesse: "", zaehlt: false, alkohol_g: 0, preis_cent: 150 }),
  ];
  const a = abend("a", um(T, "19:10"), { ort_id: "o2", trinkgeld: { o1: 100, o2: 0, o3: 50 } });

  it("Getränke für den, der trinkt; Ausgaben für das, was ich bezahlt habe", () => {
    expect(anzahl(b)).toBe(3);
    expect(kosten(b)).toBe(1370);
    expect(abendSumme(a, b)).toBe(1520);
  });

  it("die Orte stehen in der Reihenfolge des Abends, auch einer nur mit Trinkgeld", () => {
    expect(orteDesAbends(a, b)).toEqual(["o1", "o2", "o3"]);
    expect(orteDesAbends(abend("x", um(T, "19:00")), [])).toEqual(["o1"]);
  });

  it("Gleiches zum gleichen Preis ist eine Zeile; im Verlauf zählt dazu die Minute", () => {
    expect(gruppen(b).map((g) => g.alle.length)).toEqual([2, 1, 1, 1]);
    const zwei = [b[0], { ...b[0], id: "x", zeit: um(T, "19:10").replace("00.000", "40.000") }, b[1]];
    expect(verlaufsZeilen(zwei).map((g) => g.alle.map((y) => y.id))).toEqual([["b2"], ["x", "b1"]]);
  });

  it("ein Abend endet nach vier Stunden Ruhe, spätestens um 8 Uhr", () => {
    expect(endetUm(abend("x", um(T, "19:00"), { geaendert: um(T, "22:00") }))).toBe(ms(um("2026-11-27", "02:00")));
    expect(endetUm(abend("x", um(T, "19:00"), { geaendert: um("2026-11-27", "06:00") }))).toBe(ms(um("2026-11-27", "08:00")));
  });

  it("ein Abend zählt ganz zu dem Tag, an dem er begonnen hat; die Woche geht über den Monatswechsel", () => {
    const abende = [abend("nacht", um("2026-11-30", "23:00")), abend("sonntag", um("2026-11-29", "20:00")), abend("heute", um("2026-12-02", "18:00"))];
    const je = jeAbend(buchung("1", "nacht", um("2026-11-30", "23:00"), { preis_cent: 100 }), buchung("2", "nacht", um("2026-12-01", "02:00"), { preis_cent: 10 }),
      buchung("3", "sonntag", um("2026-11-29", "20:00"), { preis_cent: 1000 }), buchung("4", "heute", um("2026-12-02", "18:00"), { preis_cent: 1 }));
    expect(ausgegeben(abende, je, "2026-12-02")).toEqual({ tag: 1, woche: 111, monat: 1 });
  });

  it("es gilt das Budget mit dem kleinsten Rest, auch wenn es überschritten ist", () => {
    expect(massgeblich({ tag: 0, woche: 0, monat: 0 }, { tag: 5, woche: 5, monat: 5 })).toBeNull();
    expect(massgeblich({ tag: 3000, woche: 0, monat: 10000 }, { tag: 1000, woche: 1000, monat: 9500 })).toMatchObject({ art: "monat", rest: 500, knapp: true });
    expect(massgeblich({ tag: 3000, woche: 5000, monat: 0 }, { tag: 1000, woche: 6000, monat: 0 })).toMatchObject({ art: "woche", rest: -1000, knapp: false, anteil: 0 });
    expect(massgeblich({ tag: 3000, woche: 0, monat: 0 }, { tag: 2100, woche: 0, monat: 0 })).toMatchObject({ rest: 900, knapp: false });
  });

  it("Trinkgeld: plus 10 und 15 %, ab ,30 und ,80 aufgerundet", () => {
    expect(trinkgeldStufen(1370).map((s) => s.betrag)).toEqual([1500, 1550]);
    expect(trinkgeldStufen(1180).map((s) => s.betrag)).toEqual([1300, 1350]);
    expect(trinkgeldStufen(360)).toEqual([{ betrag: 400, text: "10 bis 15 %" }]);
    expect(trinkgeldStufen(100)).toEqual([]);
  });

  it("Favoriten je Ort aus 90 Tagen, Mischung ohne Größe, ohne das für andere", () => {
    const mix = { getraenk_id: "wodka", mischer_id: "cola", name: "Wodka mit Cola" };
    const l = [...b, buchung("m1", "a", um(T, "22:00"), { ...mix, groesse: "0,4 l" }), buchung("m2", "a", um(T, "22:10"), { ...mix, groesse: "0,3 l" }),
      buchung("m3", "a", um(T, "22:20"), { ...mix, groesse: "0,3 l" }), buchung("m4", "a", um(T, "22:30"), { ...mix, groesse: "0,3 l" }),
      buchung("alt", "z", um("2026-07-01", "20:00"), { getraenk_id: "cola" })];
    expect(favoriten(l, "o1", ms(um(T, "23:00")))).toEqual([{ getraenk_id: "wodka", groesse: "", mischer_id: "cola", anzahl: 4 },
      { getraenk_id: "pils", groesse: "0,5 l", mischer_id: null, anzahl: 3 }]);
  });

  it("Namen, zuletzt genannte zuerst", () => {
    expect(bekannteNamen([buchung("1", "a", um(T, "19:00"), { fuer: "Bea" }), buchung("2", "a", um(T, "20:00"), { fuer: "Tom" }), buchung("3", "a", um(T, "21:00"), { fuer: "Bea" })]))
      .toEqual(["Bea", "Tom"]);
  });
});

describe("Text", () => {
  it("Zahl und Einheit bleiben zusammen, lange Namen brechen an der Fuge", () => {
    expect(fest("0,5 l und 2 cl, 3 lange")).toBe("0,5\u00a0l und 2\u00a0cl, 3 lange");
    expect(fuge("Mineralwasser")).toBe("Mineral\u00adwasser");
    expect(fuge("Wasser")).toBe("Wasser");
  });
});

describe("Promille", () => {
  it("steigt nach einem Bier und fällt wieder auf null", () => {
    const t0 = new Date("2026-11-26T20:00:00Z").getTime();
    const trunk = [{ zeit: new Date(t0).toISOString(), alkohol_g: 19.7, liter: 0.5, ex: false }];
    const profil = { gewicht: 80, geschlecht: "m" as const };
    const nachEinerStunde = schaetzen(trunk, profil, t0 + 3600_000);
    expect(nachEinerStunde.spitze).toBeGreaterThan(0.15);
    expect(nachEinerStunde.spitze).toBeLessThan(0.37);        // Widmark ohne Abbau: 19,7 / (0,68 · 80) = 0,36
    expect(nachEinerStunde.mindestens).toBe(false);
    expect(schaetzen(trunk, profil, t0 + 6 * 3600_000).jetzt).toBeLessThan(0.001);
    expect(schaetzen(trunk, { ...profil, geschlecht: "w" }, t0 + 3600_000).spitze).toBeGreaterThan(nachEinerStunde.spitze);
  });

  const profil = { gewicht: 80, geschlecht: "m" as const };
  const t0 = new Date("2026-11-26T20:00:00Z").getTime();
  const trunk = (minute: number, liter: number, vol: number | null, ex = false) =>
    ({ zeit: new Date(t0 + minute * 60_000).toISOString(), liter, ex, alkohol_g: vol === null ? null : liter * 1000 * (vol / 100) * 0.789 });

  it("rechnet wie das Logikblatt: fünf halbe Bier über zwei Stunden sind 1,40 ‰", () => {
    const s = schaetzen([0, 30, 60, 90, 120].map((m) => trunk(m, 0.5, 5.2)), profil, t0 + 200 * 60_000);
    expect(s.spitze).toBeCloseTo(1.4, 2);
  });

  it("der Magen ist bei 17,5 % am schnellsten, bei Bier und Hochprozentigem langsamer", () => {
    const hwz = (liter: number, vol: number) => magenHalbwertszeitMin(liter, liter * 1000 * (vol / 100) * 0.789);
    expect(hwz(0.3, 5)).toBeCloseTo(9);
    expect(hwz(0.3, 17.5)).toBeCloseTo(9 * 0.55);
    expect(hwz(0.02, 40)).toBeCloseTo(3);
    expect(hwz(1, 5)).toBeCloseTo(15);
  });

  it("fehlt ein Alkoholgehalt, steht „mindestens“ da; alkoholfrei zählt nicht als fehlend", () => {
    expect(schaetzen([trunk(0, 0.5, null)], profil, t0 + 3600_000)).toMatchObject({ jetzt: 0, mindestens: true });
    const s = schaetzen([trunk(0, 0.5, 5.2), trunk(20, 0.5, null)], profil, t0 + 3600_000);
    expect(s.jetzt).toBeGreaterThan(0.1);
    expect(s.mindestens).toBe(true);
    expect(schaetzen([trunk(0, 0.5, 0)], profil, t0 + 3600_000).mindestens).toBe(false);
    expect(waehlen(KARTE, KARTE.drinks[2], KARTE.drinks[2].sizes[0]).alkohol_g).toBeNull();
    const wasser = { id: "wasser", name: "Wasser", category: "alkfrei", abv: 0, sizes: [{ label: "", price: 2 }] };
    expect(waehlen(KARTE, wasser, wasser.sizes[0]).alkohol_g).toBe(0);
  });

  it("nennt nie 0,0 ‰ und findet den Wert zu einer Uhrzeit", () => {
    expect([promilleText(0, false), promilleText(0.04, true), promilleText(0.84, false)]).toEqual(["unter 0,1\u00a0‰", "mehr als 0\u00a0‰", "0,8\u00a0‰"]);
    const s = schaetzen([{ zeit: um("2026-11-26", "20:00"), alkohol_g: 19.7, liter: 0.5, ex: false }], { gewicht: 80, geschlecht: "m" }, ms(um("2026-11-26", "20:40")));
    expect(wertUm(s.kurve, ms(um("2026-11-26", "20:40")))).toBeCloseTo(s.jetzt, 3);
    expect(wertUm(s.kurve, ms(um("2026-11-26", "19:00")))).toBe(0);
  });
});
