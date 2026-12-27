<!-- Preisverlauf eines Orts: alle Fassungen der Karte und was sich mit jeder geändert hat; für ein Getränk, was es wann
     gekostet hat. -->
<script lang="ts">
  import { daten } from "../../lib/daten/app.svelte";
  import { unterschiede } from "../../lib/kern/aendern";
  import { suchen } from "../../lib/kern/karte";
  import { fest } from "../../lib/kern/text";
  import type { Groesse, Ort } from "../../lib/kern/typen";
  import { cent, datumText, euro } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import Unterschiede from "../aendern/Unterschiede.svelte";

  let { ort }: { ort: Ort } = $props();
  const fassungen = $derived(daten.karten.filter((f) => f.ort_id === ort.id).sort((a, b) => b.gueltig_ab.localeCompare(a.gueltig_ab)));
  let suche = $state(""), id = $state<string | null>(null);
  const treffer = $derived(fassungen[0] && suche && !id ? suchen(fassungen[0].daten, suche).slice(0, 8) : []);
  const verlauf = $derived(id ? fassungen.flatMap((f) => { const g = f.daten.drinks.find((d) => d.id === id); return g ? [{ f, g }] : []; }) : []);
  const preise = (s: Groesse[]) => fest(s.map((x) => `${x.label} ${x.price === null ? "?" : euro(cent(x.price))}`).join(" · "));

  const anders = $derived(fassungen.map((f, i) => (fassungen[i + 1] ? unterschiede(fassungen[i + 1].daten, f.daten) : [])));
  let offen = $state(false), welche = $state(0);
  const wieviel = (i: number) => (!fassungen[i + 1] ? "die erste" : anders[i].length ? `${anders[i].length} ${anders[i].length === 1 ? "Änderung" : "Änderungen"}` : "nichts geändert");
</script>

<Titel text="Preisverlauf" zurueck={["mehr", "ort", ort.id]} />
<label class="fd">Getränk<input type="text" placeholder="Suchen" autocomplete="off" bind:value={suche} oninput={() => (id = null)} /></label>
{#if treffer.length}<div class="karte liste">{#each treffer as g (g.id)}<Zeile text={g.name} tun={() => { id = g.id; suche = g.name; }} />{/each}</div>{/if}
{#if verlauf.length}<div class="karte liste">{#each verlauf as x (x.f.id)}<div class="fz"><span>ab {datumText(x.f.gueltig_ab)}<small>{preise(x.g.sizes)}</small></span></div>{/each}</div>{/if}
<div class="zt">Fassungen</div>
<div class="karte">
  {#each fassungen as f, i (f.id)}
    {@const unter = [f.bezeichnung, `${f.daten.drinks.filter((d) => !d.hidden).length} Getränke`, wieviel(i)].filter(Boolean).join(" · ")}
    {#if anders[i].length}<Zeile text="ab {datumText(f.gueltig_ab)}" {unter} tun={() => { welche = i; offen = true; }} />
    {:else}<div class="fz"><span>ab {datumText(f.gueltig_ab)}<small>{unter}</small></span></div>{/if}
  {/each}
</div>
<Blatt bind:offen titel="ab {datumText(fassungen[welche]?.gueltig_ab ?? daten.heute)}">
  <Unterschiede liste={anders[welche] ?? []} />
  <button class="haupt" onclick={() => (offen = false)}>Fertig</button>
</Blatt>

<style>.liste { margin-top: 14px; }</style>
