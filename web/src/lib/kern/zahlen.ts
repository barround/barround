// Alle Zahlen der App, aus Abenden und Buchungen auf dem Gerät gerechnet. Eine Stelle für jede Regel, damit „Getränke“
// überall dasselbe heißt.
//
// * Ein Getränk zählt, wenn ich es getrunken habe: nicht, was für jemand anderen war, und nicht „Kein Getränk“.
// * Ausgegeben ist, was ich bezahlt habe, auch für andere, samt Trinkgeld. Vom Haus kostet nichts.
// * Ein Abend zählt ganz zu dem Tag, an dem er begonnen hat (Tageswechsel um 8 Uhr).

import type { Abend, Buchung } from "./typen";
import { montag, ms, tagesEnde, tagVon } from "./zeit";

export const meins = (b: Buchung): boolean => !b.fuer;
export const istGetraenk = (b: Buchung): boolean => !b.fuer && b.zaehlt;
export const anzahl = (buchungen: Buchung[]): number => buchungen.filter(istGetraenk).length;
export const kosten = (buchungen: Buchung[]): number => buchungen.reduce((s, b) => s + b.preis_cent, 0);
export const trinkgeldSumme = (a: Abend): number => Object.values(a.trinkgeld).reduce((s, c) => s + c, 0);
export const abendSumme = (a: Abend, buchungen: Buchung[]): number => kosten(buchungen) + trinkgeldSumme(a);
export const getraenkeText = (n: number): string => `${n} ${n === 1 ? "Getränk" : "Getränke"}`;

// ------------------------------------------------------------------ Ende eines Abends

const RUHE = 4 * 3600_000;

/** Wann ein laufender Abend von selbst endet: vier Stunden nach der letzten Buchung oder Änderung, spätestens um 8 Uhr. */
export const endetUm = (a: Abend): number => Math.min(ms(a.geaendert) + RUHE, tagesEnde(tagVon(a.beginn)));

// ------------------------------------------------------------------ Orte eines Abends

export const nachZeit = (x: Buchung, y: Buchung): number => ms(x.zeit) - ms(y.zeit) || ms(x.angelegt) - ms(y.angelegt);

/** Die Orte in der Reihenfolge, in der man dort war. */
export function orteDesAbends(a: Abend, buchungen: Buchung[]): string[] {
  const orte = new Set([...buchungen].sort(nachZeit).map((b) => b.ort_id));
  for (const [o, c] of Object.entries(a.trinkgeld)) if (c) orte.add(o);
  return orte.size ? [...orte] : [a.ort_id];
}

// ------------------------------------------------------------------ Gleiches zusammenfassen

export interface Gruppe { schluessel: string; erste: Buchung; alle: Buchung[] }

// Was in einer Runde an andere ging, steht je Sorte zusammen, gleich wer es bekam
const wem = (b: Buchung) => (b.fuer && b.runde ? "#" + b.runde : b.fuer);
const schluessel = (b: Buchung) => [b.name, b.groesse, b.preis_cent, wem(b), b.vom_haus, b.ort_id].join("|");

/** Dasselbe zum selben Preis ist eine Zeile, in der Reihenfolge des ersten Mals. */
export function gruppen(buchungen: Buchung[], dazu: (b: Buchung) => string = () => ""): Gruppe[] {
  const m = new Map<string, Gruppe>();
  for (const b of buchungen) {
    const k = schluessel(b) + "|" + dazu(b);
    const g = m.get(k);
    if (g) g.alle.push(b);
    else m.set(k, { schluessel: k, erste: b, alle: [b] });
  }
  return [...m.values()];
}

/** Für den Verlauf: neuestes oben, Gleiches in derselben Minute zusammen. */
export const verlaufsZeilen = (buchungen: Buchung[]): Gruppe[] =>
  gruppen([...buchungen].sort((x, y) => nachZeit(y, x)), (b) => String(Math.floor(ms(b.zeit) / 60_000)));

/** In einer Runde ausgegeben, ohne Namen. */
export const DIE_RUNDE = "die Runde";

/** „für Bea, Tom und 2 weitere“ */
export function fuerWen(l: Buchung[]): string {
  const namen = [...new Set(l.filter((b) => b.fuer && b.fuer !== DIE_RUNDE).map((b) => b.fuer))], ohne = l.filter((b) => b.fuer === DIE_RUNDE).length;
  if (!namen.length) return ohne ? `für ${DIE_RUNDE}` : "";
  const da = namen.slice(0, namen.length + Math.min(ohne, 1) > 4 ? 3 : 4), weitere = namen.length - da.length + ohne;
  if (weitere) return `für ${da.join(", ")} und ${weitere} weitere`;
  return `für ${da.length > 1 ? `${da.slice(0, -1).join(", ")} und ${da.at(-1)}` : da[0]}`;
}

