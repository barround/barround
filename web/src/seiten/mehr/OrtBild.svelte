<!-- Das Bild eines Orts auf der Startseite: Motiv, Lage, Blickrichtung und Wetter. Alles außer dem Motiv ist freiwillig. Die Lage wird schon
     vor dem Speichern auf rund 10 km gerundet; hinaus geht sie nur, wenn man das echte Wetter einschaltet. -->
<script lang="ts">
  import { MOTIVNAME, motivVon } from "../../lib/bild/motive";
  import { ortBildAendern } from "../../lib/daten/aktionen";
  import { app } from "../../lib/daten/app.svelte";
  import { wetterHolen, wetterVon } from "../../lib/daten/wetter.svelte";
  import { achtel, lageText, RICHTUNGEN } from "../../lib/kern/himmel";
  import type { Ort } from "../../lib/kern/typen";
  import { wetterText } from "../../lib/kern/wetter";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import LageWahl from "../../lib/ui/LageWahl.svelte";
  import MotivWahl from "../../lib/ui/MotivWahl.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";

  let { ort }: { ort: Ort } = $props();
  let motivOffen = $state(false), lageOffen = $state(false);
  const wo = $derived([ort.lage && lageText(ort.lage), ort.richtung != null && "Blick nach " + RICHTUNGEN[achtel(ort.richtung)]].filter(Boolean).join(", "));
  const wetter = $derived(wetterVon(ort, app.jetzt));
  $effect(() => { if (app.jetzt && ort.wetter && ort.lage) void wetterHolen(ort.lage); });
</script>

<div class="zt">Bild</div>
<div class="karte">
  <Zeile text="Motiv" wert={MOTIVNAME[motivVon(ort.motiv)]} tun={() => (motivOffen = true)} />
  <Zeile text="Lage und Blickrichtung" unter={wo || "nicht angegeben"} tun={() => (lageOffen = true)} />
  {#if ort.lage}
    <label class="fz"><span>Echtes Wetter<small>{wetter ? wetterText(wetter) : "Von Open-Meteo. Dort sieht man deine IP-Adresse und die gerundete Lage."}</small></span>
      <input type="checkbox" bind:checked={() => !!ort.wetter, (an) => ortBildAendern(ort, { wetter: an || undefined })} /></label>
  {/if}
</div>
{#if ort.lage && ort.wetter}<p class="quelle"><a href="https://open-meteo.com/" target="_blank" rel="noopener">Wetterdaten von Open-Meteo.com</a> (CC BY 4.0)</p>{/if}

<Blatt bind:offen={motivOffen} titel="Motiv">
  <MotivWahl motiv={motivVon(ort.motiv)} lage={ort.lage} waehlen={(motiv) => ortBildAendern(ort, { motiv })} />
  <button class="haupt fest" onclick={() => (motivOffen = false)}>Fertig</button>
</Blatt>
<Blatt bind:offen={lageOffen} titel="Lage und Blickrichtung">
  <LageWahl lage={ort.lage} richtung={ort.richtung} fertig={(lage, richtung) => { ortBildAendern(ort, { ...(lage ? { lage } : {}), ...(richtung === null ? {} : { richtung }) }); lageOffen = false; }}
    weg={() => { ortBildAendern(ort, { lage: undefined, richtung: undefined, wetter: undefined }); lageOffen = false; }} />
</Blatt>

<style>
  .fest { position: sticky; bottom: max(20px, env(safe-area-inset-bottom)); }
  .quelle { margin: -6px 4px 16px; font-size: 14px; color: var(--ink2); } .quelle a { color: inherit; }
</style>
