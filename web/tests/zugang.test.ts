import { describe, expect, it } from "vitest";
import { pruefsumme, satzOrdnen, satzPasst } from "../src/lib/kern/zugang";

describe("Abfrage vor dem ersten Start", () => {
  it("überhört Groß und Klein, Leerzeichen, Satzzeichen und die Schreibweise von Umlauten", () => {
    for (const s of ["Süße Äpfel, bitte!", "suesse aepfel bitte", "  SÜSSE  ÄPFEL bitte", "su\u0308ße a\u0308pfel bitte"]) expect(satzOrdnen(s), s).toBe("suesseaepfelbitte");
  });
  it("nimmt nur den richtigen Satz", async () => {
    const z = { salz: "abc", runden: 1000, summe: await pruefsumme("Süße Äpfel, bitte!", "abc", 1000) };
    expect(z.summe).toMatch(/^[0-9a-f]{64}$/);
    expect([await satzPasst("suesse aepfel bitte", z), await satzPasst("saure Äpfel, bitte", z), await satzPasst("  !", z)]).toEqual([true, false, false]);
  });
  it("lässt leere Eingaben nie durch, auch wenn die Prüfsumme dazu passte", async () => {
    expect(await satzPasst("?", { salz: "abc", runden: 1000, summe: await pruefsumme("", "abc", 1000) })).toBe(false);
  });
});
