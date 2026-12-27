<!-- Die Karte zum Aussuchen: Suche, Kategorien, Preistafeln rechts in zwei festen Spalten. -->
<script lang="ts" module>
  let zuletztOffen = "";        // die Kategorie, in der man zuletzt war
  export const kategorieMerken = (id: string): void => { zuletztOffen = id; };
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { getraenkeIn, kategorienMitInhalt, mischungAb, mischungenFuer, suchen, waehlen, type Gewaehlt } from "../../lib/kern/karte";
  import { fest, fuge } from "../../lib/kern/text";
  import type { Getraenk, KartenDaten } from "../../lib/kern/typen";
  import { cent, euro } from "../../lib/kern/zeit";

  /** `zeigen`: Ein Tipp auf den Namen öffnet die Seite des Getränks. `zuletzt` steht als erste Auswahl davor, `marke` zählt an
   * der Tafel mit (Runde). Ohne `nehmen` wird nichts gebucht, auch die Tafeln öffnen dann die Seite. */
  let { karte, nehmen, mischen, zeigen, um = false, zuletzt = [], marke }: { karte: KartenDaten; nehmen?: (was: Gewaehlt) => void; mischen?: (g: Getraenk) => void;
    zeigen?: (g: Getraenk) => void; um?: boolean; zuletzt?: Getraenk[]; marke?: (g: Getraenk, groesse: string | null) => number } = $props();
  let suche = $state(""), wahl = $state(untrack(() => (zuletzt.length ? "zuletzt" : zuletztOffen)));
  const kategorien = $derived(kategorienMitInhalt(karte));
  const vorn = $derived(wahl === "zuletzt" && zuletzt.length > 0);
  const kat = $derived(vorn ? "" : kategorien.find((k) => k.id === wahl)?.id ?? kategorien[0]?.id ?? "");
  const liste = $derived(suche.trim() ? suchen(karte, suche) : vorn ? zuletzt : getraenkeIn(karte, kat));
</script>

{#snippet zahl(g: Getraenk, groesse: string | null)}{@const n = marke?.(g, groesse) ?? 0}{#if n}{#key n}<i>{n}</i>{/key}{/if}{/snippet}

<input type="text" placeholder="Suchen" aria-label="Getränk suchen" autocomplete="off" bind:value={suche} />
<div class="chips" class:um>
  {#if zuletzt.length}<button class="chip" aria-pressed={!suche.trim() && vorn} onclick={() => { wahl = "zuletzt"; suche = ""; }}>Zuletzt</button>{/if}
  {#each kategorien as k (k.id)}
    <button class="chip" aria-pressed={!suche.trim() && k.id === kat} onclick={() => { wahl = zuletztOffen = k.id; suche = ""; }}>{k.name}</button>
  {/each}
</div>
{#if liste.length}
  <div class="karte">
    {#each liste as g (g.id)}
      {@const ab = mischungAb(karte, g)}
      <div class="gk">
        {#if zeigen}<button class="gname" aria-haspopup="dialog" onclick={() => zeigen(g)}>{fuge(g.name)}</button>{:else}<b class="gname">{fuge(g.name)}</b>{/if}
        <div class="tafeln">
          {#each g.sizes as s, i (i)}
            <button class:ohne={s.price === null} aria-label="{g.name} {s.label}" onclick={() => (nehmen ? nehmen(waehlen(karte, g, s)) : zeigen?.(g))}
              ><small>{fest(s.label)}</small>{s.price === null ? "" : euro(cent(s.price))}{@render zahl(g, s.label)}</button>
          {/each}
          {#if mischungenFuer(karte, g).length}<button class:ohne={ab === null} aria-label="{g.name} mischen" onclick={() => (mischen ? mischen(g) : zeigen?.(g))}><small>Mischen</small>{ab === null ? "" : `ab ${euro(cent(ab))}`}{@render zahl(g, null)}</button>{/if}
        </div>
      </div>
    {/each}
  </div>
{:else}<p class="leise">Nichts gefunden.</p>{/if}

<style>
  .chips { margin-top: 12px; }
  .chips.um { margin: 0; }
  .leise { padding: 8px 4px; }
  .gk { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 12px; padding: 10px 0; }
  .gk + .gk { border-top: 1px solid var(--trenn); }
  .tafeln button { position: relative; min-height: 58px; padding: 6px 2px; border-radius: 20px; text-align: center; background: var(--knopf); line-height: 1.2; font-weight: 640;
    font-size: 16px; white-space: nowrap; }
  .tafeln small { display: block; font-size: 14px; font-weight: 450; }
  /* Noch ohne Preis: nur die Größe, leiser. Beim Antippen fragt die App */
  .tafeln .ohne { background: color-mix(in oklab, var(--ink) 7%, transparent); }
  .ohne small { font-size: 15px; font-weight: 560; color: var(--ink2); }
  i { position: absolute; top: -10px; right: -7px; min-width: 26px; height: 26px; padding: 0 7px; border-radius: 13px; display: grid; place-items: center;
    font: 700 15px/1 var(--schrift); background: linear-gradient(180deg, var(--k1), var(--k2)); color: var(--kink); box-shadow: 0 0 0 3px var(--f1); animation: puls .25s ease-out; }
  @keyframes puls { 40% { transform: scale(1.07); } }
  @media (max-width: 374px) { .gk { gap: 5px; } .tafeln button { font-size: 15px; } .ohne small { font-size: 14px; } }
</style>
