<script lang="ts">
  import { melden } from "../../lib/daten/app.svelte";
  import { aussehen, aussehenSpeichern, FARBEN, fuehlen, kannVibrieren, type Modus } from "../../lib/daten/geraet.svelte";
  import { kannNeigen, neigenErlauben } from "../../lib/ui/neigung";
  import Titel from "../../lib/ui/Titel.svelte";
  const MODI: [Modus, string][] = [["auto", "System"], ["hell", "Hell"], ["dunkel", "Dunkel"]];
  async function kippen(an: boolean) { aussehen.kippen = an && await neigenErlauben(); aussehenSpeichern(); if (an && !aussehen.kippen) melden("Der Browser erlaubt den Bewegungssensor nicht"); }
</script>

<Titel text="Aussehen" zurueck={["mehr"]} />
<div class="zt">Helligkeit</div>
<div class="seg" role="group" aria-label="Helligkeit">
  {#each MODI as [id, name] (id)}<button aria-pressed={aussehen.modus === id} onclick={() => { aussehen.modus = id; aussehenSpeichern(); }}>{name}</button>{/each}
</div>
<div class="zt">Farbe</div>
<div class="karte"><div class="farben">
  {#each FARBEN as f (f.id)}
    <button aria-pressed={aussehen.farbe === f.id} onclick={() => { aussehen.farbe = f.id; aussehenSpeichern(); }}>
      <i style:background="linear-gradient(180deg, oklch(.86 {f.c} {f.h + 8}), oklch(.74 {f.c * 1.12} {f.h - 10}))"></i>{f.name}</button>
  {/each}
</div></div>
<div class="karte">
  <label class="fz"><span>Bewegung</span><input type="checkbox" bind:checked={() => !aussehen.ruhe, (an) => { aussehen.ruhe = !an; aussehenSpeichern(); }} /></label>
  {#if kannNeigen}
    <label class="fz"><span>Bilder kippen<small>Der Startseite, mit dem Handy</small></span><input type="checkbox" bind:checked={() => aussehen.kippen && !aussehen.ruhe, (an) => void kippen(an)} disabled={aussehen.ruhe} /></label>
  {/if}
  {#if kannVibrieren}
    <label class="fz"><span>Vibration</span><input type="checkbox" bind:checked={aussehen.vibration} onchange={() => { aussehenSpeichern(); fuehlen("buchen"); }} /></label>
  {/if}
</div>

<style>
  .seg { margin-bottom: 16px; }
  .seg button { flex: 1 1 auto; white-space: nowrap; }
  .farben { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 14px 0; }
  .farben button { min-height: 84px; border-radius: 22px; display: grid; place-items: center; align-content: center; gap: 6px; font-size: min(15px, 4vw); font-weight: 600; }
  .farben button[aria-pressed="true"] { background: var(--f2); box-shadow: inset 0 0 0 2.5px var(--akz); }
  .farben i { width: 34px; height: 34px; border-radius: 50%; }
</style>
