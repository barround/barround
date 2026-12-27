<!-- Eine Zeile vom Zettel richtigstellen: Anzahl, Größe, Preis. Es gilt sofort. -->
<script lang="ts">
  import { buchungenSetzen, karteVon, kopien } from "../../lib/daten/aktionen";
  import { buchungenVon } from "../../lib/daten/app.svelte";
  import { fuehlen } from "../../lib/daten/geraet.svelte";
  import { groessenVon, type Gewaehlt } from "../../lib/kern/karte";
  import { fest } from "../../lib/kern/text";
  import type { Abend } from "../../lib/kern/typen";
  import { fuerWen } from "../../lib/kern/zahlen";
  import { betragLesen, komma, tagVon } from "../../lib/kern/zeit";
  import { untrack } from "svelte";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Menge from "../../lib/ui/Menge.svelte";

  let { abend, ids, fertig }: { abend: Abend; ids: string[]; fertig: () => void } = $props();
  let offen = $state(true), meine = $state.raw(untrack(() => ids));
  const alle = $derived(buchungenVon(abend.id).filter((b) => meine.includes(b.id)));
  const b = $derived(alle[0]);
  const groessen = $derived(b ? groessenVon(karteVon(b.ort_id, tagVon(abend.beginn)), b) : []);
  $effect(() => { if (!offen || !b) fertig(); });

  function weniger() { fuehlen("zurueck"); buchungenSetzen(abend, [], [alle.at(-1)!]); }
  function mehr() {
    const [neu] = kopien({ ...alle.at(-1)!, bezahlt: false }, 1);
    meine = [...meine, neu.id];
    fuehlen("buchen");
    buchungenSetzen(abend, [neu]);
  }
  const groesse = (g: Gewaehlt) => buchungenSetzen(abend, alle.map((x) => ({ ...x, groesse: g.groesse, liter: g.liter, alkohol_g: g.alkohol_g, ex: g.ex,
    preis_cent: g.preis_cent ?? x.preis_cent })));
  function preis(e: Event) {
    const feld = e.target as HTMLInputElement, p = betragLesen(feld.value);
    if (p === null) feld.value = komma(b.preis_cent);
    else buchungenSetzen(abend, alle.map((x) => ({ ...x, preis_cent: p })));
  }
</script>

<Blatt bind:offen titel={b?.name ?? ""}>
  {#if b}
    {#if b.fuer}<p class="unter">{fuerWen(alle)}</p>{/if}
    <Menge anzahl={alle.length} min={0} {weniger} {mehr} />
    {#if groessen.length > 1}<div class="chips um">{#each groessen as g (g.groesse)}<button class="chip" aria-pressed={g.groesse === b.groesse} onclick={() => groesse(g)}>{fest(g.groesse)}</button>{/each}</div>{/if}
    <label class="fd">Preis je Stück in €<input type="text" inputmode="decimal" autocomplete="off" value={komma(b.preis_cent)} onchange={preis} /></label>
    <button class="haupt" onclick={() => (offen = false)}>Fertig</button>
  {/if}
</Blatt>
