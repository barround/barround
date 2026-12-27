// Die Karte für Orte ohne eigene: übliche Getränke, noch ohne Preise. Beim ersten Mal fragt die App nach dem Preis und
// merkt ihn sich an diesem Ort. Größen und Vol.-% sind übliche Werte, nicht die einer bestimmten Bar. Bei Longdrinks zählt das
// Glas samt Eis; ihr Gehalt ist so gewählt, dass der Alkohol der üblichen Rezepte herauskommt.
import type { Getraenk, KartenDaten, Preisstufe } from "./typen";

type Kurz = [id: string, name: string, abv: number, groessen: string, mischbar?: "mischbar"];

const KARTE: [id: string, name: string, getraenke: Kurz[]][] = [
  ["bier", "Bier", [
    ["helles", "Helles vom Fass", 4.9, "0,3 l|0,5 l|1 l"], ["pils", "Pils", 4.9, "0,3 l|0,5 l"], ["export-flasche", "Export aus der Flasche", 5.2, "0,33 l|0,5 l"], ["hefeweizen", "Hefeweizen", 5.3, "0,5 l"],
    ["dunkles", "Dunkles", 5, "0,5 l"], ["kellerbier", "Kellerbier", 5.1, "0,5 l"], ["koelsch", "Kölsch", 4.8, "0,2 l"],
    ["radler", "Radler", 2.5, "0,5 l"], ["colaweizen", "Colaweizen", 2.7, "0,5 l"],
    ["alkoholfreies-helles", "Alkoholfreies Helles", 0, "0,5 l"], ["alkoholfreies-weizen", "Alkoholfreies Weizen", 0, "0,5 l"]]],
  ["ohne-alkohol", "Ohne Alkohol", [
    ["mineralwasser", "Mineralwasser", 0, "0,2 l|0,4 l"], ["apfelschorle", "Apfelschorle", 0, "0,2 l|0,4 l"], ["cola", "Cola", 0, "0,2 l|0,3 l|0,4 l"],
    ["spezi", "Spezi", 0, "0,2 l|0,4 l"], ["zitronenlimonade", "Zitronenlimonade", 0, "0,2 l|0,4 l"], ["orangensaft", "Orangensaft", 0, "0,2 l|0,3 l"],
    ["apfelsaft", "Apfelsaft", 0, "0,2 l"], ["tonic-water", "Tonic Water", 0, "0,2 l"], ["ginger-ale", "Ginger Ale", 0, "0,2 l"],
    ["bitter-lemon", "Bitter Lemon", 0, "0,2 l"], ["energydrink", "Energydrink", 0, "0,25 l"]]],
  ["wein", "Wein", [
    ["weisswein", "Weißwein", 12.5, "0,1 l|0,2 l"], ["rotwein", "Rotwein", 13, "0,1 l|0,2 l"], ["rose", "Rosé", 12, "0,1 l|0,2 l"],
    ["weinschorle", "Weinschorle", 6, "0,25 l|0,5 l"], ["sekt", "Sekt", 11.5, "0,1 l"], ["gluehwein", "Glühwein", 10, "0,2 l"]]],
  ["longdrinks", "Longdrinks", [
    ["gin-tonic", "Gin Tonic", 5.5, "0,3 l"], ["aperol-spritz", "Aperol Spritz", 5.5, "0,3 l"], ["hugo", "Hugo", 4.5, "0,3 l"],
    ["moscow-mule", "Moscow Mule", 6, "0,3 l"], ["mojito", "Mojito", 6, "0,3 l"], ["caipirinha", "Caipirinha", 8, "0,3 l"]]],
  ["schnaps", "Schnaps", [
    ["kraeuterschnaps", "Kräuterschnaps", 38, "2 cl|4 cl", "mischbar"], ["wodka", "Wodka", 38, "2 cl|4 cl", "mischbar"], ["gin", "Gin", 40, "2 cl|4 cl", "mischbar"],
    ["weisser-rum", "Weißer Rum", 38, "2 cl|4 cl", "mischbar"], ["brauner-rum", "Brauner Rum", 38, "2 cl|4 cl", "mischbar"],
    ["whisky", "Whisky", 40, "2 cl|4 cl", "mischbar"], ["tequila", "Tequila", 38, "2 cl"], ["obstler", "Obstler", 38, "2 cl"], ["sambuca", "Sambuca", 38, "2 cl"]]],
  ["heisses", "Kaffee und Tee", [["kaffee", "Kaffee", 0, "0,2 l"], ["espresso", "Espresso", 0, "3 cl"], ["tee", "Tee", 0, "0,3 l"]]],
];

const liter = (label: string): number => { const n = parseFloat(label.replace(",", ".")); return label.endsWith("cl") ? n / 100 : n; };

/** Gemischt: 4 cl in 0,3 l. Jeder Schnaps hat seine eigenen Mischpreise, sonst gälte der Preis für Wodka Cola auch für Whisky.
 * Mit Energydrink kostet es fast überall mehr, darum fragt die App dort eigens. */
const stufe = (name: string): Preisstufe => {
  const sizes = () => [{ label: "0,3 l", l: 0.3, spirit_cl: 4, price: null }];
  return { name, mixes: [{ id: "gemischt", name: "Gemischt", sizes: sizes() }, { id: "energy", name: "Mit Energy", match: "Energy", sizes: sizes() }] };
};

export const STANDARDKARTE: KartenDaten = {
  version: 2, currency: "EUR",
  mix_tiers: Object.fromEntries(KARTE.flatMap(([, , l]) => l).filter((g) => g[4]).map(([id, name]) => [id, stufe(name)])),
  categories: KARTE.map(([id, name]) => ({ id, name, ...(id === "ohne-alkohol" ? { mixer: true } : {}) })),
  drinks: KARTE.flatMap(([category, , l]) => l.map(([id, name, abv, groessen, mischbar]): Getraenk =>
    ({ id, name, category, abv, sizes: groessen.split("|").map((label) => ({ label, l: liter(label), price: null })), ...(mischbar ? { tier: id } : {}) }))),
};

/** „Zum Anfangen“: was dasteht, solange die App an einem Ort noch nichts weiß. */
export const ZUM_ANFANGEN = [["helles", "0,5 l"], ["hefeweizen", "0,5 l"], ["mineralwasser", "0,4 l"], ["radler", "0,5 l"]] as const;
