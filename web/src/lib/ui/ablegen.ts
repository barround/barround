/** Dateien, die hinausgehen, enden auf „.txt“, weil sich „.json“ in vielen Browsern nicht teilen lässt. */
export const textdatei = (text: string, name: string): File => new File([text], name + ".txt", { type: "text/plain" });
export const teilbar = (datei: File): boolean => !!navigator.canShare?.({ files: [datei] });
/** Das Teilen-Menü des Handys. Geht nur direkt nach einem Tippen, die Datei muss also schon fertig sein. */
export async function teilen(datei: File): Promise<"ja" | "abgebrochen" | "ging nicht"> {
  try { await navigator.share({ files: [datei] }); return "ja"; } catch (e) {
    if ((e as Error).name === "AbortError") return "abgebrochen";
    console.warn("Teilen", e);
    return "ging nicht";
  }
}
export const TEILEN_FEHLER = "Das Teilen-Menü hat die Datei nicht angenommen.";

/** Eine Datei in die Downloads legen. Ob sie wirklich angekommen ist, erfährt die App nicht. */
export function ablegen(inhalt: Blob, name: string): void {
  const url = URL.createObjectURL(inhalt), a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
