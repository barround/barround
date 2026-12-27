<script lang="ts">
  import { kartenStand, nameVergeben, ortAnlegen } from "../../lib/daten/aktionen";
  import { daten } from "../../lib/daten/app.svelte";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Hierbin from "../../lib/ui/Hierbin.svelte";
  import MotivWahl from "../../lib/ui/MotivWahl.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import KarteEinlesen from "./KarteEinlesen.svelte";

  let einlesen: KarteEinlesen, hierbin = $state<Hierbin>();
  let offen = $state(false), name = $state(""), motiv = $state("kneipe"), fehler = $state("");
  function anlegen(e: Event) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (nameVergeben(n)) { fehler = "Den Namen gibt es schon."; return; }
    hierbin?.fuerOrt(ortAnlegen(n, motiv).id);
    offen = false;
  }
</script>

<Titel text="Orte und Karten" zurueck={["mehr"]} />
{#if daten.offeneOrte.length}
  <div class="karte">{#each daten.offeneOrte as o (o.id)}<Zeile text={o.name} unter={kartenStand(o.id)} tun={() => gehe("mehr", "ort", o.id)} />{/each}</div>
{/if}
<div class="reihe gleich"><button class="neben" onclick={() => { name = fehler = ""; motiv = "kneipe"; offen = true; }}><Symbol bild="plus" />Neuer Ort</button>
  <button class="neben" onclick={() => einlesen.auswaehlen()}>Karte aus Datei</button></div>
<KarteEinlesen bind:this={einlesen} fertig={(id) => gehe("mehr", "ort", id)} />

<Blatt bind:offen titel="Neuer Ort">
  <form onsubmit={anlegen}>
    <!-- svelte-ignore a11y_autofocus -->
    <label class="fd">Name<input type="text" maxlength="60" bind:value={name} oninput={() => (fehler = "")} autofocus /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <MotivWahl {motiv} reihe waehlen={(m) => (motiv = m)} />
    <Hierbin bind:this={hierbin} />
    <button class="haupt">Anlegen</button>
  </form>
</Blatt>
