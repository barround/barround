import { describe, expect, it } from "vitest";
import { groesseLesen, gleicherName, kategorieFinden, kopie, neuesGetraenk, preisFehlt, stufenMitGetraenken, ueblicheGroessen, unterschiede, verschmelzen } from "../src/lib/kern/aendern";
import { angabenText, angabeText, angabeUmschalten, geprueftSetzen } from "../src/lib/kern/angaben";
import { karteAlsDatei, kartendateiLesen, kartePruefen, verlaufAlsDatei } from "../src/lib/kern/kartendatei";
import { DateiFehler } from "../src/lib/kern/pruefen";
import type { Getraenk, KartenDaten } from "../src/lib/kern/typen";

const KARTE: KartenDaten = {
  version: 2, currency: "EUR",
  categories: [{ id: "bier", name: "Bier" }, { id: "schnaps", name: "Schnaps" }, { id: "alkfrei", name: "Alkoholfrei", mixer: true }],
  drinks: [
    { id: "pils", name: "Pils", category: "bier", abv: 5, sizes: [{ label: "0,3 l", l: 0.3, price: 2.4 }, { label: "0,5 l", l: 0.5, price: 3.6 }] },
    { id: "weizen", name: "Weizen", category: "bier", abv: 5.2, sizes: [{ label: "0,5 l", l: 0.5, price: 4 }] },
    { id: "wodka", name: "Wodka", category: "schnaps", abv: 40, tier: "k1", sizes: [{ label: "2 cl", l: 0.02, price: 2.8 }] },
    { id: "cola", name: "Cola", category: "alkfrei", abv: 0, sizes: [{ label: "0,3 l", l: 0.3, price: 2.5 }] },
  ],
  mix_tiers: { k1: { name: "2,80er", mixes: [{ id: "mische", name: "mit Mischgetränk", sizes: [{ label: "0,4 l", l: 0.4, price: 9.9, spirit_cl: 8 }] }] } },
};
const mit = (f: (k: KartenDaten) => void, k = KARTE): KartenDaten => { const n = kopie(k); f(n); return n; };
const g = (k: KartenDaten, id: string): Getraenk => k.drinks.find((d) => d.id === id)!;
const worte = (a: KartenDaten, b: KartenDaten) => unterschiede(a, b).map((u) => `${u.name}: ${u.text}`.replaceAll("\u00a0", " "));

describe("Was sich an einer Karte geändert hat", () => {
  it("nennt Preis, Name, Neues und Entferntes, sonst nichts", () => {
    expect(unterschiede(KARTE, kopie(KARTE))).toEqual([]);
    expect(worte(KARTE, mit((k) => {
      g(k, "pils").sizes[1].price = 3.9;
      g(k, "weizen").name = "Hefeweizen";
      g(k, "wodka").hidden = true;
      g(k, "cola").sizes.push({ label: "0,5 l", l: 0.5, price: null });
      k.mix_tiers.k1.mixes[0].sizes[0].price = 10.5;
      neuesGetraenk(k, "Radler", "bier");
    }))).toEqual(["Pils 0,5 l: 3,60 € → 3,90 €", "Weizen: heißt jetzt Hefeweizen", "Wodka: nicht mehr auf der Karte", "Cola 0,5 l: neu", "Radler: neu",
      "Gemischt 0,4 l: 9,90 € → 10,50 €"]);
  });
});

