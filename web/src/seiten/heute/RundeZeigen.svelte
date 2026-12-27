<!-- Eine gebuchte Runde ansehen, noch einmal bringen oder löschen. -->
<script lang="ts">
  import { rundeLoeschen, rundeNochmal, rundeVon } from "../../lib/daten/aktionen";
  import { tablettSetzen } from "../../lib/daten/runde.svelte";
  import { ausBuchungen, tablettSumme } from "../../lib/kern/runde";
  import { fest } from "../../lib/kern/text";
  import { fuerWen } from "../../lib/kern/zahlen";
  import { euro, uhrzeit } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import { gehe } from "../../lib/weg.svelte";

  let { id, fertig }: { id: string; fertig: () => void } = $props();
  let offen = $state(true);
  const alle = $derived(rundeVon(id)), t = $derived(ausBuchungen(alle));
  $effect(() => { if (!offen || !alle.length) fertig(); });
  const fuer = (i: number) => fuerWen(alle.filter((b) => b.fuer && b.name === t.posten[i].was.name && b.groesse === t.posten[i].was.groesse && b.preis_cent === t.posten[i].was.preis_cent));
</script>

<Blatt bind:offen titel="Runde um {alle.length ? uhrzeit(alle[0].zeit) : ''}">
  <div>
    {#each t.posten as p, i (i)}<div class="fz"><span>{p.anzahl} × {p.was.name}<small>{[fest(p.was.groesse), t.ich === i && "eins für mich", fuer(i)].filter(Boolean).join(" · ")}</small></span><b>{euro(p.anzahl * p.was.preis_cent)}</b></div>{/each}
  </div>
  <button class="haupt" onclick={() => { tablettSetzen(rundeNochmal(id)); gehe("karte", "runde", "nochmal"); }}>Nochmal, {euro(tablettSumme(rundeNochmal(id)))}</button>
  <Halten text="Runde löschen" aktion={() => rundeLoeschen(id)} />
</Blatt>
