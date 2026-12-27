import { beforeAll, describe, expect, it } from "vitest";
import { dazuschreiben } from "../src/lib/kern/karte";
import { DateiFehler } from "../src/lib/kern/pruefen";
import { abgleichen, inhaltPruefen, sicherungOeffnen, sicherungSchreiben, umschlagLesen, type Bestand, type Inhalt } from "../src/lib/kern/sicherung";
import { STANDARDKARTE } from "../src/lib/kern/standardkarte";
import type { Abend, Buchung, Kartenfassung, Ort } from "../src/lib/kern/typen";

const T = (tag: number, std = 20) => `2026-12-${String(tag).padStart(2, "0")}T${std}:00:00.000Z`;
const ort = (id: string, name: string, mehr: Partial<Ort> = {}): Ort => ({ id, name, entfernt: false, geaendert: T(1), ...mehr });
const abend = (id: string, tag: number, o = "o1", mehr: Partial<Abend> = {}): Abend =>
  ({ id, beginn: T(tag), ende: T(tag, 23), ort_id: o, notiz: "", trinkgeld: { [o]: 100 }, trinkgeld_fest: {}, geaendert: T(tag, 23), ...mehr });
const buchung = (id: string, a: string, tag: number, o = "o1", mehr: Partial<Buchung> = {}): Buchung =>
  ({ id, abend_id: a, ort_id: o, getraenk_id: "helles", mischer_id: null, name: "Helles", kategorie: "Bier", groesse: "0,5 l", liter: .5, alkohol_g: 19.3,
    preis_cent: 420, zaehlt: true, ex: false, fuer: "", vom_haus: false, bezahlt: false, zeit: T(tag), angelegt: T(tag), ...mehr });
const karte = (id: string, tag: number, o = "o1", mehr: Partial<Kartenfassung> = {}): Kartenfassung =>
  ({ id, ort_id: o, gueltig_ab: T(tag).slice(0, 10), gespeichert: T(tag), bezeichnung: "", daten: STANDARDKARTE, ...mehr });
const einstellungen: Inhalt["einstellungen"] = { budget: { tag: 3000, woche: 0, monat: 20000 }, promille: { an: true, gewicht: 80, geschlecht: "w" },
  aussehen: { farbe: "violett", modus: "dunkel", ruhe: true, vibration: false }, sternbilder: ["Orion", "Leier"] };

const BESTAND: Bestand = {
  orte: [ort("o1", "Zum Anker", { motiv: "pub", lage: [52.5, 13.4], richtung: 90 }), ort("o2", "Weg", { entfernt: true })],
  karten: [karte("k1", 1), karte("k2", 5, "o1", { basis: { stand: "2026-12-05", daten: STANDARDKARTE } }), karte("k0", 2, "")],
  abende: [abend("a1", 5, "o1", { notiz: "mit Bea 🍺" }), abend("a2", 6, "", { ende: null })],
  buchungen: [buchung("b1", "a1", 5), buchung("b2", "a1", 5, "o2", { fuer: "Bea", runde: "r1", mischer_id: "", alkohol_g: null, liter: null }), buchung("b3", "a2", 6, "", { vom_haus: true, preis_cent: 0 })],
};
const INHALT: Inhalt = { ...BESTAND, einstellungen };
const LEER: Bestand = { orte: [], karten: [], abende: [], buchungen: [] };
const kopie = <X>(x: X): X => JSON.parse(JSON.stringify(x));
const nichts = new Set<string>();
/** Den Abgleich anwenden, wie es der Gerätespeicher tut. */
function danach(hier: Bestand, datei: Bestand, geloescht: ReadonlySet<string> = nichts, zurueck = false): Bestand {
  const m: any = Object.fromEntries(Object.entries(kopie(hier)).map(([t, l]) => [t, new Map((l as { id: string }[]).map((z) => [z.id, z]))]));
  for (const a of abgleichen(hier, datei, geloescht, zurueck, T(30)).aenderungen) if ("weg" in a) m[a.tabelle].delete(a.weg); else m[a.tabelle].set(a.zeile.id, a.zeile);
  return Object.fromEntries(Object.entries(m).map(([t, l]) => [t, [...(l as Map<string, unknown>).values()]])) as unknown as Bestand;
}
const sortiert = (b: Bestand) => Object.fromEntries(Object.entries(b).map(([t, l]) => [t, [...l].sort((x, y) => x.id.localeCompare(y.id))]));

