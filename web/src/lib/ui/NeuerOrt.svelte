<!-- Einen Ort anlegen: Name, Motiv, Lage und welche Getränkekarte dort gilt. Nur der Name muss sein. Alles bleibt hier, bis man anlegt. -->
<script lang="ts">
  import { karteUebernehmen, nameVergeben, ortAnlegen } from "../daten/aktionen";
  import { bildText, type Lage } from "../kern/himmel";
  import type { GeleseneKarte } from "../kern/kartendatei";
  import { getraenkeText } from "../kern/zahlen";
  import KarteEinlesen from "../../seiten/mehr/KarteEinlesen.svelte";
  import Blatt from "./Blatt.svelte";
  import LageWahl from "./LageWahl.svelte";
  import MotivWahl from "./MotivWahl.svelte";
  import Zeile from "./Zeile.svelte";

  let { knopf, fertig }: { knopf: string; fertig: (id: string) => void } = $props();
  let name = $state(""), motiv = $state("kneipe"), fehler = $state("");
  let lage = $state.raw<Lage | undefined>(), richtung = $state<number | null>(null), lageOffen = $state(false);
  let karte = $state.raw<GeleseneKarte | null>(null), einlesen: KarteEinlesen;
  const inhalt = $derived(karte && [karte.name, getraenkeText(karte.fassungen.at(-1)!.daten.drinks.filter((d) => !d.hidden).length)].filter(Boolean).join(" · "));

  function gewaehlt(g: GeleseneKarte) {
    karte = g;
    if (!name.trim()) name = g.name;
  }
  function anlegen(e: Event) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (nameVergeben(n)) { fehler = "Den Namen gibt es schon."; return; }
    const { id } = ortAnlegen(n, { motiv, ...(lage ? { lage } : {}), ...(richtung === null ? {} : { richtung }) });
    if (karte) karteUebernehmen(id, karte, true);
    fertig(id);
  }
</script>

<form onsubmit={anlegen}>
  <!-- svelte-ignore a11y_autofocus -->
  <label class="fd">Name<input type="text" maxlength="60" autocomplete="off" bind:value={name} oninput={() => (fehler = "")} autofocus /></label>
  <p class="fehl" role="alert">{fehler}</p>
  <MotivWahl {motiv} {lage} reihe waehlen={(m) => (motiv = m)} />
  <Zeile text="Lage und Blickrichtung" unter={bildText(lage, richtung) || "nicht angegeben"} tun={() => (lageOffen = true)} />
  <div class="fd" role="group" aria-label="Getränkekarte">Getränkekarte
    <div class="seg"><button type="button" aria-pressed={!karte} onclick={() => (karte = null)}>Standardkarte</button>
      <button type="button" aria-pressed={!!karte} onclick={() => einlesen.auswaehlen()}>Datei oder Link</button></div>
    {#if inhalt}<span class="inhalt">{inhalt}</span>{/if}
  </div>
  <button class="haupt">{knopf}</button>
</form>
<KarteEinlesen bind:this={einlesen} waehlen={gewaehlt} />
<Blatt bind:offen={lageOffen} titel="Lage und Blickrichtung">
  <LageWahl {lage} {richtung} fertig={(l, r) => { lage = l ?? lage; richtung = r; lageOffen = false; }} weg={() => { lage = undefined; richtung = null; lageOffen = false; }} />
</Blatt>

<style>
  .seg button { flex: 1; color: var(--ink); font-size: 15.5px; padding: 0 4px; white-space: nowrap; } .seg [aria-pressed="true"] { color: var(--kink); }
  .inhalt { color: var(--ink); font-size: 16px; margin: 0 4px; overflow-wrap: anywhere; }
</style>
