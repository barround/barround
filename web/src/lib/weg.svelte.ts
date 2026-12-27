// Seiten über den Teil hinter „#“: #/heute, #/karte, #/zahlen, #/rueckblick/abend/ID, #/mehr/budget …
// So funktioniert „Zurück“ im Browser und am Handy, und jede Seite lässt sich offline öffnen.

function lesen(): string[] {
  const teile = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  return teile.length ? teile : ["heute"];
}

export const weg = $state({ teile: lesen() });

addEventListener("hashchange", () => { weg.teile = lesen(); });

export function gehe(...teile: string[]): void {
  location.hash = "#/" + teile.map(encodeURIComponent).join("/");
}
