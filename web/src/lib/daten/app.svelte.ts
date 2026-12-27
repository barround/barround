// Der Zustand der App: was auf dem Gerät liegt, als reaktive Listen für die Oberfläche. Eine Änderung ist sofort zu
// sehen und geht gleich in den Gerätespeicher. Es gibt keinen Server und keine Anfrage mit Daten.
//
// Regel: Eigenes verschwindet von diesem Gerät nur, wenn man es selbst löscht.

import { KENNUNG } from "../name";
import { kennung } from "../kern/text";
import { ausgegeben } from "../kern/zahlen";
import type { Abend, Buchung, Kartenfassung, Ort } from "../kern/typen";
import { ms, tagVon } from "../kern/zeit";
import * as speicher from "./speicher";
import type { Aenderung } from "./speicher";

export const app = $state({
  /** „neu“: noch nichts gespeichert, „fehler“: Es liegt etwas da, lässt sich aber nicht lesen. */
  status: "laden" as "laden" | "neu" | "bereit" | "fehler",
  jetzt: Date.now(),
  /** Gewählter Ort, solange noch nichts gebucht ist; null: noch keiner gewählt, "": ohne Ort. */
  ortWahl: null as string | null,
  /** Der Abend, der gerade beendet wurde und noch als „Gute Nacht“ dasteht. */
  abschluss: null as string | null,
  /** Ein nachgetragener Abend ohne Getränk. Gespeichert wird er erst mit dem ersten. */
  entwurf: null as Abend | null,
  fremd: false,                     // in einem anderen Fenster geöffnet
  ungespeichertSeit: null as string | null,   // seit wann der Speicher des Geräts nichts mehr annimmt
  neueFassung: false,               // ein Update wartet (Service Worker)
  meldung: "",
  /** Rückmeldung fürs Buchen und Zurücknehmen: von welchem Stand aus sich die Kachel bewegt. */
  regung: null as { nr: number; zurueck: boolean; summe: number; anzahl: number; pegel: number | null; zeile: string } | null,
});

// Die großen Listen als „raw“: Svelte verfolgt nur das Ersetzen der Liste, nicht jedes Feld. Geändert wird immer durch
// eine neue Liste.
class Daten {
  orte = $state.raw<Ort[]>([]);
  karten = $state.raw<Kartenfassung[]>([]);
  abende = $state.raw<Abend[]>([]);
  buchungen = $state.raw<Buchung[]>([]);

  /** Buchungen je Abend, in der Reihenfolge des Buchens. */
  jeAbend = $derived.by(() => {
    const m = new Map<string, Buchung[]>();
    for (const b of this.buchungen) { const l = m.get(b.abend_id); if (l) l.push(b); else m.set(b.abend_id, [b]); }
    for (const l of m.values()) l.sort((x, y) => ms(x.angelegt) - ms(y.angelegt));
    return m;
  });
  laufend = $derived(this.abende.find((a) => !a.ende) ?? null);
  /** Vergangene Abende, neuester zuerst. */
  vergangene = $derived(this.abende.filter((a) => a.ende).sort((x, y) => ms(y.beginn) - ms(x.beginn)));
  heute = $derived(tagVon(app.jetzt));
  ausgegeben = $derived(ausgegeben(this.abende, this.jeAbend, this.heute));
  /** Wählbare Orte, zuletzt besuchte zuerst. */
  offeneOrte = $derived.by(() => {
    const zuletzt = new Map<string, number>();
    for (const b of this.buchungen) zuletzt.set(b.ort_id, Math.max(zuletzt.get(b.ort_id) ?? 0, ms(b.zeit)));
    const wann = (o: Ort) => zuletzt.get(o.id) ?? ms(o.geaendert);
    return this.orte.filter((o) => !o.entfernt).sort((x, y) => wann(y) - wann(x));
  });
}
export const daten = new Daten();

export const buchungenVon = (abendId: string): Buchung[] => daten.jeAbend.get(abendId) ?? [];
export const ortName = (id: string): string => (id && daten.orte.find((o) => o.id === id)?.name) || "Ohne Ort";

// ------------------------------------------------------------------ Einstellungen (localStorage)

export function lokal(schluessel: string): string | null {
  try { return localStorage.getItem(KENNUNG + "." + schluessel); } catch { return null; }
}
export function lokalSetzen(schluessel: string, wert: string): void {
  try { localStorage.setItem(KENNUNG + "." + schluessel, wert); } catch { /* voll oder gesperrt */ }
}
export function lokalLoeschen(schluessel: string): void {
  try { localStorage.removeItem(KENNUNG + "." + schluessel); } catch { /* gesperrt */ }
}

let meldungNr = 0;
export function melden(text: string, dauer = 2600): void {
  const nr = ++meldungNr;
  app.meldung = text;
  setTimeout(() => { if (nr === meldungNr) app.meldung = ""; }, dauer);
}

// ------------------------------------------------------------------ Ändern und Ablegen

