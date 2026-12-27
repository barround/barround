// Bau der App: Das Ergebnis sind reine Dateien, die unter jedem Pfad laufen (alle Verweise sind relativ). Dazu drei kleine Zusatzstücke: Der Name der App kommt aus src/lib/name.ts in Seitentitel und
// Manifest, und der Service Worker bekommt die Liste aller gebauten Dateien, damit die App vollständig auf dem Gerät
// landet und danach ohne Netz startet. Dazu die Inhaltsregeln (CSP): Der Browser lässt nur eigene Dateien zu, und abrufen
// kann die App außer bei sich selbst nur bei den Anbietern für Getränkekarten über einen Link (kern/kartenlink.ts), Kartenbilder und Wetter (kern/netz.ts).
import { execFileSync } from "node:child_process";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { KARTENQUELLEN } from "./src/lib/kern/kartenlink";
import { KACHELN, WETTERDIENST } from "./src/lib/kern/netz";
import { KENNUNG, NAME } from "./src/lib/name.ts";

function dateienIn(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const pfad = join(ordner, n);
    return statSync(pfad).isDirectory() ? dateienIn(pfad) : [pfad];
  });
}

// Der Git-Stand, wenn GitHub baut; am eigenen Rechner leer
const STAND = (process.env.GITHUB_SHA ?? "").slice(0, 7);
// Der Tag des letzten Commits, nicht des Baus: Sonst sähe dieselbe Fassung nach jedem Bau anders aus. Leer ohne Git
const VOM = (() => { try { return execFileSync("git", ["log", "-1", "--format=%cs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } })();

// Fassung = Prüfsumme über Quelltext, öffentliche Dateien und Paketliste: ändert sich bei jedem Update
const FASSUNG = (() => {
  const h = createHash("sha256");
  for (const f of [...dateienIn("src"), ...dateienIn("public"), "package.json", "index.html"].sort()) {
    h.update(f.replaceAll("\\", "/"));
    h.update(readFileSync(f));
  }
  return h.digest("hex").slice(0, 10);
})();

const MANIFEST = "manifest.webmanifest";
const manifest = () => readFileSync("src/" + MANIFEST, "utf8").replaceAll("%NAME%", NAME);

function name(): Plugin {
  return {
    name: "name-der-app",
    // Das Manifest entsteht erst hier, darum macht Vite seinen Verweis nicht von selbst relativ
    transformIndexHtml: { order: "post", handler: (html, { server }) => (server ? html : html.replace(`"/${MANIFEST}"`, `"./${MANIFEST}"`)).replaceAll("%NAME%", NAME) },
    generateBundle() { this.emitFile({ type: "asset", fileName: MANIFEST, source: manifest() }); },
    configureServer(server) {
      server.middlewares.use("/" + MANIFEST, (_anfrage, antwort) => {
        antwort.setHeader("Content-Type", "application/manifest+json");
        antwort.end(manifest());
      });
    },
  };
}

// GitHub Pages schickt keine eigenen Kopfzeilen, darum stehen die Regeln in der Seite selbst. Beim Entwickeln fehlen sie,
// der Entwicklungsserver braucht eingebettete Skripte.
const REGELN = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${KACHELN}`, `connect-src 'self' ${[...KARTENQUELLEN, WETTERDIENST].join(" ")}`,
  "worker-src 'self'", "manifest-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join("; ");

function inhaltsregeln(): Plugin {
  return {
    name: "inhaltsregeln",
    apply: "build",
    transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: REGELN }, injectTo: "head-prepend" }],
  };
}

function dienstarbeiter(): Plugin {
  let dateien: string[] = [];
  return {
    name: "dienstarbeiter",
    apply: "build",
    generateBundle(_optionen, bundle) {
      const gebaut = Object.keys(bundle).filter((f) => !f.endsWith(".map")); // relativ zu sw.js
      const oeffentlich = dateienIn("public").map((f) => relative("public", f).replaceAll("\\", "/"))
        .filter((f) => !f.endsWith(".md"));
      dateien = [...new Set(["./", MANIFEST, ...gebaut, ...oeffentlich])].filter((f) => f !== "index.html");
      const code = readFileSync("src/dienstarbeiter.js", "utf8")
        .replaceAll("__KENNUNG__", JSON.stringify(KENNUNG))
        .replace("__DATEIEN__", JSON.stringify(dateien))
        .replace("__FASSUNG__", JSON.stringify(FASSUNG));
      this.emitFile({ type: "asset", fileName: "sw.js", source: code });
    },
    // Fehlt auch nur eine Datei der Liste, legt der Browser gar nichts ab und die App startet ohne Netz nicht
    closeBundle() {
      const fehlt = dateien.filter((f) => !existsSync(join("dist", f)));
      if (fehlt.length) throw new Error("Im Bau fehlen Dateien für den Service Worker: " + fehlt.join(", "));
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [svelte(), name(), inhaltsregeln(), dienstarbeiter()],
  define: { __FASSUNG__: JSON.stringify(FASSUNG), __STAND__: JSON.stringify(STAND), __VOM__: JSON.stringify(VOM) },
  build: { target: "es2022", sourcemap: false, assetsInlineLimit: 0 },
  test: { include: ["tests/**/*.test.ts"] },
});
