import { describe, expect, it } from "vitest";
import { KARTENQUELLEN, kartenAdresse } from "../src/lib/kern/kartenlink";
import { DateiFehler } from "../src/lib/kern/pruefen";

const erlaubt = (adresse: string) => KARTENQUELLEN.includes(new URL(adresse).origin) || adresse.startsWith("https://dl.dropboxusercontent.com/");

describe("Karten über einen Link", () => {
  it("macht aus einem Freigabelink die Adresse der Datei", () => {
    const paare: [string, string][] = [
      ["https://gist.github.com/jemand/0123abcd", "https://gist.githubusercontent.com/jemand/0123abcd/raw"],
      ["https://github.com/a/b/blob/main/karten/x.json", "https://raw.githubusercontent.com/a/b/main/karten/x.json"],
      [" https://www.dropbox.com/scl/fi/ab/karte.txt?rlkey=k&dl=0 ", "https://dl.dropboxusercontent.com/scl/fi/ab/karte.txt?rlkey=k"],
      ["https://docs.google.com/document/d/abcdefghijklmnopqrstuvwxyz/edit?tab=t.0", "https://docs.google.com/document/d/abcdefghijklmnopqrstuvwxyz/export?format=txt"],
      ["https://docs.google.com/document/u/0/d/abcdefghijklmnopqrstuvwxyz/edit", "https://docs.google.com/document/d/abcdefghijklmnopqrstuvwxyz/export?format=txt"],
    ];
    for (const [link, adresse] of paare) { expect(kartenAdresse(link)).toBe(adresse); expect(erlaubt(adresse)).toBe(true); }
  });
  it("lehnt alles andere ab", () => {
    for (const x of ["", "karte", "http://gist.github.com/a/b", "javascript:alert(1)", "https://a:b@gist.github.com/a/b", "https://gist.github.com:8443/a/b", "https://gist.github.com.beispiel.test/a/b",
      "https://drive.google.com/file/d/abc/view", "https://docs.google.com/spreadsheets/d/abcdefghijklmnopqrstuvwxyz/edit", "https://beispiel.test/karte.json"])
      expect(() => kartenAdresse(x), x).toThrow(DateiFehler);
  });
});
