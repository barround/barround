// Läuft vor allem anderen: Farbe und Hell/Dunkel aus dem Gerät, damit beim Start nichts umspringt.
try {
  var w = document.documentElement, f = localStorage.getItem("bar-tracker.farbe") || "bernstein",
      m = localStorage.getItem("bar-tracker.modus") || "auto";
  w.dataset.farbe = f;
  w.dataset.modus = m === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "hell" : "dunkel") : m;
} catch (e) {}
// Bis unter Status- und Gestenleiste zeichnen. Nur nicht nach dem Neuladen auf Android (so kommt ein Update herein): Dort rutscht die installierte
// App sonst nach unten und die Leiste aus dem Bild, bis man sie neu öffnet.
try {
  if (!/Android/.test(navigator.userAgent) || performance.getEntriesByType("navigation")[0].type !== "reload")
    document.querySelector("meta[name=viewport]").content += ", viewport-fit=cover";
} catch (e) {}
