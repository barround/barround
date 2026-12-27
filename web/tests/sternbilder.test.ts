import { describe, expect, it } from "vitest";
import { ANZAHL, BILDER, NAMEN, istBild } from "../src/lib/umsehen/sternbilder";

const bilder = Object.entries(BILDER) as unknown as [string, [[number, number, number][], string]][];

describe("Sternbilder", () => {
  it("jede Linie verbindet zwei vorhandene Sterne", () => {
    for (const [name, [sterne, linien]] of bilder)
      for (const paar of linien.split(" ").filter(Boolean)) {
        expect(paar, name).toMatch(/^[0-9a-z]{2}$/);
        for (const stelle of paar) expect(sterne[parseInt(stelle, 36)], `${name}: Stern ${stelle}`).toBeDefined();
      }
  });
  it("jeder Stern hat einen Ort am Himmel und einen Namen", () => {
    for (const [name, [sterne]] of bilder) {
      for (const [stunden, grad] of sterne) {
        expect(stunden >= 0 && stunden < 24, name).toBe(true);
        expect(Math.abs(grad) <= 90, name).toBe(true);
      }
      if (sterne.length > 1) expect(NAMEN[name]?.length, name).toBe(sterne.length);
    }
  });
  it("gezählt werden höchstens so viele, wie es gibt, und Fremdes gilt nicht als Fund", () => {
    expect(ANZAHL).toBe(30);
    expect(ANZAHL).toBeLessThanOrEqual(bilder.length);
    expect(istBild("Orion")).toBe(true);
    expect(istBild("Zapfhahn")).toBe(false);
  });
});
