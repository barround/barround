// Der Speicher auf dem Gerät (IndexedDB). Er ist die einzige Stelle, an der die Abende liegen: Es gibt keinen Server.
// Was zusammengehört, wird in einer Transaktion geschrieben. Gelöschtes ist sofort ganz weg.

import type { Abend, Buchung, Kartenfassung, Ort } from "../kern/typen";
import { KENNUNG } from "../name";

export const TABELLEN = ["orte", "karten", "abende", "buchungen"] as const;
export type Tabelle = (typeof TABELLEN)[number];
/** Eine Zeile schreiben oder löschen. */
export type Aenderung = { tabelle: Tabelle; zeile: Ort | Kartenfassung | Abend | Buchung } | { tabelle: Tabelle; weg: string };

// Aufbau 2. Daten aus 1 waren Probedaten und werden nicht übernommen.
const FASSUNG = 2;

let db: IDBDatabase | null = null;

const warte = <T>(r: IDBRequest<T>): Promise<T> =>
  new Promise((ok, fehler) => { r.onsuccess = () => ok(r.result); r.onerror = () => fehler(r.error); });

const fertig = (t: IDBTransaction): Promise<void> =>
  new Promise((ok, fehler) => {
    t.oncomplete = () => ok();
    t.onerror = () => fehler(t.error);
    t.onabort = () => fehler(t.error ?? new Error("Abgebrochen"));
  });

/** Liegt hier schon etwas? Legt dabei nichts an: Auf dem Gerät speichert die App erst nach „Los geht's“. */
export async function vorhanden(): Promise<boolean> {
  if (db) return true;
  const r = indexedDB.open(KENNUNG);
  let neu = false;
  r.onupgradeneeded = () => { neu = true; r.transaction!.abort(); };
  try {
    const d = await warte(r);
    const passt = d.version >= FASSUNG;
    d.close();
    return passt;
  } catch (e) {
    if (neu) return false;
    throw e;
  }
}

export async function oeffnen(): Promise<IDBDatabase> {
  if (db) return db;
  const r = indexedDB.open(KENNUNG, FASSUNG);
  r.onupgradeneeded = () => {
    const d = r.result;
    for (const alt of [...d.objectStoreNames]) d.deleteObjectStore(alt);
    for (const t of TABELLEN) d.createObjectStore(t, { keyPath: "id" });
  };
  const neu = await warte(r);
  neu.onversionchange = () => { neu.close(); if (db === neu) db = null; };
  neu.onclose = () => { if (db === neu) db = null; };
  db = neu;
  return db;
}

export async function allesLaden(): Promise<Record<Tabelle, any[]>> {
  const d = await oeffnen();
  const t = d.transaction([...TABELLEN], "readonly");
  const aus = {} as Record<Tabelle, any[]>;
  await Promise.all(TABELLEN.map(async (n) => { aus[n] = await warte(t.objectStore(n).getAll()); }));
  return aus;
}

/** Alles oder nichts: Scheitert eine Zeile, bleibt der alte Stand. */
export async function schreiben(aenderungen: Aenderung[]): Promise<void> {
  const d = await oeffnen();
  const t = d.transaction([...TABELLEN], "readwrite");
  const ende = fertig(t);
  try {
    for (const a of aenderungen) {
      if ("weg" in a) t.objectStore(a.tabelle).delete(a.weg);
      else t.objectStore(a.tabelle).put(nackt(a.zeile));
    }
  } catch (e) {
    ende.catch(() => {});
    t.abort();                    // sonst bliebe die erste Hälfte stehen
    throw e;
  }
  await ende;
}

/** Die ganze Datenbank löschen. */
export async function allesLoeschen(): Promise<void> {
  db?.close();
  db = null;
  await warte(indexedDB.deleteDatabase(KENNUNG));
}

/** Svelte-Zustände sind Proxys; IndexedDB will einfache Objekte. */
export function nackt<T>(x: T): T {
  return JSON.parse(JSON.stringify(x));
}
