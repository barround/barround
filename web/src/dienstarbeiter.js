// Service Worker: legt beim Installieren die ganze App auf dem Gerät ab und liefert sie danach von dort – mit und
// ohne Netz. Die Liste der Dateien und die Fassung setzt der Bau ein (vite.config.ts).
//
// Eine neue Fassung installiert sich im Hintergrund und wartet; die App fragt, ob sie jetzt laden soll, und schickt
// dann „jetzt“. Nie still: Wer gerade bucht, wird nicht mitten im Abend neu geladen.
//
// Alle Pfade gelten ab dem Ordner, in dem diese Datei liegt; die App läuft damit unter jeder Adresse.
//
// Hier liegt nur die App. Die Abende hält sie selbst im Gerätespeicher (IndexedDB).

const FASSUNG = __FASSUNG__;
const DATEIEN = __DATEIEN__;
const KENNUNG = __KENNUNG__ + "-";
const ABLAGE = KENNUNG + FASSUNG;
const START = new URL("./", self.location).href;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(ABLAGE).then((c) => Promise.all(DATEIEN.map(async (d) => {
    // In assets/ steht die Prüfsumme im Namen: Gleicher Name heißt gleiche Datei, die liegt dann schon hier
    const da = d.startsWith("assets/") && await caches.match(new URL(d, self.location).href);
    await (da ? c.put(d, da) : c.add(new Request(d, { cache: "reload" })));
  }))));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith(KENNUNG) && n !== ABLAGE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", (e) => {
  if (e.data === "jetzt") self.skipWaiting();
  if (e.data === "fassung") e.source?.postMessage({ fassung: FASSUNG });
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  // Seitenaufrufe: immer die abgelegte App; sie kennt ihre Seiten selbst (#/…)
  if (e.request.mode === "navigate") {
    e.respondWith(caches.match(START, { cacheName: ABLAGE }).then((r) => r || fetch(e.request)));
    return;
  }
  e.respondWith(caches.match(url.origin + url.pathname, { cacheName: ABLAGE }).then((r) => r || fetch(e.request)));
});
