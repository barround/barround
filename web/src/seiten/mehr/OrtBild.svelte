<!-- Das Bild eines Orts auf der Startseite: Motiv, Lage und Blickrichtung. Die Lage ist freiwillig, wird schon vor dem Speichern auf
     rund 10 km gerundet und verlässt das Gerät nicht. -->
<script lang="ts">
  import { kannUmsehen, MOTIVNAME, motivVon } from "../../lib/bild/motive";
  import { ortBildAendern } from "../../lib/daten/aktionen";
  import { achtel, lageLesen, lageText, richtungLesen, RICHTUNGEN, richtungText, type Lage } from "../../lib/kern/himmel";
  import type { Ort } from "../../lib/kern/typen";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import MotivWahl from "../../lib/ui/MotivWahl.svelte";
  import { standort } from "../../lib/ui/standort";
  import Zeile from "../../lib/ui/Zeile.svelte";

  let { ort }: { ort: Ort } = $props();
  let motivOffen = $state(false), lageOffen = $state(false), richtungOffen = $state(false), text = $state(""), fehler = $state(""), sucht = $state(false);

  function merken(lage: Lage, richtung: number | null) {
    ortBildAendern(ort, richtung === null ? { lage } : { lage, richtung });
    lageOffen = false;
  }
  function uebernehmen(e: Event) {
    e.preventDefault();
    if (!text.trim()) return;
    const l = lageLesen(text);
    if (l) merken(l, richtungLesen(text));
    else if (/goo\.gl\//.test(text)) fehler = "Der kurze Link enthält keine Lage. Öffne ihn im Browser und kopiere die lange Adresse.";
    else fehler = "Darin steckt keine Lage. So geht es: 52,5 13,4";
  }
  async function hier() {
    sucht = true;
    const l = await standort();
    sucht = false;
    if (typeof l === "string") fehler = l; else if (lageOffen) merken(l, null);
  }
</script>

<div class="zt">Bild</div>
<div class="karte">
  <Zeile text="Motiv" wert={MOTIVNAME[motivVon(ort.motiv)]} tun={() => (motivOffen = true)} />
  <Zeile text="Lage" unter={ort.lage ? lageText(ort.lage) : "nicht angegeben"} tun={() => { text = fehler = ""; sucht = false; lageOffen = true; }} />
  {#if kannUmsehen(ort.motiv)}<Zeile text="Blickrichtung" unter={richtungText(ort.richtung, ort.lage)} tun={() => (richtungOffen = true)} />{/if}
</div>

<Blatt bind:offen={motivOffen} titel="Motiv">
  <MotivWahl motiv={motivVon(ort.motiv)} lage={ort.lage} waehlen={(motiv) => ortBildAendern(ort, { motiv })} />
  <button class="haupt fest" onclick={() => (motivOffen = false)}>Fertig</button>
</Blatt>
<Blatt bind:offen={lageOffen} titel="Lage">
  <form onsubmit={uebernehmen}>
    <label class="fd">Koordinaten oder Kartenlink<input type="text" placeholder="52,5 13,4" autocomplete="off" bind:value={text} oninput={() => (fehler = "")} /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <p class="zust">Für Sonne, Mond und Sterne, auf rund 10 km gerundet. Bleibt auf diesem Handy.</p>
    <button class="haupt">Übernehmen</button>
    <button type="button" class="neben" disabled={sucht} onclick={hier}>{sucht ? "Einen Moment …" : "Hier bin ich gerade"}</button>
    {#if ort.lage}<button type="button" class="ohne" onclick={() => { ortBildAendern(ort, { lage: undefined }); lageOffen = false; }}>Lage entfernen</button>{/if}
  </form>
</Blatt>
<Blatt bind:offen={richtungOffen} titel="Blickrichtung">
  <div class="chips um">
    {#each RICHTUNGEN as r, k (r)}<button class="chip" aria-pressed={ort.richtung != null && achtel(ort.richtung) === k} onclick={() => ortBildAendern(ort, { richtung: k * 45 })}>{r}</button>{/each}
    <button class="chip" aria-pressed={ort.richtung == null} onclick={() => ortBildAendern(ort, { richtung: undefined })}>Von selbst</button>
  </div>
  <button class="haupt" onclick={() => (richtungOffen = false)}>Fertig</button>
</Blatt>

<style>
  .fest { position: sticky; bottom: max(20px, env(safe-area-inset-bottom)); }
</style>