describe("Datei", () => {
  let mit = "", ohne = "";
  beforeAll(async () => { mit = await sicherungSchreiben(INHALT, T(27), " anker 2026 "); ohne = await sicherungSchreiben(INHALT, T(27), ""); });

  it("kommt mit und ohne Passwort vollständig zurück", async () => {
    expect(await sicherungOeffnen(umschlagLesen(ohne))).toEqual(INHALT);
    expect(await sicherungOeffnen(umschlagLesen(mit), "anker 2026")).toEqual(INHALT);
  });
  it("verrät mit Passwort nichts", () => {
    // Lange Wörter: Ein kurzes wie „Bea“ kommt in verschlüsselten Zeichen ab und zu von selbst vor
    for (const wort of ["Anker", "Helles", "preis_cent", "Orion"]) { expect(ohne).toContain(wort); expect(mit).not.toContain(wort); }
    expect(mit).not.toContain("anker 2026");
  });
  it("ist jedes Mal anders verschlüsselt", async () => {
    const a = JSON.parse(mit), b = JSON.parse(await sicherungSchreiben(INHALT, T(27), "anker 2026"));
    expect([b.daten === a.daten, b.schutz.salz === a.schutz.salz, b.schutz.start === a.schutz.start]).toEqual([false, false, false]);
  });
  it("falsches Passwort, veränderter Kopf und veränderte Daten fallen auf", async () => {
    const passt = "Das Passwort passt nicht, oder die Datei ist beschädigt.", d = JSON.parse(mit);
    await expect(sicherungOeffnen(umschlagLesen(mit), "Anker 2026")).rejects.toThrow(passt);
    await expect(sicherungOeffnen(umschlagLesen(JSON.stringify({ ...d, gesichert: T(28) })), "anker 2026")).rejects.toThrow(passt);
    await expect(sicherungOeffnen(umschlagLesen(JSON.stringify({ ...d, daten: (d.daten[0] === "A" ? "B" : "A") + d.daten.slice(1) })), "anker 2026")).rejects.toThrow(passt);
  });
  it("Fremdes, Neueres und Karten werden abgelehnt", () => {
    const d = JSON.parse(ohne), lesen = (x: unknown) => () => umschlagLesen(typeof x === "string" ? x : JSON.stringify(x));
    for (const x of ["", "hallo", "[]", "null", {}, { ...d, format: "etwas" }, { ...d, fassung: 0 }]) expect(lesen(x)).toThrow("Das ist keine Sicherung dieser App.");
    expect(lesen({ ...d, fassung: 2 })).toThrow("neueren Fassung");
    expect(lesen({ format: "roundbook-karte", menu: {} })).toThrow("Getränkekarte");
    expect(lesen({ ...d, schutz: { runden: 9e9, salz: "", start: "" }, daten: "" })).toThrow(DateiFehler);
  });
  it("eine Datei der ersten Fassung bleibt lesbar", async () => {
    // Fest eingetragen, nicht erzeugt: Sie darf sich nie ändern, auch wenn die App ihr Format ändert
    const alt = `{"format":"bar-tracker-sicherung","fassung":1,"gesichert":"2026-12-27T20:00:00.000Z","schutz":null,"daten":{"orte":[{"id":"o1","name":"Zum Anker","entfernt":false,"geaendert":"2026-12-01T20:00:00.000Z"}],"karten":[],"abende":[{"id":"a1","beginn":"2026-12-05T20:00:00.000Z","ende":"2026-12-05T23:00:00.000Z","ort_id":"o1","notiz":"","trinkgeld":{"o1":80},"trinkgeld_fest":{},"geaendert":"2026-12-05T23:00:00.000Z"}],"buchungen":[{"id":"b1","abend_id":"a1","ort_id":"o1","getraenk_id":"helles","mischer_id":null,"name":"Helles","kategorie":"Bier","groesse":"0,5 l","liter":0.5,"alkohol_g":19.3,"preis_cent":420,"zaehlt":true,"ex":false,"fuer":"","vom_haus":false,"bezahlt":false,"zeit":"2026-12-05T20:00:00.000Z","angelegt":"2026-12-05T20:00:00.000Z"}],"einstellungen":{"budget":{"tag":3000,"woche":0,"monat":0}}}}`;
    const i = await sicherungOeffnen(umschlagLesen(alt));
    expect([i.orte[0].name, i.abende[0].trinkgeld, i.buchungen[0].preis_cent, i.einstellungen.budget.tag]).toEqual(["Zum Anker", { o1: 80 }, 420, 3000]);
  });
  it("prüft jede Zeile und nennt die Stelle", () => {
    const fehler = (f: (i: any) => void) => { const i = kopie(INHALT); f(i); try { inhaltPruefen(i); } catch (e) { expect(e).toBeInstanceOf(DateiFehler); return (e as Error).message; } return "ging durch"; };
    expect(fehler((i) => { i.buchungen[1].preis_cent = "4"; })).toBe("Buchung 2: Preis ist keine Zahl");
    expect(fehler((i) => { i.buchungen[1].preis_cent = 4.5; })).toBe("Buchung 2: Preis ist kein Betrag");
    expect(fehler((i) => { i.buchungen[2].id = "b1"; })).toBe("Buchung 3: steht doppelt da");
    expect(fehler((i) => { i.buchungen[0].id = "<b>"; })).toContain("Kennung");
    expect(fehler((i) => { i.abende[0].beginn = "2026-02-31T20:00:00.000Z"; })).toBe("Abend 1: Der Beginn ist kein Zeitpunkt");
    expect(fehler((i) => { delete i.abende; })).toContain("beschädigt");
    expect(fehler((i) => { i.karten[0].daten.drinks[0].category = "nix"; })).toContain("Kategorie nix");
    // Unbekanntes fällt weg, eine kaputte Einstellung hält die Abende nicht auf
    const i = kopie(INHALT) as any;
    i.orte[0].fremd = 1; i.orte[0].lage = [52.51627, 13.3777]; i.einstellungen = "nein"; i.buchungen.push({ ...i.buchungen[0], id: "waise", abend_id: "gibtsnicht" });
    const g = inhaltPruefen(i);
    expect([g.orte[0], g.einstellungen.budget, g.buchungen.length]).toEqual([INHALT.orte[0], { tag: 0, woche: 0, monat: 0 }, 3]);
  });
  it("was die App annimmt, nimmt auch die Datei an", async () => {
    // Dazugeschrieben gingen 999.999 € und 500 l, eingelesen nur 10.000 € und 50 l
    const { karte: k } = dazuschreiben(dazuschreiben(STANDARDKARTE, "Privatkonzert", "", 99999999, "keins").karte, "Fass", "500 l", 100, "bier");
    await expect(sicherungSchreiben({ ...INHALT, karten: [karte("k9", 9, "o1", { daten: k })] }, T(27), "")).resolves.toContain("Privatkonzert");
  });
});

