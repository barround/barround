// Die Daten, wie sie auf dem Gerät liegen. Es gibt keine Konten: Alles hier gehört dem, der das Gerät benutzt.
// Geld steht in ganzen Cent, Zeiten als ISO-Zeitpunkte mit Millisekunden (…Z).

import type { Lage } from "./himmel";

/** Ort ohne Namen: „Ohne Ort“. Er hat die Kennung "" und keine Zeile in der Tabelle. */
export const OHNE_ORT = "";

/** `entfernt`: Der Ort ist weg, der Name bleibt für die Abende stehen, die dort waren. */
export interface Ort {
  id: string; name: string; entfernt: boolean; geaendert: string;
  motiv?: string;                              // das Bild auf der Startseite (lib/bild/motive.ts), ohne: Eckkneipe
  lage?: Lage;                                 // freiwillig, auf rund 10 km gerundet; ohne: Mitte Deutschlands
  wetter?: boolean;                            // echtes Wetter im Bild; nur mit Lage und nur, wenn eingeschaltet
  richtung?: number | null;                    // Blickrichtung in Grad; ohne: nach Süden, südlich des Äquators nach Norden
}

export interface Abend {
  id: string;
  beginn: string;                              // die erste Buchung; sie bestimmt, zu welchem Tag der Abend zählt
  ende: string | null;                         // null: läuft noch
  ort_id: string;                              // wo man gerade ist, bei vergangenen Abenden: wo man zuletzt war
  notiz: string;
  trinkgeld: Record<string, number>;           // je Ort, in Cent
  trinkgeld_fest: Record<string, number>;      // davon schon bezahlt, weil man weitergezogen ist
  geaendert: string;                           // letzte Buchung oder Änderung; daran hängt das Ende von selbst
}

export interface Buchung {
  id: string;
  abend_id: string;
  ort_id: string;
  getraenk_id: string;                         // "" gibt es nur bei Altem ohne Karte
  mischer_id: string | null;                   // null: keine Mischung, "": gemischt, egal womit
  name: string;
  kategorie: string;                           // der Name, nicht die Kennung: Er soll auch ohne die Karte stimmen
  groesse: string;
  liter: number | null;
  alkohol_g: number | null;                    // 0 ist alkoholfrei, null ist unbekannt
  preis_cent: number;
  zaehlt: boolean;                             // false: „Kein Getränk“ (Essen, Eintritt, Pfand)
  ex: boolean;
  fuer: string;                                // Name, wenn es für jemand anderen war; sonst ""
  vom_haus: boolean;                           // getrunken, aber nicht bezahlt
  runde?: string;                              // gemeinsame Kennung einer ausgegebenen Runde
  bezahlt: boolean;                            // beim Weiterziehen bezahlt
  zeit: string;
  angelegt: string;                            // Reihenfolge des Buchens; „Zurück“ nimmt das Jüngste
}

// ------------------------------------------------------------------ Karte (Format 2)

/** `price` in Euro; null: Preis noch unbekannt, die App fragt beim ersten Mal. */
export interface Groesse { label: string; l?: number; price: number | null; spirit_cl?: number }
export interface Kategorie { id: string; name: string; icon?: string; mixer?: boolean; counts_as_drink?: boolean }
export interface Getraenk {
  id: string; name: string; category: string; abv?: number; sizes: Groesse[];
  tier?: string; ex?: boolean; note?: string;
  hidden?: boolean;                            // nicht mehr auf der Karte
  beschreibung?: string;
  /** Kennungen aus kern/angaben.ts. Fehlt die Liste, heißt das „Keine Angabe“, nie „nichts enthalten“. */
  allergene?: string[]; zusatzstoffe?: string[];
}
export interface Mischung { id: string; name: string; match?: string; sizes: Groesse[] }
export interface Preisstufe { name: string; mixes: Mischung[] }
export interface KartenDaten {
  version: 2;
  currency: string;
  categories: Kategorie[];
  drinks: Getraenk[];
  mix_tiers: Record<string, Preisstufe>;
}
export interface Kartenfassung {
  id: string;
  ort_id: string;
  gueltig_ab: string;                          // YYYY-MM-DD
  gespeichert: string;
  bezeichnung: string;
  daten: KartenDaten;
  /** Kam die Karte aus einer Datei: so stand sie dort, damit eigene Änderungen eine neue Fassung überleben. Steht nur an
   * der jüngsten Fassung. */
  basis?: { stand: string; daten: KartenDaten };
}
