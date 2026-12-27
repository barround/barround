<script lang="ts">
  import { kartenStand } from "../../lib/daten/aktionen";
  import { daten } from "../../lib/daten/app.svelte";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import NeuerOrt from "../../lib/ui/NeuerOrt.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import KarteEinlesen from "./KarteEinlesen.svelte";

  let einlesen: KarteEinlesen, offen = $state(false);
</script>

<Titel text="Orte und Karten" zurueck={["mehr"]} />
{#if daten.offeneOrte.length}
  <div class="karte">{#each daten.offeneOrte as o (o.id)}<Zeile text={o.name} unter={kartenStand(o.id)} tun={() => gehe("mehr", "ort", o.id)} />{/each}</div>
{/if}
<div class="reihe gleich"><button class="neben" onclick={() => (offen = true)}><Symbol bild="plus" />Neuer Ort</button>
  <button class="neben" onclick={() => einlesen.auswaehlen()}>Karte einlesen</button></div>
<KarteEinlesen bind:this={einlesen} fertig={(id) => gehe("mehr", "ort", id)} />
<Blatt bind:offen titel="Neuer Ort"><NeuerOrt knopf="Anlegen" fertig={() => (offen = false)} /></Blatt>
