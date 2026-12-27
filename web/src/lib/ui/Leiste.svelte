<!-- Die Leiste unten: Heute, Rückblick, Mehr. -->
<script lang="ts">
  import { app } from "../daten/app.svelte";
  import { sicherungFaellig } from "../daten/sicherung.svelte";
  import { gehe, weg } from "../weg.svelte";
  import Symbol, { type Bild } from "./Symbol.svelte";
  const BEREICHE: { id: string; name: string; bild: Bild }[] = [
    { id: "heute", name: "Heute", bild: "glas" }, { id: "rueckblick", name: "Rückblick", bild: "blick" }, { id: "mehr", name: "Mehr", bild: "mehr" }];
  const faellig = $derived(sicherungFaellig());
  const hier = $derived(["rueckblick", "mehr"].includes(weg.teile[0]) ? weg.teile[0] : "heute");
</script>

<nav>
  {#each BEREICHE as b (b.id)}
    <button onclick={() => gehe(b.id)} aria-current={hier === b.id ? "page" : undefined}>
      <Symbol bild={b.bild} />{b.name}
      {#if b.id === "mehr" && faellig}<i class="marke" role="img" aria-label="Sicherung fällig"></i>
      {:else if b.id === "mehr" && app.neueFassung}<i title="Neue Fassung"></i>{/if}
    </button>
  {/each}
</nav>

<style>
  nav { display: grid; grid-template-columns: repeat(3, 1fr); height: 62px; border-radius: 31px; padding: 5px;
    background: color-mix(in oklab, var(--f2) 86%, transparent); backdrop-filter: blur(20px); box-shadow: inset 0 1px 0 var(--licht), var(--schatten); }
  button { position: relative; display: grid; place-items: center; align-content: center; font-size: 13.5px; line-height: 1.2; color: var(--ink2);
    border-radius: 26px; font-weight: 560; }
  [aria-current] { background: color-mix(in oklab, var(--ink) 10%, transparent); color: var(--akz); }
  i { position: absolute; top: 8px; left: calc(50% + 13px); width: 9px; height: 9px; border-radius: 50%; background: var(--akz); }
  .marke { background: var(--marke); }
</style>
