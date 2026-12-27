<!-- Lage und Blickrichtung in einem: Das Gebäude kommt in die Mitte des Kreises, der Punkt am Rand dorthin, wo man davorsteht; der
     Pfeil zeigt von dort aufs Gebäude. Der Kreis geht auch ohne Kartenbild, das kommt erst nach dem Tippen von OpenStreetMap. -->
<script lang="ts">
  import type { Map as Karte } from "leaflet";
  import { onMount } from "svelte";
  import { lokal, lokalSetzen } from "../daten/app.svelte";
  import { achtel, lageRunden, lageText, MITTE, richtungLesen, RICHTUNGEN, stelleLesen, type Lage } from "../kern/himmel";
  import { KACHELN } from "../kern/netz";
  import { stelle } from "./standort";
  import Symbol from "./Symbol.svelte";

  let { lage, richtung, fertig, weg }: { lage?: Lage; richtung?: number | null; fertig: (lage: Lage | null, richtung: number | null) => void; weg: () => void } = $props();

  // Die genaue Stelle bleibt hier im Fenster; hinaus gibt es nur die gerundete Lage
  // svelte-ignore state_referenced_locally (das Blatt baut die Wahl bei jedem Öffnen neu)
  let punkt = $state.raw<[number, number] | null>(lage ?? null), blick = $state<number | null>(richtung ?? null);
  let bild = $state(lokal("kartenbild") === "an"), sucht = $state(false), fehler = $state(""), text = $state(""), tippen = $state(false);
  const gerundet = $derived(punkt && lageRunden(...punkt)), zeigt = $derived(blick ?? ((punkt?.[0] ?? 1) < 0 ? 0 : 180));

  let feld: HTMLElement, ring: HTMLElement, karte: Karte | null = null, springt = false, da = true;
  onMount(() => {
    if (bild) void laden();
    const groesse = new ResizeObserver(() => karte?.invalidateSize({ pan: false }));
    groesse.observe(feld);
    return () => { da = false; groesse.disconnect(); karte?.remove(); };
  });
  async function laden() {
    bild = true;
    lokalSetzen("kartenbild", "an");
    try {
      const L = await import("./leaflet");
      if (!da || karte) return;
      // Vergrößert wird um die Mitte, sonst rutscht das Gebäude aus dem Kreis
      const k = L.map(feld, { zoomControl: false, attributionControl: false, touchZoom: "center", scrollWheelZoom: "center", doubleClickZoom: "center", worldCopyJump: true, minZoom: 3, maxZoom: 19 });
      L.control.attribution({ prefix: false }).addTo(k);
      L.control.zoom({ zoomInTitle: "Näher", zoomOutTitle: "Weiter weg" }).addTo(k);
      L.tileLayer(KACHELN + "/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a>' })
        .on("tileerror", () => { if (!navigator.onLine) fehler = "Ohne Netz gibt es kein Kartenbild."; }).addTo(k);
      k.setView(punkt ?? MITTE, punkt ? (punkt === lage ? 12 : 18) : 5);
      k.on("move", () => { if (!springt) { const m = k.getCenter().wrap(); punkt = [m.lat, m.lng]; } });
      karte = k;
    } catch (e) { console.warn("Kartenbild", e); fehler = "Das Kartenbild geht gerade nicht."; }
  }
  function hin(p: [number, number]) {
    punkt = p;
    springt = true;
    karte?.setView(p, 18, { animate: false });
    springt = false;
  }
  async function hier() {
    if (sucht) return;
    sucht = true;
    fehler = "";
    const s = await stelle(true);
    sucht = false;
    if (!da) return;
    if (typeof s === "string") fehler = s; else hin(s);
  }
  /** Wahr, wenn nichts Unlesbares im Feld steht. */
  function lesen(): boolean {
    if (!text.trim()) return true;
    const s = stelleLesen(text);
    if (s) { blick = richtungLesen(text) ?? blick; hin(s); text = fehler = ""; return true; }
    fehler = /goo\.gl\//.test(text) ? "Der kurze Link enthält keine Lage. Öffne ihn im Browser und kopiere die lange Adresse." : "Darin steckt keine Lage. So geht es: 52,5 13,4";
    return false;
  }
  function uebernehmen(e: Event) { e.preventDefault(); if (lesen()) fertig(gerundet, blick); }

  function drehen(e: PointerEvent) {
    const r = ring.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    blick = Math.round((Math.atan2(x, -y) * 180) / Math.PI + 540) % 360;
  }
  function taste(e: KeyboardEvent) {
    const d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key];
    if (d) { e.preventDefault(); blick = (zeigt + d + 360) % 360; }
  }
</script>

