<!-- Die Karte eines Orts ansehen, ohne einen Abend anzufangen. Hier wird nichts gebucht. -->
<script lang="ts">
  import { karteVon } from "../../lib/daten/aktionen";
  import type { Getraenk, Ort } from "../../lib/kern/typen";
  import Titel from "../../lib/ui/Titel.svelte";
  import Getraenke from "../heute/Getraenke.svelte";
  import GetraenkBlatt from "../heute/GetraenkBlatt.svelte";

  let { ort }: { ort: Ort } = $props();
  const karte = $derived(karteVon(ort.id));
  let seite = $state.raw<Getraenk | null>(null);
</script>

<Titel text={ort.name} zurueck={["mehr", "ort", ort.id]} />
<Getraenke {karte} zeigen={(g) => (seite = g)} />
{#if seite}<GetraenkBlatt {karte} g={seite} ort={ort.id} fertig={() => (seite = null)} />{/if}
