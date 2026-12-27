<!-- Buchen mit allem, was die App dazu noch wissen muss: womit gemischt, und beim ersten Mal der Preis. In der Runde legt
     `aufs` das Getränk stattdessen aufs Tablett. -->
<script lang="ts">
  import { buchen, hier, karteVon, mitPreis, zuletztOhneOrt } from "../../lib/daten/aktionen";
  import { ortName } from "../../lib/daten/app.svelte";
  import type { Gewaehlt } from "../../lib/kern/karte";
  import type { Bepreist } from "../../lib/kern/runde";
  import { fest } from "../../lib/kern/text";
  import type { Getraenk } from "../../lib/kern/typen";
  import { betragLesen, komma } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import Mischen from "./Mischen.svelte";

  let { aufs }: { aufs?: (was: Bepreist) => void } = $props();
  let misch = $state.raw<{ g: Getraenk; vor?: string | null } | null>(null), mischOffen = $state(false);
  let offen = $state.raw<Gewaehlt | null>(null), preisOffen = $state(false), preis = $state(""), fehler = $state("");

  export function nehmen(was: Gewaehlt): void {
    if (was.preis_cent === null) {
      // Ohne Ort steht der letzte Preis schon da, gefragt wird trotzdem: Es ist wohl eine andere Bar
      const zuletzt = hier() ? null : zuletztOhneOrt(was);
      offen = was; preis = zuletzt === null ? "" : komma(zuletzt); fehler = ""; mischOffen = false; preisOffen = true;
      return;
    }
    fertig({ ...was, preis_cent: was.preis_cent });
  }
  export function mischen(g: Getraenk, vor?: string | null): void { misch = { g, vor }; mischOffen = true; }

  export function fertig(was: Bepreist): void {
    mischOffen = preisOffen = false;
    if (aufs) aufs(was); else { buchen(was); gehe("heute"); }
  }
  function merken(e: Event) {
    e.preventDefault();
    const p = betragLesen(preis);
    if (p === null) { fehler = "Bitte einen Preis eintragen."; return; }
    fertig(mitPreis(offen!, p));
  }
</script>

<Blatt bind:offen={mischOffen} titel="{misch?.g.name} mit …">
  {#if misch}<Mischen karte={karteVon(hier())} g={misch.g} vor={misch.vor} {nehmen} />{/if}
</Blatt>
<Blatt bind:offen={preisOffen} titel="{offen?.name}, {fest(offen?.groesse ?? '')}">
  <form onsubmit={merken}>
    <p class="unter">Was kostet das{hier() ? ` hier (${ortName(hier())})` : ""}?</p>
    <!-- svelte-ignore a11y_autofocus -->
    <label class="fd">Preis in €<input type="text" inputmode="decimal" placeholder="4,50" autocomplete="off" bind:value={preis} oninput={() => (fehler = "")} onfocus={(e) => e.currentTarget.select()} autofocus /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">{aufs ? "Merken" : "Merken und buchen"}</button>
  </form>
</Blatt>
