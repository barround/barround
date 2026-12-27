<!-- Rahmen der App: der erste Start, die Seiten und der Balken, wenn das Gerät nichts mehr speichert. -->
<script lang="ts">
  import { onMount, type Component } from "svelte";
  import { vonSelbstBeenden } from "./lib/daten/aktionen";
  import { ablegen, app, daten, melden } from "./lib/daten/app.svelte";
  import { dienstarbeiterAnmelden } from "./lib/daten/fassung.svelte";
  import { aussehenAnwenden } from "./lib/daten/geraet.svelte";
  import { zugang } from "./lib/daten/zugang.svelte";
  import { sicherungText } from "./lib/daten/sicherung.svelte";
  import { uhrzeit } from "./lib/kern/zeit";
  import Blatt from "./lib/ui/Blatt.svelte";
  import Sichern from "./lib/ui/Sichern.svelte";
  import Symbol from "./lib/ui/Symbol.svelte";
  import { weg } from "./lib/weg.svelte";
  import Aendern from "./seiten/Aendern.svelte";
  import AbendSeite from "./seiten/rueckblick/AbendSeite.svelte";
  import Abende from "./seiten/rueckblick/Abende.svelte";
  import Rueckblick from "./seiten/rueckblick/Rueckblick.svelte";
  import Fehler from "./seiten/Fehler.svelte";
  import Fremd from "./seiten/Fremd.svelte";
  import Heute from "./seiten/Heute.svelte";
  import Karte from "./seiten/Karte.svelte";
  import Mehr from "./seiten/Mehr.svelte";
  import OrtSeite from "./seiten/OrtSeite.svelte";
  import Start from "./seiten/Start.svelte";
  import Zahlen from "./seiten/Zahlen.svelte";
  import Zugang from "./seiten/Zugang.svelte";

  const SEITEN: Record<string, Component> = { ort: OrtSeite, heute: Heute, karte: Karte, zahlen: Zahlen, rueckblick: Rueckblick, abende: Abende, abend: AbendSeite,
    aendern: Aendern, mehr: Mehr, start: Start, zugang: Zugang, fremd: Fremd, fehler: Fehler };
  const seite = $derived.by(() => {
    if (app.status === "laden") return "";
    if (app.fremd) return "fremd";
    if (app.status !== "bereit") return app.status !== "neu" ? "fehler" : zugang.offen ? "start" : "zugang";
    const [a, b] = weg.teile;
    // Ohne Abend und ohne Ort gibt es nichts zu buchen
    if ((a === "heute" || a === "karte") && !daten.laufend && app.ortWahl === null) return "ort";
    if (a === "rueckblick" && (b === "abend" || b === "abende")) return b;
    return Object.hasOwn(SEITEN, a) && !["start", "zugang", "fremd", "fehler", "abend", "abende"].includes(a) ? a : "heute";
  });
  const kennung = $derived(seite + "/" + (["abend", "mehr", "aendern", "karte"].includes(seite) ? weg.teile.join("/") : ""));
  const Seite = $derived(SEITEN[seite]);

  // Eine neue Seite kommt sanft herein; was später auf ihr dazukommt, nicht
  let neu = $state(false);
  $effect(() => {
    void kennung;
    neu = true;
    const uhr = setTimeout(() => (neu = false), 300);
    return () => clearTimeout(uhr);
  });

  onMount(() => {
    const tick = () => {
      if (app.fremd || app.status !== "bereit") return;
      app.jetzt = Date.now();
      vonSelbstBeenden();
      // Ist der Speicher voll, versucht es die App von selbst weiter
      if (app.ungespeichertSeit) ablegen();
    };
    const uhr = setInterval(tick, 15_000);
    const sichtbar = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", sichtbar);
    const licht = matchMedia("(prefers-color-scheme: light)"), ruhe = matchMedia("(prefers-reduced-motion: reduce)");
    licht.addEventListener("change", aussehenAnwenden);
    ruhe.addEventListener("change", aussehenAnwenden);
    return () => {
      clearInterval(uhr);
      document.removeEventListener("visibilitychange", sichtbar);
      licht.removeEventListener("change", aussehenAnwenden);
      ruhe.removeEventListener("change", aussehenAnwenden);
    };
  });
  $effect(aussehenAnwenden);
  $effect(() => { if (app.status === "bereit") { vonSelbstBeenden(); dienstarbeiterAnmelden(); } });

  let sichern: Sichern, vollOffen = $state(false), vollFehler = $state("");
  async function nochmal() {
    vollFehler = "";
    if (await ablegen()) { vollOffen = false; melden("Gespeichert"); }
    else vollFehler = "Es geht immer noch nicht.";
  }
</script>

<div class="app" class:neuseite={neu}>
  {#if app.ungespeichertSeit && !app.fremd}
    <button class="warn" onclick={() => { vollFehler = ""; vollOffen = true; }}><span>Seit {uhrzeit(app.ungespeichertSeit)} wird nichts gespeichert</span><Symbol bild="rechts" /></button>
  {/if}
  {#key kennung}{#if Seite}<Seite />{/if}{/key}
  {#if app.meldung}<div class="ruf" role="status">{app.meldung}</div>{/if}
</div>

<Blatt bind:offen={vollOffen} titel="Nicht gespeichert">
  <p>Dieses Handy nimmt nichts mehr an, meist weil kein Platz mehr ist. Was du seit {uhrzeit(app.ungespeichertSeit ?? app.jetzt)} gebucht oder geändert
    hast, ist weg, sobald die App zugeht.</p>
  <p class="fehl" role="alert">{vollFehler}</p>
  <div class="karte"><div class="fz"><span>Letzte Sicherung<small>{sicherungText()}</small></span></div></div>
  <button class="haupt" onclick={() => { vollOffen = false; sichern.sichern(); }}>Sicherung weitergeben</button>
  <button class="neben" onclick={nochmal}>Nochmal versuchen</button>
</Blatt>
<Sichern bind:this={sichern} nurTeilen />

<style>
  .warn { flex: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 52px; z-index: 3; position: relative;
    padding: max(10px, env(safe-area-inset-top)) 20px 10px; background: var(--rot); color: #fff; font-weight: 600; }
  .ruf { pointer-events: none; position: absolute; z-index: 7; left: 16px; right: 16px; bottom: calc(158px + env(safe-area-inset-bottom)); min-height: 52px;
    border-radius: 26px; padding: 12px 20px; background: var(--ink); color: var(--bg); font-weight: 600; text-align: center; animation: hoch .2s; }
  @keyframes hoch { from { transform: translateY(40px); opacity: 0; } }
</style>