describe("Abgleichen", () => {
  it("ein leeres Handy bekommt alles, zweimal einlesen ändert nichts", () => {
    const neu = danach(LEER, BESTAND);
    // Ein entfernter Ort kommt nur mit, wenn ein Abend dort war
    expect(sortiert(neu)).toEqual(sortiert(BESTAND));
    const nochmal = abgleichen(neu, BESTAND, nichts, false, T(30));
    expect([nochmal.aenderungen, nochmal.gleich, nochmal.neu]).toEqual([[], 2, 0]);
  });
  it("hin und zurück fehlt nichts und nichts ist doppelt", () => {
    const b = danach(LEER, BESTAND);                         // Android → iPhone
    b.abende.push(abend("a3", 7)); b.buchungen.push(buchung("b4", "a3", 7));
    b.karten.push(karte("k3", 7));
    const a = danach(BESTAND, b);                            // iPhone → Android
    expect([a.orte.length, a.abende.length, a.buchungen.length, a.karten.length]).toEqual([2, 3, 4, 4]);
    // Die Karte aus der Datei liegt nur noch bei der jüngsten Fassung
    expect(a.karten.filter((k) => k.basis)).toEqual([]);
    expect(sortiert(danach(b, a)).abende).toEqual(sortiert(a).abende);
  });
  it("die zuletzt geänderte Fassung eines Abends gilt, mit allen Buchungen", () => {
    const datei = kopie(BESTAND);
    datei.abende[0] = { ...datei.abende[0], notiz: "neuer", geaendert: T(8) };
    datei.buchungen = [...datei.buchungen.slice(1), buchung("b9", "a1", 5)];
    const x = danach(BESTAND, datei);
    expect(x.abende.find((a) => a.id === "a1")!.notiz).toBe("neuer");
    expect(x.buchungen.filter((b) => b.abend_id === "a1").map((b) => b.id).sort()).toEqual(["b2", "b9"]);
    const y = abgleichen(datei, BESTAND, nichts, false, T(30));
    expect([y.aenderungen, y.behalten]).toEqual([[], 1]);
  });
  it("Gelöschtes kommt nur auf Wunsch zurück", () => {
    const hier: Bestand = { ...LEER }, weg = new Set(["a1", "o1"]);
    const x = abgleichen(hier, BESTAND, weg, false, T(30));
    expect([x.neu, x.geloescht.abende.map((a) => a.id), x.geloescht.orte.map((o) => o.id)]).toEqual([1, ["a1"], ["o1"]]);
    const ohne = danach(hier, BESTAND, weg), mit = danach(hier, BESTAND, weg, true);
    expect([ohne.abende.map((a) => a.id), ohne.orte, ohne.karten.map((k) => k.id)]).toEqual([["a2"], [], ["k0"]]);
    expect([mit.abende.length, mit.orte.find((o) => o.id === "o1")!.motiv, mit.karten.length]).toEqual([2, "pub", 3]);
    // Wird nur der Ort vermisst, bleibt für seine Abende der Name
    const nurOrt = danach(hier, BESTAND, new Set(["o1"]));
    expect(nurOrt.orte.find((o) => o.id === "o1")).toEqual({ id: "o1", name: "Zum Anker", entfernt: true, geaendert: T(1) });
  });
  it("derselbe Ortsname auf zwei Handys ist ein Ort, die eigene Karte bleibt", () => {
    const hier: Bestand = { ...LEER, orte: [ort("x", "zum anker")], karten: [karte("kx", 3, "x")] };
    const x = danach(hier, BESTAND);
    expect(x.orte.map((o) => o.id).sort()).toEqual(["o2", "x"]);
    expect(x.karten.filter((k) => k.ort_id === "x").map((k) => k.id)).toEqual(["kx"]);
    expect([x.abende.find((a) => a.id === "a1")!.trinkgeld, x.buchungen.find((b) => b.id === "b1")!.ort_id]).toEqual([{ x: 100 }, "x"]);
  });
  it("eine Datei entfernt keinen Ort und überschreibt keine fremden Buchungen", () => {
    const datei = kopie(BESTAND);
    datei.orte[0] = { ...datei.orte[0], entfernt: true, geaendert: T(20) };
    datei.abende.push(abend("a9", 9)); datei.buchungen.push(buchung("b8", "a9", 9));
    datei.buchungen[0] = { ...datei.buchungen[0], abend_id: "a9", preis_cent: 1 };
    const x = danach(BESTAND, datei);
    expect([x.orte.find((o) => o.id === "o1")!.entfernt, x.buchungen.find((b) => b.id === "b1")!.preis_cent]).toEqual([false, 420]);
  });
  it("es läuft immer nur ein Abend", () => {
    const hier: Bestand = { ...LEER, abende: [abend("h", 7, "", { ende: null })], buchungen: [buchung("bh", "h", 7, "")] };
    const x = danach(hier, BESTAND);
    expect(x.abende.filter((a) => !a.ende).map((a) => a.id)).toEqual(["h"]);
    expect(x.abende.find((a) => a.id === "a2")!.ende).toBe(T(6));
  });
});

it("fünf Jahre passen ohne Mühe in eine Datei", async () => {
  const abende = Array.from({ length: 500 }, (_, i) => abend("a" + i, 5)), buchungen = abende.flatMap((a, i) => Array.from({ length: 9 }, (_, n) => buchung(`b${i}-${n}`, a.id, 5)));
  const karten = Array.from({ length: 30 }, (_, i) => karte("k" + i, 1 + i % 28, "o1"));
  const t = performance.now(), d = await sicherungSchreiben({ ...INHALT, abende, buchungen, karten }, T(27), "anker 2026"), g = performance.now();
  await sicherungOeffnen(umschlagLesen(d), "anker 2026");
  console.log(`${(d.length / 1e6).toFixed(1)} MB, schreiben ${Math.round(g - t)} ms, lesen ${Math.round(performance.now() - g)} ms`);
  expect(d.length).toBeLessThan(10e6);
});
