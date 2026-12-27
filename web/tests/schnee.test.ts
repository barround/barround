import { expect, test } from "vitest";
import { liegtSchnee } from "../src/lib/bild/farben";

test("Schnee liegt von selbst nur im Winter im Norden und im ewigen Eis, unter Palmen nie", () => {
  const winter = { n: "winter", suedlich: false }, sommer = { n: "sommer", suedlich: false };
  expect(liegtSchnee(winter, [48.8, 9.2], "pub")).toBe(true);
  expect(liegtSchnee(sommer, [48.8, 9.2], "pub")).toBe(false);
  expect(liegtSchnee({ n: "winter", suedlich: true }, [40, 9], "pub")).toBe(false);
  expect(liegtSchnee(sommer, [-75, 0], "bergsee")).toBe(true);
  expect(liegtSchnee(winter, [48.8, 9.2], "strandbar")).toBe(false);
  expect(liegtSchnee(winter, [48.8, 9.2], "cocktail")).toBe(false);
});