<form onsubmit={uebernehmen}>
  <div class="feld" class:leer={!bild}>
    <div class="karte" bind:this={feld} role="group" aria-label="Karte"></div>
    <div class="ring" bind:this={ring} style:transform="rotate({zeigt + 180}deg)">
      <svg viewBox="-100 -100 200 200" aria-hidden="true"><g class="saum"><circle r="74" /><path d="M0-50V-17M-9-29L0-16 9-29" /></g><g><circle r="74" /><path d="M0-50V-17M-9-29L0-16 9-29" /></g><circle class="mitte" r="5" /></svg>
      <!-- Zieht man den Punkt, soll sich weder die Karte noch das Blatt mitbewegen -->
      <button type="button" class="griff" role="slider" aria-label="Blickrichtung" aria-valuemin="0" aria-valuemax="359" aria-valuenow={zeigt} aria-valuetext={RICHTUNGEN[achtel(zeigt)]} onkeydown={taste}
        onpointerdown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }} onpointermove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) drehen(e); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true" style:transform="rotate({-zeigt - 180}deg)"><circle cx="12" cy="7.5" r="3.5" /><path d="M5.500 20a6.500 6.500 0 0 1 13 0z" /></svg></button>
    </div>
    <i class="nord" aria-hidden="true">N</i>
    <button type="button" class="hier" aria-label="Hier bin ich gerade" aria-busy={sucht} onclick={hier}><Symbol bild="hier" /></button>
  </div>
  <p class="stand" aria-live="polite"><b>Blick nach {RICHTUNGEN[achtel(zeigt)]}</b><span>{sucht ? "Einen Moment …" : gerundet ? lageText(gerundet) : "Lage fehlt noch"}</span></p>
  <p class="fehl" role="alert">{fehler}</p>
  {#if !bild}
    <p class="zust">Das Kartenbild kommt von OpenStreetMap. Dort sieht man deine IP-Adresse und den Ausschnitt, den du ansiehst.</p>
    <button type="button" class="neben" onclick={laden}>Karte laden</button>
  {/if}
  {#if tippen}<label class="fd">Koordinaten oder Kartenlink<input type="text" placeholder="52,5 13,4" autocomplete="off" bind:value={text} oninput={() => (fehler = "")} onchange={lesen} /></label>{/if}
  <p class="zust">Gespeichert wird die Lage auf rund 10 km gerundet.</p>
  <button class="haupt" disabled={!gerundet && blick === null && !text.trim()}>Übernehmen</button>
  <div class="mehr">
    {#if !tippen}<button type="button" class="ohne" onclick={() => (tippen = true)}>Koordinaten</button>{/if}
    {#if lage}<button type="button" class="ohne" onclick={weg}>Lage entfernen</button>{/if}
  </div>
</form>

<style>
  .feld { position: relative; height: min(330px, 46dvh); min-height: 236px; border-radius: 24px; overflow: hidden; background: var(--f2); isolation: isolate; }
  .karte { position: absolute; inset: 0; margin: 0; padding: 0; border-radius: 0; background: var(--f2); box-shadow: none; font: inherit; z-index: 0; }
  .leer .karte { visibility: hidden; }
  .ring { position: absolute; z-index: 1; left: 50%; top: 50%; width: 220px; height: 220px; margin: -110px; pointer-events: none; }
  .ring > svg { width: 100%; height: 100%; fill: none; stroke: #e8590c; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; }
  .leer .ring > svg { stroke: var(--akz); } .leer .saum { display: none; }
  .ring .saum { stroke: #fff; stroke-width: 8; opacity: .85; } .ring .mitte { fill: #e8590c; stroke: #fff; stroke-width: 2.500; } .leer .ring .mitte { fill: var(--akz); stroke: none; }
  .griff { position: absolute; left: 50%; top: 0; width: 56px; height: 56px; margin: 0 -28px; display: grid; place-items: center; pointer-events: auto; touch-action: none; cursor: grab; }
  .griff::before { content: ""; position: absolute; inset: 7px; border-radius: 50%; background: #e8590c; box-shadow: 0 0 0 3px #fff, 0 3px 10px rgb(0 0 0 / .4); }
  .griff:active { cursor: grabbing; } .griff svg { position: relative; width: 24px; height: 24px; fill: #fff; }
  .nord { position: absolute; z-index: 1; top: 12px; left: 50%; translate: -50%; width: 26px; height: 26px; border-radius: 13px; display: none; place-items: center; font: 700 14px/1 var(--gross); }
  .leer .nord { display: grid; color: var(--ink2); top: 4px; }
  .hier { position: absolute; z-index: 2; right: 10px; top: 10px; width: 48px; height: 48px; border-radius: 24px; display: grid; place-items: center; color: #16130f; background: #fff; box-shadow: 0 2px 10px rgb(0 0 0 / .35); }
  .hier[aria-busy="true"] { opacity: .6; }
  .feld :global(.leaflet-bar) { border: 0; box-shadow: 0 2px 10px rgb(0 0 0 / .35); border-radius: 24px; overflow: hidden; }
  .feld :global(.leaflet-bar a) { width: 48px; height: 44px; line-height: 42px; font-size: 24px; color: #16130f; background: #fff; border-radius: 0; }
  .feld :global(.leaflet-control-attribution) { font-size: 12px; padding: 2px 8px; color: #333; }
  .stand { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; margin: 0 4px; } .stand span { color: var(--ink2); font-size: 16px; } .stand b { font-weight: 620; }
  .mehr { display: flex; } .mehr:empty { display: none; }
</style>
