// Die Abfrage vor dem ersten Start: Wer die App nur einem festen Kreis zeigen will, stellt einen Satz davor. Das ist eine
// Schranke, kein Tresor: Der Quelltext ist offen, hinter dem Satz liegt nichts Geheimes. Ausgeliefert wird nur eine Prüfsumme.

export interface Zugang { salz: string; runden: number; summe: string }

/** Groß und klein, Leerzeichen, Satzzeichen und Akzente zählen nicht, „ä“ ist dasselbe wie „ae“. */
export const satzOrdnen = (satz: string): string => satz.normalize("NFC").toLowerCase()
  .replaceAll("ä", "ae").replaceAll("ö", "oe").replaceAll("ü", "ue").replaceAll("ß", "ss")
  .normalize("NFD").replace(/[^a-z0-9]/g, "");

export async function pruefsumme(satz: string, salz: string, runden: number): Promise<string> {
  const text = new TextEncoder();
  const roh = await crypto.subtle.importKey("raw", text.encode(satzOrdnen(satz)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: text.encode(salz), iterations: runden }, roh, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const satzPasst = async (satz: string, z: Zugang): Promise<boolean> =>
  satzOrdnen(satz) !== "" && (await pruefsumme(satz, z.salz, z.runden)) === z.summe;
