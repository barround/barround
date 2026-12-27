<!-- Strichliste wie auf dem Bierdeckel, in Fünferbündeln. `neu`: Der letzte Strich wird gerade gezogen. -->
<script lang="ts">
  let { anzahl, neu = false }: { anzahl: number; neu?: boolean } = $props();
  const buendel = $derived(Array.from({ length: Math.ceil(anzahl / 5) }, (_, i) => Math.min(5, anzahl - i * 5)));
</script>

<span role="img" aria-label="{anzahl} mal">
  {#each buendel as n, i (i)}
    {@const w = n === 5 ? 36 : n * 8 + 1}
    <svg class:neu={neu && i === buendel.length - 1} viewBox="0 0 {w} 22" width={w * 0.91}>
      {#each { length: Math.min(n, 4) } as _, j (j)}<path d="M{4 + j * 8} 2.5l-1 17" />{/each}
      {#if n === 5}<path d="M2 17L33 5" />{/if}
    </svg>
  {/each}
</span>

<style>
  span { display: flex; flex-wrap: wrap; gap: 4px 7px; color: var(--akz); }
  svg { height: 20px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; }
  .neu path:last-child { stroke-dasharray: 44; animation: strich .3s ease-out; }
  @keyframes strich { from { stroke-dashoffset: 44; } to { stroke-dashoffset: 0; } }
</style>
