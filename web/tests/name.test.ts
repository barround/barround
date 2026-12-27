// Der Name der App steht an einer Stelle (src/lib/name.ts). Umbenennen heißt: dort ändern, sonst nirgends.
import { describe, expect, it } from "vitest";
import { KENNUNG, NAME } from "../src/lib/name";

const dateien: Record<string, string> = {
  ...import.meta.glob<string>("../src/**/*.{ts,svelte,js,css,webmanifest}", { query: "?raw", import: "default", eager: true }),
  ...import.meta.glob<string>(["../index.html", "../public/thema.js"], { query: "?raw", import: "default", eager: true }),
};

describe("Name", () => {
  it("steht nur in name.ts", () => {
    expect(Object.keys(dateien).length).toBeGreaterThan(40);
    const muster = new RegExp(NAME, "i");
    expect(Object.keys(dateien).filter((f) => muster.test(dateien[f]))).toEqual(["../src/lib/name.ts"]);
  });

  it("der frühere Name steht nur noch in den Kennungen der Kartendateien, die nie wechseln", () => {
    expect(Object.keys(dateien).filter((f) => /roundbook(?!-karte|-preisverlauf)/i.test(dateien[f]))).toEqual([]);
  });

  it("die Farbe vor dem ersten Bild liest denselben Speicher wie die App", () => {
    expect(dateien["../public/thema.js"].match(/"[\w-]+\.(farbe|modus)"/g)).toEqual([`"${KENNUNG}.farbe"`, `"${KENNUNG}.modus"`]);
  });
});
