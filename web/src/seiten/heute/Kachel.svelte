<!-- Die Kachel: Anzahl links, Summe rechts in festen Feldern, darunter Promille und Budget mit Füllstand. Beim Buchen
     läuft ein Licht einmal um die Kante und die Summe rollt, beim Zurücknehmen beides rückwärts. -->
<script lang="ts" module>
  let gespielt = 0;             // welche Regung schon zu sehen war
</script>

<script lang="ts">
  import { untrack } from "svelte";
  import { app } from "../../lib/daten/app.svelte";
  import { still } from "../../lib/daten/geraet.svelte";
  import type { Massgeblich } from "../../lib/kern/zahlen";
  import { euro } from "../../lib/kern/zeit";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import { stellen, walze } from "../../lib/ui/walze";

  let { summe, anzahl, promille = "", budget, oeffnen }:
    { summe: number; anzahl: number; promille?: string; budget: Massgeblich | null; oeffnen?: () => void } = $props();
  const NAME = { tag: "Tagesbudget", woche: "Wochenbudget", monat: "Monatsbudget" };
  const hoehe = (anteil: number) => `${(anteil * 94).toFixed(2)}%`;
  const feld = $derived(stellen(summe));
  let kachel: HTMLElement, pegel = $state<HTMLElement>(), aufraeumen: ReturnType<typeof setTimeout> | undefined;

  function randlicht(zurueck: boolean) {
    clearTimeout(aufraeumen);
    kachel.classList.remove("lichtrand", "rueck");
    void kachel.offsetWidth;                       // sonst beginnt die Bewegung nicht von vorn
    kachel.classList.add("lichtrand");
    kachel.classList.toggle("rueck", zurueck);
    aufraeumen = setTimeout(() => kachel.classList.remove("lichtrand", "rueck"), 640);
  }

  $effect(() => () => clearTimeout(aufraeumen));
  $effect(() => {
    const r = app.regung;
    if (!r || r.nr <= gespielt) return;
    gespielt = r.nr;
    untrack(() => {
      if (still()) return;
      if (pegel && r.pegel !== null) {
        const ziel = pegel.style.height;
        pegel.style.height = hoehe(r.pegel);
        void pegel.offsetHeight;
        pegel.style.height = ziel;
      }
      randlicht(r.zurueck);
      walze(kachel, r.summe, summe, r.anzahl, anzahl);
    });
  });
</script>

