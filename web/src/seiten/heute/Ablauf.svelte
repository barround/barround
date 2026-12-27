<!-- Alle Getränke eines Abends mit Uhrzeit, neuestes oben. Trinkgeld gehört dazu, sonst geht die Summe nicht auf. -->
<script lang="ts">
  import { ortName } from "../../lib/daten/app.svelte";
  import { fest } from "../../lib/kern/text";
  import type { Buchung } from "../../lib/kern/typen";
  import { fuerWen, verlaufsZeilen } from "../../lib/kern/zahlen";
  import { euro, uhrzeit } from "../../lib/kern/zeit";

  let { buchungen, trinkgeld = 0, oeffnen }: { buchungen: Buchung[]; trinkgeld?: number; oeffnen: (ids: string[]) => void } = $props();
  const zeilen = $derived(verlaufsZeilen(buchungen));
  const mehrereOrte = $derived(new Set(buchungen.map((b) => b.ort_id)).size > 1);
</script>

<div class="ablauf">
  {#if trinkgeld}<div class="z"><time></time><span>Trinkgeld</span><b>{euro(trinkgeld)}</b></div>{/if}
  {#each zeilen as z, i (z.schluessel)}
    {@const b = z.erste}
    {#if mehrereOrte && (!i || zeilen[i - 1].erste.ort_id !== b.ort_id)}<p>{ortName(b.ort_id)}</p>{/if}
    <button class="z" onclick={() => oeffnen(z.alle.map((x) => x.id))}>
      <time datetime={b.zeit}>{uhrzeit(b.zeit)}</time>
      <span>{z.alle.length > 1 ? `${z.alle.length} × ` : ""}{b.name}<small>{[fest(b.groesse), fuerWen(z.alle), b.vom_haus && "aufs Haus"].filter(Boolean).join(" · ")}</small></span>
      <b>{b.vom_haus ? "" : euro(b.preis_cent * z.alle.length)}</b>
    </button>
  {/each}
</div>

<style>
  .z { width: 100%; display: grid; grid-template-columns: 52px 1fr auto; gap: 8px; align-items: baseline; padding: 10px 0; border-top: 1px solid var(--trenn); }
  .z:first-child, p + .z { border-top: 0; }
  time, small { color: var(--ink2); font-size: 15px; font-weight: 400; }
  small { display: block; }
  span { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
  b { font-weight: 620; }
  p { padding: 18px 0 4px; font-size: 15px; color: var(--ink2); }
</style>