// ------------------------------------------------------------------ Budget

export interface Budget { tag: number; woche: number; monat: number }      // in Cent, 0: keins
export type BudgetArt = keyof Budget;
export const BUDGET_ARTEN: BudgetArt[] = ["tag", "woche", "monat"];

/** Was heute, diese Woche (Montag bis Sonntag) und diesen Monat ausgegeben ist. */
export function ausgegeben(abende: Abend[], jeAbend: Map<string, Buchung[]>, heute: string): Budget {
  const ab: Budget = { tag: 0, woche: 0, monat: 0 };
  const wochenstart = montag(heute), monat = heute.slice(0, 7);
  for (const a of abende) {
    const tag = tagVon(a.beginn);
    if (tag > heute || (tag < wochenstart && tag.slice(0, 7) !== monat)) continue;
    const s = abendSumme(a, jeAbend.get(a.id) ?? []);
    if (tag === heute) ab.tag += s;
    if (tag >= wochenstart) ab.woche += s;
    if (tag.slice(0, 7) === monat) ab.monat += s;
  }
  return ab;
}

export interface Massgeblich { art: BudgetArt; grenze: number; rest: number; knapp: boolean; anteil: number }

/** Es gilt das Budget mit dem kleinsten Rest, auch wenn es schon überschritten ist. Knapp: unter 30 % und unter 10 €. */
export function massgeblich(budget: Budget, bisher: Budget): Massgeblich | null {
  let beste: Massgeblich | null = null;
  for (const art of BUDGET_ARTEN) {
    const grenze = budget[art], rest = grenze - bisher[art];
    if (!grenze || (beste && beste.rest <= rest)) continue;
    beste = { art, grenze, rest, knapp: rest >= 0 && rest < Math.min(grenze * 0.3, 1000), anteil: Math.max(0, Math.min(1, rest / grenze)) };
  }
  return beste;
}

// ------------------------------------------------------------------ Trinkgeld

export interface Stufe { betrag: number; text: string }

/** Summe plus 10 und 15 %, auf 50 Cent gerundet: ab ,30 hinauf auf ,50 und ab ,80 auf den nächsten Euro, darunter hinab.
 * Kommt zweimal dasselbe heraus, steht es einmal da; bliebe kein Trinkgeld übrig, fällt der Knopf weg. */
export function trinkgeldStufen(offen: number): Stufe[] {
  const [a, b] = [110, 115].map((p) => Math.floor((offen * p + 2000) / 5000) * 50);
  return (a === b ? [{ betrag: a, text: "10 bis 15 %" }] : [{ betrag: a, text: "10 %" }, { betrag: b, text: "15 %" }])
    .filter((x) => x.betrag > offen);
}

// ------------------------------------------------------------------ „Wie immer“

export interface Favorit { getraenk_id: string; groesse: string; mischer_id: string | null; anzahl: number }

/** Was an diesem Ort in den letzten 90 Tagen am häufigsten gebucht wurde. Eine Mischung zählt ohne Größe. */
export function favoriten(buchungen: Buchung[], ortId: string, jetzt: number): Favorit[] {
  const seit = jetzt - 90 * 86400_000;
  const m = new Map<string, Favorit>();
  for (const b of buchungen) {
    if (b.ort_id !== ortId || b.fuer || !b.getraenk_id || ms(b.zeit) < seit) continue;
    const groesse = b.mischer_id === null ? b.groesse : "";
    const k = [b.getraenk_id, groesse, b.mischer_id].join("|");
    const f = m.get(k) ?? { getraenk_id: b.getraenk_id, groesse, mischer_id: b.mischer_id, anzahl: 0 };
    f.anzahl += 1;
    m.set(k, f);
  }
  return [...m.values()].sort((a, b) => b.anzahl - a.anzahl);
}

/** Die zuletzt eingetragene Buchung. Vom Gerät kommen sie ungeordnet, die letzte in der Liste ist nicht die jüngste. */
export const juengste = (l: Buchung[]): Buchung | null =>
  l.reduce<Buchung | null>((a, b) => (a && ms(a.angelegt) >= ms(b.angelegt) ? a : b), null);

/** Namen, für die schon gebucht wurde, zuletzt genannte zuerst. Sie stehen nur in den eigenen Buchungen. */
export function bekannteNamen(buchungen: Buchung[]): string[] {
  const namen = new Map<string, number>();
  for (const b of buchungen) if (b.fuer && b.fuer !== DIE_RUNDE) namen.set(b.fuer, Math.max(namen.get(b.fuer) ?? 0, ms(b.angelegt)));
  return [...namen].sort((a, b) => b[1] - a[1]).map(([n]) => n);
}


