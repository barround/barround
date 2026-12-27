<!-- Womit gemischt? Dann die Größe. Voran steht, womit man es zuletzt hatte. -->
<script lang="ts">
  import { daten } from "../../lib/daten/app.svelte";
  import { mischer, mischName, mischungMit, waehlen, type Gewaehlt } from "../../lib/kern/karte";
  import { fest } from "../../lib/kern/text";
  import type { Getraenk, KartenDaten } from "../../lib/kern/typen";
  import { juengste } from "../../lib/kern/zahlen";
  import { cent, euro } from "../../lib/kern/zeit";
  import { untrack } from "svelte";

  let { karte, g, vor, nehmen }: { karte: KartenDaten; g: Getraenk; vor?: string | null; nehmen: (was: Gewaehlt) => void } = $props();
  const zuerst = untrack(() => vor ?? juengste(daten.buchungen.filter((b) => b.getraenk_id === g.id && b.mischer_id !== null))?.mischer_id ?? "");
  let womitId = $state(zuerst), alleZeigen = $state(false);
  const alle = $derived(mischer(karte).sort((a, b) => Number(b.id === zuerst) - Number(a.id === zuerst) || a.name.localeCompare(b.name, "de")));
  const womit = $derived(alle.find((d) => d.id === womitId) ?? null);
</script>

<div class="chips um">
  <button type="button" class="chip" aria-pressed={!womit} onclick={() => (womitId = "")}>Egal</button>
  {#each alleZeigen || alle.length <= 12 ? alle : alle.slice(0, 8) as d (d.id)}<button type="button" class="chip" aria-pressed={d.id === womitId} onclick={() => (womitId = d.id)}>{d.name}</button>{/each}
  {#if !alleZeigen && alle.length > 12}<button type="button" class="chip" onclick={() => (alleZeigen = true)}>Alle {alle.length}</button>{/if}
</div>
<div class="misch">
  {#each mischungMit(karte, g, womit)?.sizes ?? [] as s, i (i)}
    <button type="button" aria-label="{mischName(g, womit)} {s.label}" onclick={() => nehmen(waehlen(karte, g, s, womit))}><small>{fest(s.label)}</small>{s.price === null ? "Preis?" : euro(cent(s.price))}</button>
  {/each}
</div>

<style>
  .misch { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 12px; position: sticky; bottom: max(20px, env(safe-area-inset-bottom)); }
  .misch button { text-align: center; min-height: 76px; border-radius: 24px; background: linear-gradient(180deg, var(--k1), var(--k2)); color: var(--kink);
    font: 680 20px/1.25 var(--gross); }
  small { display: block; font-size: 16px; font-weight: 560; }
</style>
