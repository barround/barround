import { describe, expect, it } from "vitest";
import { ortsBild } from "../src/lib/bild/zeichnen";
import { lageLesen, stelleLesen } from "../src/lib/kern/himmel";
import { wetterLesen, wetterText } from "../src/lib/kern/wetter";

const lesen = (code: number, mehr = {}) => wetterLesen({ current: { weather_code: code, cloud_cover: 10, wind_speed_10m: 5, snow_depth: 0, temperature_2m: 4.4, ...mehr } });

describe("Echtes Wetter", () => {
  it("macht aus den Zahlen ein Wetter, das die Bilder kennen", () => {
    const paare: [number, object, string][] = [[0, {}, ""], [2, { cloud_cover: 50 }, "wolken"], [3, { cloud_cover: 100 }, "bedeckt"], [48, {}, "nebel"], [51, {}, "regen"], [67, {}, "regen"], [82, {}, "regen"],
      [71, {}, "schnee"], [86, {}, "schnee"], [95, {}, "gewitter"], [99, {}, "gewitter"], [1, { wind_speed_10m: 45 }, "wind"], [63, { wind_speed_10m: 60 }, "regen"]];
    for (const [code, mehr, art] of paare) expect(lesen(code, mehr)?.art, String(code)).toBe(art);
  });
  it("nimmt nichts Unbrauchbares", () => {
    for (const x of [null, "", {}, { current: null }, { current: { weather_code: "3", temperature_2m: 4 } }, { current: { weather_code: 3 } }, { current: { weather_code: 3, temperature_2m: 999 } }]) expect(wetterLesen(x)).toBeNull();
  });
  it("sagt es kurz", () => {
    expect(wetterText(lesen(0, { temperature_2m: -0.3 })!)).toBe("0°, klar");
    expect(wetterText(lesen(73, { temperature_2m: -4.6 })!)).toBe("−5°, Schnee");
  });
  it("legt Schnee nur, wo welcher liegt; ohne Angabe entscheidet die Jahreszeit", () => {
    const winter = new Date("2027-01-15T12:00").getTime(), sommer = new Date("2027-07-15T12:00").getTime();
    const weiss = (t: number, liegt?: boolean) => ortsBild({ motiv: "weinberg", liegt }, t, true).includes('class="sn"');
    expect([weiss(winter), weiss(winter, false), weiss(winter, true), weiss(sommer), weiss(sommer, true)]).toEqual([true, false, true, false, true]);
  });
});

it("gibt die genaue Stelle nur der Karte, gespeichert wird die gerundete", () => {
  const link = "https://www.google.com/maps/@52.51627,13.3777,18z";
  expect(stelleLesen(link)).toEqual([52.51627, 13.3777]);
  expect(lageLesen(link)).toEqual([52.5, 13.4]);
});
