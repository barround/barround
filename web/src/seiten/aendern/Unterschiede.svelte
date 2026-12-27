<!-- Was sich an einer Karte geändert hat, gegliedert in Preise, Neues, Entferntes und den Rest. -->
<script lang="ts">
  import type { Aenderungsart, Unterschied } from "../../lib/kern/aendern";
  import { fest } from "../../lib/kern/text";

  let { liste }: { liste: Unterschied[] } = $props();
  const ARTEN: Aenderungsart[] = ["Preise", "Neu", "Nicht mehr da", "Sonstiges"];
  const teile = $derived(ARTEN.map((art) => ({ art, l: liste.filter((u) => u.art === art) })).filter((t) => t.l.length));
</script>

<div>
  {#each teile as t (t.art)}
    <div class="zt">{t.art}</div>
    {#each t.l as u, i (i)}<div class="fz"><span>{fest(u.name)}</span>{#if t.art !== "Neu" || u.text !== "neu"}<b>{u.text}</b>{/if}</div>{/each}
  {/each}
</div>

<style>
  .zt { margin: 14px 0 2px; }
  .zt:first-child { margin-top: 0; }
  .fz { min-height: 48px; padding: 6px 0; }
  .fz b { max-width: 60%; text-align: right; font-weight: 500; }
</style>