{#snippet welle()}<svg viewBox="0 0 720 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 14V8C60 0 110 0 180 7S300 14 360 8C420 0 470 0 540 7S660 14 720 8V14z" /></svg>{/snippet}

<svelte:element this={oeffnen ? "button" : "div"} class="kachel" bind:this={kachel} role={oeffnen ? undefined : "group"} aria-haspopup={oeffnen ? "dialog" : undefined}
  onclick={oeffnen}>
  <svg class="ring" aria-hidden="true">{#each { length: 5 } as _, i (i)}<rect pathLength="100" />{/each}</svg>
  <span class="oben">
    <span class="anz"><span class="zahl">{#each String(anzahl) as z, i (String(anzahl).length - i)}<span class="wz"><b>{z}</b></span>{/each}</span>
      <span>{anzahl === 1 ? "Getränk" : "Getränke"}</span></span>
    <span class="summe">{#each feld[0] as z, i (feld[0].length - i)}<span class="wz"><b>{z.trim()}</b></span>{/each}<small>,{#each feld[1] as z, i (i)}<span class="wz"><b>{z}</b></span>{/each} €</small></span>
  </span>
  {#if promille}<span class="meta">{promille} geschätzt</span>{/if}
  {#if budget}
    <span class="budget"><span>{NAME[budget.art]}{budget.knapp ? " knapp" : ""}</span><b>{budget.rest < 0 ? `${euro(-budget.rest)} drüber` : `noch ${euro(budget.rest)}`}</b></span>
    <span class="pegel" class:leer={budget.rest <= 0} bind:this={pegel} style:height={hoehe(budget.anteil)}>{@render welle()}{@render welle()}</span>
  {/if}
  {#if oeffnen}<span class="griff"><Symbol bild="ab" /></span>{/if}
</svelte:element>

<style>
  .kachel { display: block; width: 100%; position: relative; overflow: hidden; border-radius: 32px; padding: 18px 20px; margin-top: 6px; isolation: isolate;
    background: var(--hf); box-shadow: inset 0 1px 0 var(--licht), var(--schatten); }
  .oben { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .anz { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 5px; font-size: 16px; font-weight: 620; }
  .zahl { font: 620 33px/1 var(--gross); white-space: nowrap; }
  /* Die leeren Felder vorn dürfen unter die Anzahl ragen, sonst schöbe eine breite Schrift das € aus der Kachel */
  .summe { flex: none; margin-left: -1.6ch; white-space: nowrap; font: 680 60px/1.02 var(--gross); letter-spacing: -.045em; }
  .summe small { font-size: .55em; font-weight: 560; letter-spacing: -.02em; }
  @media (max-width: 359px) { .summe { font-size: 46px; } }
  .meta { display: block; font-size: 16px; margin-top: 4px; }
  .budget { display: flex; justify-content: space-between; gap: 10px; font-size: 16px; margin-top: 22px; }
  .budget b { font-weight: 620; }
  .griff { position: absolute; left: 0; right: 0; bottom: 0; height: 18px; display: grid; place-items: center; opacity: .6; }

  .pegel { position: absolute; inset: auto 0 0; z-index: -1; background: linear-gradient(180deg, var(--w1), var(--w2)); transition: height .7s cubic-bezier(.3, .9, .3, 1); }
  .pegel svg { position: absolute; bottom: calc(100% - 1px); left: -50%; width: 200%; height: 13px; fill: var(--w1); transition: opacity .5s; }
  .pegel svg:first-child { opacity: .45; height: 19px; transform: scaleX(-1); }
  .pegel.leer svg { opacity: 0; }

  /* Feste Felder: So steht das Komma immer am selben Fleck. Bewegt werden sie in lib/ui/walze.ts. */
  .wz { position: relative; display: inline-block; width: calc(1ch - .045em); text-align: center; letter-spacing: 0; white-space: nowrap; perspective: 5em; }
  .summe small .wz, .zahl .wz { width: calc(1ch - .02em); }
  .wz::after { content: "\200b"; }
  .wz b { font: inherit; margin: 0 -.1em; }
  .kachel:global(.rollt) .wz:global(.an) { padding: .24em 0; margin: -.24em 0;
    -webkit-mask-image: linear-gradient(transparent, #000 .26em, #000 calc(100% - .26em), transparent);
    mask-image: linear-gradient(transparent, #000 .26em, #000 calc(100% - .26em), transparent); }
  .kachel:global(.rollt) .wz:global(.an) b { color: transparent; }
  .wz :global(i) { position: absolute; left: 50%; top: .24em; font-style: normal; opacity: 0; will-change: transform, opacity; }
  .wz :global(i)::before { content: attr(data-z); }

  /* Randlicht: ein Komet auf dem echten Umriss. Der Schweif sind Striche übereinander, die am Kopf bündig enden.
     Immer mit px: Ohne Einheit rechnet Chrome seit Fassung 159 keine Zwischenschritte mehr, das Licht stünde still. */
  .ring { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 3; pointer-events: none; opacity: 0; }
  .ring rect { x: 1.5px; y: 1.5px; width: calc(100% - 3px); height: calc(100% - 3px); rx: 30.5px; fill: none; stroke-width: 3; stroke-linecap: round; stroke: var(--kante);
    stroke-dasharray: var(--l) calc(100px - var(--l)); stroke-dashoffset: var(--l); }
  .ring rect:nth-child(1) { --l: 34px; opacity: .1; }
  .ring rect:nth-child(2) { --l: 24px; opacity: .2; }
  .ring rect:nth-child(3) { --l: 15px; opacity: .38; }
  .ring rect:nth-child(4) { --l: 8px; opacity: .64; }
  .ring rect:nth-child(5) { --l: 4px; stroke: var(--kante-hell); }
  .kachel:global(.lichtrand) .ring { animation: auf-ab .64s linear; }
  .kachel:global(.lichtrand) .ring rect { animation: herum .64s linear; }
  .kachel:global(.rueck) .ring, .kachel:global(.rueck) .ring rect { animation-direction: reverse; }
  @keyframes auf-ab { 0%, 100% { opacity: 0; } 12%, 88% { opacity: 1; } }
  @keyframes herum { to { stroke-dashoffset: calc(var(--l) - 100px); } }
</style>
