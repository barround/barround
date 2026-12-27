<!-- Die Seite eines Getränks: Beschreibung, Größen und Preise, Vol.-%, Allergene und die eigenen Zahlen. Die Tafeln buchen;
     ohne `nehmen` ist es nur zum Ansehen. -->
<script lang="ts">
  import { daten } from "../../lib/daten/app.svelte";
  import { angabeText } from "../../lib/kern/angaben";
  import { zahlText } from "../../lib/kern/aendern";
  import { karteAm, kategorie, mischungAb, mischungenFuer, waehlen, type Gewaehlt } from "../../lib/kern/karte";
  import { fest } from "../../lib/kern/text";
  import type { Getraenk, KartenDaten } from "../../lib/kern/typen";
  import { cent, datumText, euro, tagText, tagVon } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";

  let { karte, g, ort, nehmen, mischen, fertig }: { karte: KartenDaten; g: Getraenk; ort: string; nehmen?: (was: Gewaehlt) => void; mischen?: (g: Getraenk) => void; fertig: () => void } = $props();
  let offen = $state(true);
  $effect(() => { if (!offen) fertig(); });

  const kat = $derived(kategorie(karte, g.category)), essen = $derived(kat?.counts_as_drink === false), ab = $derived(mischungAb(karte, g));
  const staerke = $derived(essen ? "" : g.abv === undefined ? "Vol.-% unbekannt" : g.abv ? `${zahlText(g.abv)} Vol.-%` : "ohne Alkohol");

  // Nur dieser Ort, Gemischtes zählt beim Schnaps mit, Ausgegebenes nicht
  const gehabt = $derived(daten.buchungen.filter((b) => b.ort_id === ort && b.getraenk_id === g.id && !b.fuer));
  const zuletzt = $derived(gehabt.length ? tagVon(gehabt.reduce((a, b) => (b.zeit > a ? b.zeit : a), "")) : "");

  const angabe = $derived(!!(g.allergene || g.zusatzstoffe));
  const quelle = $derived.by(() => {
    const basis = karteAm(daten.karten, ort)?.basis, v = basis?.daten.drinks.find((d) => d.id === g.id);
    if (!v || JSON.stringify([v.allergene, v.zusatzstoffe]) !== JSON.stringify([g.allergene, g.zusatzstoffe])) return "Von dir eingetragen.";
    return basis!.stand ? `Laut Karte vom ${datumText(basis!.stand)}.` : "Laut Karte.";
  });
</script>

{#snippet tafel(klein: string, gross: string, name: string, tun?: () => void)}
  {#if tun}<button aria-label="{name} buchen" onclick={tun}><small>{klein}</small>{gross}</button>{:else}<div><small>{klein}</small>{gross}</div>{/if}
{/snippet}

<Blatt bind:offen titel={g.name}>
  <p class="unter">{[kat?.name, staerke].filter(Boolean).join(" · ")}</p>
  {#if g.beschreibung || g.note}<p class="text">{g.beschreibung ?? g.note}</p>{/if}
  <div class="gr">
    {#each g.sizes as s, i (i)}{@render tafel(fest(s.label), s.price === null ? "Preis?" : euro(cent(s.price)), `${g.name} ${s.label}`, nehmen && (() => nehmen(waehlen(karte, g, s))))}{/each}
    {#if mischungenFuer(karte, g).length}{@render tafel("Mischen", ab === null ? "Preis?" : `ab ${euro(cent(ab))}`, `${g.name} gemischt`, mischen && (() => mischen(g)))}{/if}
  </div>
  <div>
    {#if angabe}
      <div class="fz"><span>Allergene<small>{angabeText(g, "allergene")}</small></span></div>
      <div class="fz"><span>Zusatzstoffe<small>{angabeText(g, "zusatzstoffe")}</small></span></div>
    {:else}<div class="fz"><span>Allergene und Zusatzstoffe<small>Keine Angabe</small></span></div>{/if}
    {#if gehabt.length}<div class="fz"><span>{gehabt.length} × hier {essen ? "bestellt" : "getrunken"}<small>zuletzt {zuletzt === daten.heute ? "heute" : `am ${tagText(zuletzt).split(", ")[1]}`}</small></span></div>{/if}
  </div>
  <p class="leise">{angabe ? `${quelle} ` : ""}Bei Allergien im Lokal nachfragen.</p>
  <button class="neben" onclick={() => (offen = false)}>Fertig</button>
</Blatt>

<style>
  .text { font-size: 18px; overflow-wrap: break-word; }
  .gr { display: grid; grid-template-columns: repeat(auto-fit, minmax(92px, 1fr)); gap: 8px; }
  .gr > * { min-height: 64px; border-radius: 20px; background: var(--knopf); display: grid; align-content: center; text-align: center; line-height: 1.25; font-weight: 640; }
  .gr > div { background: var(--f2); }
  .gr small { display: block; font-size: 14.5px; font-weight: 450; }
</style>
