<!-- Ein Motiv aussuchen: alle achtzehn als kleine Bilder, als Reihe zum Schieben oder nach Gruppen. -->
<script lang="ts">
  import { GRUPPEN } from "../bild/motive";
  import type { Lage } from "../kern/himmel";
  import Ortsbild from "./Ortsbild.svelte";
  let { motiv, lage, reihe = false, waehlen }: { motiv: string; lage?: Lage; reihe?: boolean; waehlen: (m: string) => void } = $props();
  const zeit = Date.now();
</script>

<div class="wahl" class:reihe role="group" aria-label="Motiv">
  {#each GRUPPEN as g (g.name)}
    {#if !reihe}<h4>{g.name}</h4>{/if}
    {#each Object.entries(g.motive) as [id, name] (id)}
      <button type="button" aria-pressed={id === motiv} onclick={() => waehlen(id)}><i><Ortsbild motiv={id} {lage} {zeit} steht /></i>{name}</button>
    {/each}
  {/each}
</div>

<style>
  .wahl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px 10px; }
  h4 { grid-column: 1 / -1; margin: 10px 0 -4px; font-size: 15px; font-weight: 400; color: var(--ink2); } h4:first-child { margin-top: 0; }
  button { min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; align-content: start; font-size: 13.5px; line-height: 1.25;
    color: var(--ink2); overflow-wrap: anywhere; hyphens: auto; }
  i { display: block; aspect-ratio: 4 / 5; border-radius: 18px; overflow: hidden; position: relative; outline: 2.5px solid transparent; outline-offset: 2.5px; }
  i :global(svg) { position: absolute; inset: 0; width: 100%; height: 100%; }
  [aria-pressed="true"] { color: var(--ink); font-weight: 620; } [aria-pressed="true"] i { outline-color: var(--akz); }
  .reihe { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; margin: 0 -20px; padding: 5px 20px; }
  .reihe::-webkit-scrollbar { display: none; }
  .reihe button { flex: 0 0 84px; font-size: 13px; }
</style>