describe("Neue Fassung einer fremden Karte", () => {
  const meine = mit((k) => {
    g(k, "pils").sizes[1].price = 3.8;                     // selbst berichtigt
    g(k, "weizen").sizes[0].price = 4.2;
    g(k, "cola").name = "Afri-Cola";
    k.drinks = k.drinks.filter((d) => d.id !== "wodka");   // selbst gelöscht
    const kat = kategorieFinden(k, "Vom Nachbarn");
    neuesGetraenk(k, "Federweißer", kat);
  });
  const neu = mit((k) => { g(k, "pils").sizes[1].price = 4; g(k, "weizen").abv = 5.4; });
  const danach = verschmelzen(meine, KARTE, neu);

  it("behält eigene Änderungen, wo sich die Karte nicht geändert hat", () => {
    expect(g(danach, "weizen")).toMatchObject({ abv: 5.4, sizes: [{ price: 4.2 }] });
    expect(g(danach, "cola").name).toBe("Afri-Cola");
    expect(g(danach, "wodka")).toBeUndefined();
    expect(danach.categories.find((c) => c.id === g(danach, "federweisser").category)?.name).toBe("Vom Nachbarn");
  });
  it("nimmt das Neue, wo die Karte dieselbe Stelle geändert hat", () => {
    expect(g(danach, "pils").sizes[1].price).toBe(4);
  });
  it("eine neue Allergenangabe schlägt die eigene, eine eigene ohne neue bleibt", () => {
    const ich = mit((k) => { g(k, "pils").allergene = ["gluten"]; g(k, "weizen").allergene = ["gluten"]; });
    const da = verschmelzen(ich, KARTE, mit((k) => { g(k, "pils").allergene = []; }));
    expect([g(da, "pils").allergene, g(da, "weizen").allergene]).toEqual([[], ["gluten"]]);
  });
  it("das Ergebnis ist selbst wieder eine gültige Karte", () => { expect(kartePruefen(kopie(danach))).toEqual(danach); });
});

describe("Handgriffe beim Ändern", () => {
  it("liest Größen und fragt nach, wo etwas fehlt", () => {
    const da = [{ label: "0,5 l", price: null }];
    expect(groesseLesen("0.4L", da)).toEqual({ label: "0,4 l" });
    expect(groesseLesen("4cl", da)).toEqual({ label: "4 cl" });
    expect(groesseLesen("0,3", da)).toEqual({ fehler: "0,3 l oder 0,3 cl?" });
    expect(groesseLesen("0,5l", da)).toEqual({ fehler: "0,5 l gibt es schon" });
    expect(groesseLesen("50 l", da)).toEqual({ fehler: "So groß geht nicht" });
    expect(groesseLesen("Maß", da)).toEqual({ label: "Maß" });
  });
  it("ein neues Getränk erbt, was in der Kategorie für alle gilt", () => {
    const k = kopie(KARTE);
    expect(neuesGetraenk(k, "Saft", "alkfrei").abv).toBe(0);
    expect(neuesGetraenk(k, "Bock", "bier").abv).toBeUndefined();
    expect(preisFehlt(g(k, "bock"))).toBe(true);
    expect(ueblicheGroessen(k, g(k, "bock"))).toEqual(["0,5 l", "0,3 l"]);
    expect(gleicherName(k, "BOCK")?.id).toBe("bock");
    expect(gleicherName(k, "BOCK", "bock")).toBeUndefined();
  });
  it("zeigt Preisstufen nur, wenn sie jemand benutzt", () => {
    expect(stufenMitGetraenken(KARTE)).toEqual([{ id: "k1", namen: ["Wodka"] }]);
    expect(stufenMitGetraenken(mit((k) => { g(k, "wodka").hidden = true; }))).toEqual([]);
  });
});

describe("Allergene", () => {
  it("„Keine Angabe“ sieht nie aus wie „keine“", () => {
    const d = kopie(g(KARTE, "pils"));
    expect([angabeText(d, "allergene"), angabenText(d)]).toEqual(["Keine Angabe", "Keine Angabe"]);
    angabeUmschalten(d, "allergene", "gluten", false);
    expect([angabeText(d, "allergene"), angabeText(d, "zusatzstoffe")]).toEqual(["Gluten", "Keine Angabe"]);
    angabeUmschalten(d, "allergene", "gluten", false);
    expect(d.allergene).toBeUndefined();                   // das letzte Häkchen weg heißt nicht „geprüft“
    geprueftSetzen(d, true);
    expect([angabeText(d, "allergene"), angabenText(d)]).toEqual(["keine", "geprüft, nichts enthalten"]);
    geprueftSetzen(d, false);
    expect(angabenText(d)).toBe("Keine Angabe");
  });
  it("zeigt eine unbekannte Kennung mit ihrem Text", () => {
    expect(angabeText({ ...g(KARTE, "pils"), allergene: ["gluten", "haselnuss"] }, "allergene")).toBe("Gluten, haselnuss");
  });
});

