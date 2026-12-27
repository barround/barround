// Zeit und Geld: der Tag wechselt um 8 Uhr, Anzeige auf Deutsch. Geld rechnet die App in ganzen Cent.

/** Ein Abend zählt ganz zu dem Tag, an dem er begonnen hat. Vor 8 Uhr morgens ist noch gestern. */
export const TAGESWECHSEL = 8;

export const jetztIso = (): string => new Date().toISOString();
export const ms = (iso: string): number => Date.parse(iso);

const zwei = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date): string => `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
const mittag = (tag: string): Date => new Date(tag + "T12:00:00");

/** Der Tag (YYYY-MM-DD, Ortszeit des Geräts), zu dem ein Zeitpunkt zählt. */
export function tagVon(zeit: string | number): string {
  const d = new Date(zeit);
  if (d.getHours() < TAGESWECHSEL) d.setDate(d.getDate() - 1);
  return ymd(d);
}

/** 8 Uhr am Morgen nach diesem Tag: Spätestens dann endet ein Abend. */
export function tagesEnde(tag: string): number {
  const d = mittag(tag);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, TAGESWECHSEL).getTime();
}

/** Eine Uhrzeit („HH:MM“) an diesem Tag. Vor 8 Uhr gehört sie zur Nacht danach. */
export function zeitAm(tag: string, uhr: string): string | null {
  const m = /^(\d\d):(\d\d)/.exec(uhr);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = mittag(tag);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (+m[1] < TAGESWECHSEL ? 1 : 0), +m[1], +m[2]).toISOString();
}

export const istTag = (tag: string): boolean => /^2\d{3}-\d\d-\d\d$/.test(tag) && !Number.isNaN(mittag(tag).getTime());

export const tageZwischen = (von: string, bis: string): number =>
  Math.round((mittag(bis).getTime() - mittag(von).getTime()) / 86400_000);

/** Einen Zeitpunkt um ganze Kalendertage verschieben; die Uhrzeit bleibt, auch über die Zeitumstellung. */
export function umTage(iso: string, tage: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + tage);
  return d.toISOString();
}

export function tagPlus(tag: string, tage: number): string {
  const d = mittag(tag);
  d.setDate(d.getDate() + tage);
  return ymd(d);
}

/** Der Montag der Woche, in der dieser Tag liegt. */
export const montag = (tag: string): string => tagPlus(tag, -((mittag(tag).getDay() + 6) % 7));

// ------------------------------------------------------------------ Anzeige

export const uhrzeit = (zeit: string | number): string => {
  const d = new Date(zeit);
  return `${d.getHours()}:${zwei(d.getMinutes())}`;
};
/** Für das Eingabefeld: immer zwei Stellen. */
export const uhrFeld = (iso: string): string => uhrzeit(iso).padStart(5, "0");

const diesesJahr = (tag: string) => tag.slice(0, 4) === String(new Date().getFullYear());

/** „Sa, 26. Dezember“, in anderen Jahren mit Jahr. */
export function tagText(tag: string): string {
  const d = mittag(tag);
  return `${d.toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}, ${d.toLocaleDateString("de-DE",
    { day: "numeric", month: "long", ...(diesesJahr(tag) ? {} : { year: "numeric" }) })}`;
}
export const datumText = (tag: string): string =>
  mittag(tag).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });
export const monatText = (monat: string): string =>
  mittag(monat + "-15").toLocaleDateString("de-DE", { month: "long", ...(diesesJahr(monat) ? {} : { year: "numeric" }) });

// ------------------------------------------------------------------ Geld

export const cent = (euro: number): number => Math.round(euro * 100);

/** „4,20 €“ mit festem Leerzeichen; ohne Tausenderpunkt, wie auf der Kachel. */
export const komma = (c: number): string => (c / 100).toFixed(2).replace(".", ",");
export const euro = (c: number): string => komma(c) + "\u00a0€";
export const euroKurz = (c: number): string => euro(c).replace(",00", "");

/** Was jemand als Betrag eintippt, in Cent; null: kein Betrag. */
export function betragLesen(text: string): number | null {
  const t = text.trim().replace("€", "").trim();
  if (!/^\d{1,6}([.,]\d{0,2})?$/.test(t)) return null;
  return Math.round(Number(t.replace(",", ".")) * 100);
}
