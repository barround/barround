// Läuft vor allem anderen: Farbe und Hell/Dunkel aus dem Gerät, damit beim Start nichts umspringt.
try {
  var w = document.documentElement, f = localStorage.getItem("bar-tracker.farbe") || "bernstein",
      m = localStorage.getItem("bar-tracker.modus") || "auto";
  w.dataset.farbe = f;
  w.dataset.modus = m === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "hell" : "dunkel") : m;
} catch (e) {}
