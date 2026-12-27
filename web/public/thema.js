// Läuft vor allem anderen: Farbe und Hell/Dunkel aus dem Gerät, damit beim Start nichts umspringt.
try {
  var w = document.documentElement, f = localStorage.getItem("bar-tracker.farbe") || "bernstein",
      m = localStorage.getItem("bar-tracker.modus") || "auto";
  w.dataset.farbe = f;
  w.dataset.modus = m === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "hell" : "dunkel") : m;
} catch (e) {}
// Bis unter Status- und Gestenleiste zeichnen. Nur nicht nach dem Neuladen auf Android (so kommt ein Update herein): Dort weiß Chrome nicht
// verlässlich, wie hoch die beiden sind, und die App bleibt dazwischen.
var android = /Android/.test(navigator.userAgent);
try {
  if (!android || performance.getEntriesByType("navigation")[0].type !== "reload")
    document.querySelector("meta[name=viewport]").content += ", viewport-fit=cover";
} catch (e) {}
// Nach dem Neuladen einer installierten App hält Chrome auf Android eine Adressleiste für eingeklappt, die es dort nicht gibt, und 100dvh ist um sie
// zu hoch: Die Leiste unten rutscht aus dem Bild. Darum nimmt stil/grund.css dort die kleinste der Höhen.
if (android) {
  var messen = function () { if (innerHeight > 200) document.documentElement.style.setProperty("--hoch", innerHeight + "px"); };
  document.documentElement.dataset.android = "";
  addEventListener("load", messen);
  addEventListener("resize", messen);
  document.addEventListener("visibilitychange", messen);
}