function anwenden(aenderungen: Aenderung[]): void {
  for (const t of speicher.TABELLEN) {
    const hier = aenderungen.filter((a) => a.tabelle === t);
    if (!hier.length) continue;
    const zeilen = new Map((daten[t] as { id: string }[]).map((z) => [z.id, z]));
    for (const a of hier) if ("weg" in a) zeilen.delete(a.weg); else zeilen.set(a.zeile.id, a.zeile);
    (daten as any)[t] = [...zeilen.values()];
  }
}

// Schon zu sehen, aber noch nicht im Speicher. Im Normalfall für ein paar Millisekunden; ist er voll, sammelt es sich
// hier, und ein Balken sagt es (App.svelte).
let ungespeichert: Aenderung[] = [];
let ablage: Promise<unknown> = Promise.resolve();

/** Alles Ungespeicherte ablegen, eins nach dem anderen. Klappt es nicht, bleibt es für den nächsten Versuch stehen. */
export function ablegen(): Promise<boolean> {
  const versuch = ablage.then(async () => {
    const stueck = ungespeichert;
    if (!stueck.length) return true;
    try {
      await speicher.schreiben(stueck);
    } catch (e) {
      console.warn("Nicht gespeichert", e);
      app.ungespeichertSeit ??= new Date().toISOString();
      return false;
    }
    ungespeichert = ungespeichert.slice(stueck.length);
    app.ungespeichertSeit = null;
    return true;
  });
  ablage = versuch;
  return versuch;
}

/** Eine Änderung: sofort sichtbar, dann ins Gerät. Alles aus einem Aufruf steht zusammen oder gar nicht im Speicher. */
export function aendern(...aenderungen: Aenderung[]): Promise<boolean> {
  const fest = aenderungen.map((a) => ("weg" in a ? a : { ...a, zeile: speicher.nackt(a.zeile) }));
  anwenden(fest);
  ungespeichert = [...ungespeichert, ...fest];
  return ablegen();
}

/** Viel auf einmal, etwa eine eingelesene Sicherung: erst ins Gerät, dann zu sehen. Geht es schief, ist alles wie vorher. */
export async function ganzOderGarNicht(aenderungen: Aenderung[]): Promise<boolean> {
  if (!(await ablegen())) return false;
  const versuch = ablage.then(async () => {
    try { await speicher.schreiben(aenderungen); return true; } catch (e) { console.warn("Nicht übernommen", e); return false; }
  });
  ablage = versuch;
  if (await versuch) { anwenden(aenderungen); return true; }
  // Vor „Los geht's“ darf auch keine leere Datenbank übrig bleiben
  if (app.status === "neu") await speicher.allesLoeschen().catch(() => {});
  return false;
}

// ------------------------------------------------------------------ Start

async function laden(): Promise<void> {
  const alles = await speicher.allesLaden();
  for (const t of speicher.TABELLEN) (daten as any)[t] = alles[t];
  // Was noch nicht im Speicher steht, ist neuer
  anwenden(ungespeichert);
  app.status = "bereit";
}

export async function starten(): Promise<void> {
  try {
    if (await speicher.vorhanden()) await laden();
    else {
      for (const t of speicher.TABELLEN) (daten as any)[t] = [];
      app.status = "neu";
    }
  } catch (e) {
    console.warn("Gerätespeicher nicht lesbar", e);
    app.status = "fehler";
  }
}

/** „Los geht's“: Ab hier speichert die App. Gibt false zurück, wenn das Gerät nichts annimmt. */
export async function losGehts(): Promise<boolean> {
  try { await laden(); } catch (e) { console.warn("Gerätespeicher", e); return false; }
  // Bittet darum, dass der Browser die Abende nicht von sich aus aufräumt
  navigator.storage?.persist?.().catch(() => {});
  return true;
}

/** Alles auf diesem Gerät löschen: Abende, Orte, Karten und Einstellungen. Danach muss die Seite neu geladen werden. */
export async function allesVergessen(): Promise<void> {
  await ablage;
  ungespeichert = [];
  await speicher.allesLoeschen();
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(KENNUNG + ".")) localStorage.removeItem(k);
  } catch { /* gesperrt */ }
}

// ------------------------------------------------------------------ Nur ein Fenster bucht

const kanal = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(KENNUNG);
const ICH = kennung();

/** Dieses Fenster ist jetzt das, in dem gebucht wird; alle anderen geben ab. */
export function fensterUebernehmen(): void { kanal?.postMessage({ hier: ICH }); }

kanal?.addEventListener("message", (e) => { if (e.data?.hier && e.data.hier !== ICH) app.fremd = true; });

/** „Hier weitermachen“: Das andere Fenster hat vielleicht gebucht, darum neu lesen. */
export async function hierWeitermachen(): Promise<void> {
  fensterUebernehmen();
  await ablegen();
  if (app.status !== "neu") await starten();
  else if (await speicher.vorhanden()) await laden();
  app.fremd = false;
}
