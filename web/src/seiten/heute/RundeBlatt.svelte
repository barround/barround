<!-- Vor dem Buchen einer Runde: Mengen, welches meins ist, und wer mag, trägt Namen ein. -->
<script lang="ts">
  import { rundeBuchen } from "../../lib/daten/aktionen";
  import { daten, melden } from "../../lib/daten/app.svelte";
  import { tablett, tablettSetzen } from "../../lib/daten/runde.svelte";
  import { benennen, mehr, meinsIst, ohneNamen, RUNDE_MAX, tablettAnzahl, tablettSumme, voll, weniger, type Tablett } from "../../lib/kern/runde";
  import { fest, fuge } from "../../lib/kern/text";
  import { bekannteNamen, getraenkeText } from "../../lib/kern/zahlen";
  import { euro } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import { gehe } from "../../lib/weg.svelte";

  let { offen = $bindable(false) }: { offen: boolean } = $props();
  const t = $derived(tablett());
  let auf = $state(-1), name = $state("");
  const namen = $derived([...new Set([...t.posten.flatMap((p) => p.namen), ...bekannteNamen(daten.buchungen)])].slice(0, 12));
  $effect(() => { if (!t.posten.length) offen = false; });
  $effect(() => { if (!offen) { auf = -1; name = ""; } });

  function setzen(neu: Tablett, waechst = false) {
    if (waechst && voll(t) && neu === t) melden(`Höchstens ${RUNDE_MAX} auf einmal`);
    if (neu.posten.length !== t.posten.length) auf = -1;
    tablettSetzen(neu);
  }
  const wer = (i: number) => {
    const l = [...(t.ich === i ? ["ich"] : []), ...t.posten[i].namen], ohne = ohneNamen(t, i);
    return l.length ? l.join(", ") + (ohne ? ` und ${ohne} ohne Namen` : "") : ohne > 1 ? `${ohne} ohne Namen` : "ohne Namen";
  };
  /** Ein getippter Name gilt auch, wenn man ihn stehen lässt und gleich bucht. */
  function getippt(): Tablett {
    const n = name.trim();
    name = "";
    return n && auf >= 0 && !t.posten[auf].namen.includes(n) ? benennen(t, auf, n) : t;
  }
  function buchen() { rundeBuchen(getippt()); offen = false; gehe("heute"); }
</script>

<Blatt bind:offen titel="Runde, {getraenkeText(tablettAnzahl(t))}">
  <div>
    {#each t.posten as p, i (i)}
      <div class="p">
        <button class="gname" aria-expanded={auf === i} onclick={() => { tablettSetzen(getippt()); auf = auf === i ? -1 : i; }}>{fuge(p.was.name)}<small>{[fest(p.was.groesse), wer(i)].filter(Boolean).join(" · ")}</small></button>
        <div class="m"><button aria-label="{p.was.name}, eins weniger" onclick={() => setzen(weniger(t, i))}><Symbol bild="minus" /></button><span aria-live="polite">{p.anzahl}</span
          ><button aria-label="{p.was.name}, eins mehr" onclick={() => setzen(mehr(t, i), true)}><Symbol bild="plus" /></button></div>
        {#if auf === i}
          {#if namen.length}<div class="chips um">{#each namen as n (n)}<button class="chip" aria-pressed={p.namen.includes(n)} onclick={() => setzen(benennen(t, i, n), true)}>{n}</button>{/each}</div>{/if}
          <form onsubmit={(e) => { e.preventDefault(); setzen(getippt(), true); }}><input type="text" maxlength="30" placeholder="Name" aria-label="Neuer Name" autocomplete="off" bind:value={name} /><button class="neben">Dazu</button></form>
        {/if}
      </div>
    {/each}
  </div>
  <div class="ich" role="group" aria-label="Für mich"><span>Für mich</span>
    <div class="chips um">
      {#each t.posten as p, i (i)}{#if p.was.zaehlt}<button class="chip" aria-pressed={t.ich === i} onclick={() => setzen(meinsIst(t, i), true)}>{p.was.name}{t.posten.some((x, j) => j !== i && x.was.name === p.was.name) ? ` ${fest(p.was.groesse)}` : ""}</button>{/if}{/each}
      <button class="chip" aria-pressed={t.ich < 0} onclick={() => setzen(meinsIst(t, -1))}>Keins</button>
    </div></div>
  <div class="reihe zwei"><button class="neben" aria-label="Noch etwas dazu" onclick={() => { tablettSetzen(getippt()); offen = false; }}><Symbol bild="plus" /></button>
    <button class="haupt" onclick={buchen}>Buchen, {euro(tablettSumme(t))}</button></div>
</Blatt>

<style>
  .p { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 10px; align-items: center; padding: 8px 0; }
  .p + .p { border-top: 1px solid var(--trenn); }
  .p > .chips, .p > form { grid-column: 1 / -1; }
  .gname small { display: block; color: var(--ink2); font-size: 14.5px; font-weight: 400; }
  .m { display: grid; grid-template-columns: 48px 30px 48px; align-items: center; text-align: center; font-weight: 680; font-size: 19px; }
  .m button { height: 48px; border-radius: 24px; background: var(--knopf); display: grid; place-items: center; }
  .p > form { grid-template-columns: minmax(0, 1fr) auto !important; gap: 8px !important; padding-bottom: 6px; }
  form .neben { min-height: 52px; }
  .ich { display: grid; gap: 8px; }
  .ich > span { font-size: 15px; color: var(--ink2); }
</style>
