// Karten über einen Link: aus einem Freigabelink wird die Adresse, unter der die Datei selbst liegt. Es gehen nur Anbieter, die
// einer fremden Webseite den Abruf erlauben (CORS). Google Drive erlaubt es für Dateien nicht, für Google-Dokumente schon.
import { nein } from "./pruefen";

/** Die einzigen fremden Adressen, die die Inhaltsregeln der App zulassen (vite.config.ts). Wer einen eigenen Server nehmen will,
 * trägt ihn hier und unten ein; er muss `Access-Control-Allow-Origin` senden. */
export const KARTENQUELLEN = ["https://gist.githubusercontent.com", "https://raw.githubusercontent.com", "https://docs.google.com",
  "https://*.googleusercontent.com", "https://*.dropboxusercontent.com"];

export const LINK_FEHLER = "Unter dem Link liegt keine freigegebene Karte.";

/** Wirft `DateiFehler`, wenn es von dort nicht geht. */
export function kartenAdresse(eingabe: string): string {
  let u: URL;
  try { u = new URL(eingabe.trim()); } catch { return nein("Das ist kein Link."); }
  if (u.protocol !== "https:" || u.username || u.port) return nein("Der Link muss mit https:// anfangen.");
  const teile = u.pathname.split("/").filter(Boolean);
  switch (u.hostname) {
    case "gist.githubusercontent.com": case "raw.githubusercontent.com": case "dl.dropboxusercontent.com": return u.href;
    case "gist.github.com": if (teile.length >= 2) return `https://gist.githubusercontent.com/${teile[0]}/${teile[1]}/raw`; break;
    case "github.com": if (teile[2] === "blob" && teile.length > 4) return `https://raw.githubusercontent.com/${[...teile.slice(0, 2), ...teile.slice(3)].join("/")}`; break;
    case "www.dropbox.com": case "dropbox.com":
      u.hostname = "dl.dropboxusercontent.com";
      u.searchParams.delete("dl");
      return u.href;
    case "docs.google.com": { const id = /^\/document\/(?:u\/\d+\/)?d\/([\w-]{20,})/.exec(u.pathname)?.[1]; if (id) return `https://docs.google.com/document/d/${id}/export?format=txt`; break; }
    case "drive.google.com": return nein("Google Drive gibt Dateien nicht heraus. Als Google-Dokument geht es.");
  }
  return nein("Es gehen Links von Dropbox, GitHub und Google-Dokumenten.");
}
