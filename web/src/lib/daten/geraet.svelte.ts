// Einstellungen: Promille-Angaben, Budget, Aussehen, Vibration. Sie liegen wie alles nur auf diesem Gerät. Geschrieben
// wird erst, wenn man etwas ändert.

import { neigenFragt } from "../ui/neigung";
import { app, lokal, lokalSetzen } from "./app.svelte";
import type { Budget } from "../kern/zahlen";

function lesen<T extends object>(schluessel: string, vorgabe: T): T {
  try { return { ...vorgabe, ...JSON.parse(lokal(schluessel) ?? "{}") }; } catch { return vorgabe; }
}

export const promille = $state(lesen("promille", { an: false, gewicht: 0, geschlecht: "m" as "m" | "w" }));
export const budget = $state<Budget>(lesen("budget", { tag: 0, woche: 0, monat: 0 }));

export const promilleSpeichern = (): void => lokalSetzen("promille", JSON.stringify(promille));
export const budgetSpeichern = (): void => lokalSetzen("budget", JSON.stringify(budget));
export const promilleAn = (): boolean => promille.an && promille.gewicht > 0;

// ------------------------------------------------------------------ Aussehen

/** Ton und Sättigung stehen auch in stil/farben.css, dort für den Rest der Oberfläche. */
export const FARBEN = [
  { id: "bernstein", name: "Bernstein", h: 72, c: 0.13 }, { id: "violett", name: "Violett", h: 305, c: 0.12 },
  { id: "tuerkis", name: "Türkis", h: 195, c: 0.1 }, { id: "neon", name: "Neon", h: 340, c: 0.17 },
  { id: "gruen", name: "Grün", h: 150, c: 0.14 }, { id: "blau", name: "Blau", h: 245, c: 0.11 },
];
export type Modus = "auto" | "hell" | "dunkel";

const bekannt = FARBEN.some((f) => f.id === lokal("farbe"));
export const aussehen = $state({
  farbe: bekannt ? lokal("farbe")! : "bernstein",
  modus: (lokal("modus") ?? "auto") as Modus,
  ruhe: lokal("ruhe") === "an",                // keine Bewegung
  vibration: lokal("vibration") !== "aus",
  // Auf dem iPhone erst nach dem Einschalten: Es fragt dafür um Erlaubnis
  kippen: (lokal("kippen") ?? (neigenFragt ? "aus" : "an")) === "an",
});

export function aussehenSpeichern(): void {
  lokalSetzen("farbe", aussehen.farbe);
  lokalSetzen("modus", aussehen.modus);
  lokalSetzen("ruhe", aussehen.ruhe ? "an" : "aus");
  lokalSetzen("vibration", aussehen.vibration ? "an" : "aus");
  lokalSetzen("kippen", aussehen.kippen ? "an" : "aus");
}

// „Abendlicht“: Der Schein oben wandert zwischen 18 und 2 Uhr durch die Farbtöne.
const TON: [number, number][] = [[18, 14], [20, 0], [22, -22], [24, -68], [26, -125]];
function ton(stunde: number): number {
  if (stunde <= TON[0][0]) return TON[0][1];
  for (let i = 1; i < TON.length; i++) {
    const [a, x] = TON[i - 1], [b, y] = TON[i];
    if (stunde <= b) return x + ((stunde - a) / (b - a)) * (y - x);
  }
  return TON.at(-1)![1];
}

export function aussehenAnwenden(): void {
  const w = document.documentElement, f = FARBEN.find((x) => x.id === aussehen.farbe) ?? FARBEN[0];
  const hell = aussehen.modus === "hell" || (aussehen.modus === "auto" && matchMedia("(prefers-color-scheme: light)").matches);
  w.dataset.farbe = f.id;
  w.dataset.modus = hell ? "hell" : "dunkel";
  w.dataset.ruhe = still() ? "an" : "aus";
  const d = new Date(app.jetzt), h = d.getHours() + d.getMinutes() / 60, spaet = h < 8 ? h + 24 : h;
  const c = f.c * (hell ? 0.75 - 0.012 * Math.max(0, spaet - 22) : 0.75);
  w.style.setProperty("--g", `oklch(${hell ? 0.87 : (0.4 - 0.02 * Math.max(0, Math.min(spaet, 26) - 23)).toFixed(3)} ${c.toFixed(3)} ${
    (f.h + ton(spaet) * (f.id === "bernstein" ? 1 : 0.35)).toFixed(1)})`);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hell ? "#f7f2ea" : "#16130f");
}

/** Keine Bewegung: hier so eingestellt oder im Handy. */
export const still = (): boolean => aussehen.ruhe || matchMedia("(prefers-reduced-motion: reduce)").matches;

// ------------------------------------------------------------------ Vibration

// Buchen: ein Stups. Zurücknehmen: zwei kurze. Bezahlt: kurz, dann länger. Gelöscht: ein langer. Nie beim Blättern.
// Auf dem iPhone gibt es das nicht.
const MUSTER = { buchen: 35, zurueck: [22, 70, 22], bezahlt: [30, 80, 70], weg: 60, tipp: 20, fund: 35 };
export const kannVibrieren = "vibrate" in navigator;
export function fuehlen(was: keyof typeof MUSTER): void {
  if (aussehen.vibration && kannVibrieren) navigator.vibrate(MUSTER[was]);
}
