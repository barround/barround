import { DATEI_MAX } from "../kern/kartendatei";
import { kartenAdresse, LINK_FEHLER } from "../kern/kartenlink";
import { nein } from "../kern/pruefen";

/** Die Karte einmal holen, ohne Cookies und ohne zu sagen, von welcher Seite. Gemerkt wird der Link nicht. */
export async function karteHolen(link: string): Promise<string> {
  const adresse = kartenAdresse(link);
  const antwort = await fetch(adresse, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: AbortSignal.timeout(20_000) })
    .then(async (r) => ({ ok: r.ok, zuGross: Number(r.headers.get("content-length")) > DATEI_MAX, inhalt: r.ok ? await r.text() : "" })).catch(() => null);
  if (!antwort) return nein(navigator.onLine ? LINK_FEHLER : "Ohne Netz geht das nicht.");
  if (antwort.zuGross) return nein("Die Datei ist zu groß für eine Karte.");
  // Statt der Datei kommt eine Seite, etwa zum Anmelden: nicht freigegeben
  return !antwort.ok || /^\s*</.test(antwort.inhalt) ? nein(LINK_FEHLER) : antwort.inhalt;
}
