// Fassung der App und Updates: Eine neue Fassung lädt sich im Hintergrund und wartet. Die App zeigt
// „Neue Fassung“; erst nach dem Tippen wird gewechselt – nie mitten im Buchen.

import { app } from "./app.svelte";
import { KENNUNG } from "../name";

declare const __FASSUNG__: string;
declare const __STAND__: string;
declare const __VOM__: string;
export const FASSUNG: string = typeof __FASSUNG__ === "string" ? __FASSUNG__ : "entwicklung";
/** Aus welchem Git-Stand GitHub diese Fassung gebaut hat; leer, wenn sie woanders gebaut ist. */
export const STAND: string = typeof __STAND__ === "string" ? __STAND__ : "";
const VOM: string = typeof __VOM__ === "string" ? __VOM__ : "";
/** Für Menschen: „Beta vom 27. Dezember“. Kennung und Git-Stand stehen nur klein auf der Info-Seite. */
export const FASSUNG_TEXT = /^\d{4}-\d\d-\d\d$/.test(VOM) ? `Beta vom ${new Date(VOM + "T12:00:00Z").toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone: "UTC" })}` : `Fassung ${FASSUNG}`;

let registrierung: ServiceWorkerRegistration | null = null;
let gewollt = false;

/** Legt die App auf dem Gerät ab. Aufgerufen erst, wenn jemand sie benutzt (App.svelte) – wer nur hereinschaut,
 * bekommt nichts gespeichert. */
export async function dienstarbeiterAnmelden(): Promise<void> {
  if (registrierung || !("serviceWorker" in navigator) || import.meta.env.DEV) return;
  try {
    registrierung = await navigator.serviceWorker.register(new URL("sw.js", document.baseURI), { scope: "./" });
  } catch (e) {
    console.warn("Service Worker nicht angemeldet", e);
    return;
  }
  const pruefen = () => { if (registrierung?.waiting && navigator.serviceWorker.controller) app.neueFassung = true; };
  pruefen();
  registrierung.addEventListener("updatefound", () => {
    const neu = registrierung?.installing;
    neu?.addEventListener("statechange", () => { if (neu.state === "installed") pruefen(); });
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (gewollt) location.reload(); });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") registrierung?.update().catch(() => {});
  });
}

export function jetztAktualisieren(): void {
  gewollt = true;
  if (registrierung?.waiting) registrierung.waiting.postMessage("jetzt");
  else location.reload();
}

export async function nachUpdateSehen(): Promise<boolean> {
  if (!registrierung) return false;
  try { await registrierung.update(); } catch { return false; }
  return !!registrierung.waiting || !!registrierung.installing;
}

/** Ist die App vollständig auf dem Gerät (vom Service Worker abgelegt)? */
export async function offlineBereit(): Promise<boolean> {
  try {
    return (await caches.keys()).some((n) => n === KENNUNG + "-" + FASSUNG);
  } catch {
    return false;
  }
}

/** Was die wartende Fassung Neues bringt. Sie liegt schon auf dem Gerät, darum braucht das kein Netz: Verglichen werden die
 * Änderungslisten (aenderungen.json) der beiden Ablagen. */
export async function neuDarin(): Promise<string[]> {
  const eigene = KENNUNG + "-" + FASSUNG;
  const liste = async (ablage: string): Promise<string[]> => {
    const r = await caches.match(new URL("aenderungen.json", document.baseURI).href, { cacheName: ablage });
    const l: unknown = r ? await r.json() : [];
    return Array.isArray(l) ? l.filter((x) => typeof x === "string") : [];
  };
  try {
    const bekannt = new Set(await liste(eigene));
    const andere = (await caches.keys()).filter((n) => n.startsWith(KENNUNG + "-") && n !== eigene);
    const alle = await Promise.all(andere.map(liste));
    // Warten mehrere, ist die längste Liste die jüngste
    return alle.reduce((a, b) => (b.length > a.length ? b : a), []).filter((x) => !bekannt.has(x));
  } catch {
    return [];
  }
}