describe("Karten aus Dateien", () => {
  const lesen = (x: unknown) => kartendateiLesen(JSON.stringify(x));
  const fehler = (f: (k: any) => void) => { const k = kopie(KARTE); f(k); try { lesen(k); } catch (e) { expect(e).toBeInstanceOf(DateiFehler); return (e as Error).message; } return "ging"; };

  it("was die App schreibt, liest sie gleich wieder ein", () => {
    const f = { gueltig_ab: "2026-12-01", bezeichnung: "Winter", daten: KARTE };
    expect(lesen(karteAlsDatei("Zum Anker", f))).toEqual({ name: "Zum Anker", fassungen: [{ stand: "2026-12-01", bezeichnung: "Winter", daten: KARTE }] });
    const verlauf = lesen(verlaufAlsDatei("Zum Anker", [f, { ...f, gueltig_ab: "2025-01-01" }]));
    expect(verlauf.fassungen.map((x) => x.stand)).toEqual(["2025-01-01", "2026-12-01"]);
  });
  it("liest auch eine blanke Karte und eine ohne Preise", () => {
    expect(lesen({ ...KARTE, bar: "Zur Linde" })).toMatchObject({ name: "Zur Linde", fassungen: [{ stand: "" }] });
    expect(fehler((k) => { k.drinks[0].sizes[0].price = null; k.drinks[1].sizes = []; })).toBe("ging");
  });
  it("sagt, was an einer kaputten Karte nicht stimmt", () => {
    expect(() => kartendateiLesen("Hallo")).toThrow("Das ist keine Kartendatei.");
    expect(() => lesen([1, 2])).toThrow("Das ist keine Kartendatei.");
    expect(() => lesen({ format: "roundbook-sicherung" })).toThrow("Das ist keine Kartendatei.");
    expect(fehler((k) => { k.drinks[0].sizes[1].price = "4"; })).toBe("Getränk Pils, Größe 2: Preis ist keine Zahl");
    expect(fehler((k) => { k.drinks[0].sizes[1].price = -1; })).toBe("Getränk Pils, Größe 2: Preis -1 liegt nicht zwischen 0 und 999999.99");
    expect(fehler((k) => { k.drinks[0].category = "wein"; })).toBe("Getränk Pils: Die Kategorie wein gibt es nicht");
    expect(fehler((k) => { k.drinks[0].tier = "constructor"; })).toBe("Getränk Pils: Die Preisstufe constructor gibt es nicht");
    expect(fehler((k) => { k.drinks[1].id = "pils"; })).toBe("Getränk Weizen: steht doppelt da");
    expect(fehler((k) => { k.drinks[0].id = "<img>"; })).toContain("ist ungültig");
    expect(fehler((k) => { k.drinks = Array(1001).fill(k.drinks[0]); })).toContain("zu viele");
    expect(fehler((k) => { k.currency = "CHF"; })).toBe("Die Karte ist in CHF, die App rechnet nur in Euro.");
  });
  it("lässt Unbekanntes weg, behält aber Allergene und Beschreibung", () => {
    const k = kopie(KARTE) as any;
    Object.assign(k.drinks[0], { boese: "x".repeat(9999), allergene: ["gluten", "gluten", "neu"], beschreibung: " Vom\u202e Fass " });
    expect(lesen(k).fassungen[0].daten.drinks[0]).toEqual({ ...KARTE.drinks[0], allergene: ["gluten", "neu"], beschreibung: "Vom  Fass" });
  });
});
