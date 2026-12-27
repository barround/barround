<!-- Zahlen: ein Zettel je Ort, Trinkgeld, Abend beenden oder weiterziehen. Danach „Gute Nacht“. -->
<script lang="ts">
  import { onDestroy } from "svelte";
  import { abendAendern, abendBeenden, abendOeffnen, trinkgeldAbwaehlen, trinkgeldSetzen } from "../lib/daten/aktionen";
  import { app, buchungenVon, daten, ortName } from "../lib/daten/app.svelte";
  import { fuehlen } from "../lib/daten/geraet.svelte";
  import { sicherungText } from "../lib/daten/sicherung.svelte";
  import { fest } from "../lib/kern/text";
  import { abendSumme, fuerWen, gruppen, kosten, orteDesAbends, trinkgeldStufen } from "../lib/kern/zahlen";
  import { betragLesen, euro, komma } from "../lib/kern/zeit";
  import Blatt from "../lib/ui/Blatt.svelte";
  import Leiste from "../lib/ui/Leiste.svelte";
  import Sichern from "../lib/ui/Sichern.svelte";
  import Symbol from "../lib/ui/Symbol.svelte";
  import Titel from "../lib/ui/Titel.svelte";
  import { gehe } from "../lib/weg.svelte";
  import OrtBlatt from "./heute/OrtBlatt.svelte";
  import RichtenBlatt from "./heute/RichtenBlatt.svelte";

  let sichern: Sichern;
  const ende = $derived(!daten.laufend && app.abschluss !== null);
  const abend = $derived(daten.laufend ?? daten.abende.find((a) => a.id === app.abschluss) ?? null);
  const alle = $derived(abend ? buchungenVon(abend.id) : []);
  /** Der jetzige Ort zuerst, dann die anderen, der letzte davon oben. */
  const zettel = $derived(abend ? [abend.ort_id, ...orteDesAbends(abend, alle).filter((o) => o !== abend.ort_id).reverse()].map((ort) => {
    const l = alle.filter((b) => b.ort_id === ort), trinkgeld = abend.trinkgeld[ort] ?? 0, fest = abend.trinkgeld_fest[ort] ?? 0;
    return { ort, trinkgeld, zeilen: [...gruppen(l.filter((b) => !b.fuer)), ...gruppen(l.filter((b) => b.fuer))], summe: kosten(l) + trinkgeld,
      bezahlt: l.length > 0 && l.every((b) => b.bezahlt), schon: l.some((b) => b.bezahlt) ? kosten(l.filter((b) => b.bezahlt)) + fest : 0 };
  }).filter((z) => z.zeilen.length || z.trinkgeld) : []);
  const jetzt = $derived(zettel.find((z) => z.ort === abend?.ort_id));
  const offen = $derived(jetzt ? jetzt.summe - jetzt.trinkgeld : 0);
  const stufen = $derived(trinkgeldStufen(offen));
  const trinkgeld = $derived(jetzt?.trinkgeld ?? 0);

  let tipOffen = $state(false), tip = $state(""), tipFehler = $state(""), ziehen = $state(false);
  let richten = $state.raw<string[] | null>(null);

  function waehle(betrag: number) { trinkgeldSetzen(abend!, abend!.ort_id, trinkgeld === betrag ? 0 : betrag); fuehlen("tipp"); }
  function anders(e: Event) {
    e.preventDefault();
    const p = tip.trim() ? betragLesen(tip) : 0;
    if (p === null) { tipFehler = "Das ist kein Betrag."; return; }
    trinkgeldSetzen(abend!, abend!.ort_id, p);
    tipOffen = false;
  }
  // Wer weiterbucht, hat noch nicht bezahlt: Das gewählte Trinkgeld fällt wieder weg
  onDestroy(() => { trinkgeldAbwaehlen(); app.abschluss = null; });
</script>

{#snippet bon(z: (typeof zettel)[number], stempel: boolean)}
  {#if zettel.length > 1}<div class="zt">{ortName(z.ort)}</div>{/if}
  <div class="karte bon" class:ab={ende}>
    {#if stempel}<span class="stempel">Bezahlt</span>{/if}
    {#each z.zeilen as g (g.schluessel)}
      {@const b = g.erste}
      <svelte:element this={ende || b.vom_haus ? "div" : "button"} class="bz" role={ende || b.vom_haus ? undefined : "button"}
        onclick={ende || b.vom_haus ? undefined : () => (richten = g.alle.map((x) => x.id))}>
        <span>{g.alle.length} × {b.name}<small>{b.fuer ? fuerWen(g.alle) : b.vom_haus ? "aufs Haus" : fest(b.groesse)}</small></span><b>{b.vom_haus ? "" : euro(kosten(g.alle))}</b>
      </svelte:element>
    {/each}
    {#if z.trinkgeld}<div class="bz"><span>Trinkgeld</span><b>{euro(z.trinkgeld)}</b></div>{/if}
    <div class="ges">{#if z.bezahlt}<span class="stempel ruht">Bezahlt</span>{:else}<span>Summe</span>{/if}<b>{euro(z.summe)}</b></div>
    {#if !ende && !z.bezahlt && z.schon}<div class="bz schon"><span>Davon schon bezahlt</span><b>{euro(z.schon)}</b></div>{/if}
  </div>
{/snippet}

{#snippet rest()}
  {#each zettel as z (z.ort)}{#if z !== zettel[0]}{@render bon(z, false)}{/if}{/each}
  {#if zettel.length > 1}<div class="karte ganz"><div class="fz"><span>Ganzer Abend</span><b>{euro(abendSumme(abend!, alle))}</b></div></div>{/if}
{/snippet}

{#if !abend || !zettel.length}
  <div class="in"><Titel text="Zahlen" zurueck={["heute"]} /><p class="leise">Noch nichts gebucht.</p></div>
  <div class="unten"><Leiste /></div>
{:else}
  <div class="in">
    <h2 class="t">{ende ? "Gute Nacht" : "Zahlen"}</h2>
    {@render bon(zettel[0], ende && !zettel[0].bezahlt)}
    {#if ende}
      {@render rest()}
      <label class="fd">Notiz<input type="text" maxlength="200" placeholder="mit Alex, Geburtstag …" value={abend.notiz}
        oninput={(e) => abendAendern(abend, { notiz: e.currentTarget.value })} /></label>
      <div class="karte sicher"><div class="fz"><span>Letzte Sicherung<small>{sicherungText()}</small></span><button class="chip" onclick={() => sichern.sichern()}>Sichern</button></div></div>
    {:else}
      {#if jetzt && !jetzt.bezahlt}
        <div class="zt">Trinkgeld{zettel.length > 1 ? `, ${ortName(jetzt.ort)}` : ""}</div>
        <div class="tg" style:grid-template-columns={stufen.length === 2 ? "repeat(3, minmax(0, 1fr))" : stufen.length ? "2fr 1fr" : "1fr"}>
          {#each stufen as s (s.betrag)}
            <button aria-pressed={trinkgeld === s.betrag - offen} onclick={() => waehle(s.betrag - offen)}>auf {s.betrag % 100 ? komma(s.betrag) : s.betrag / 100}&nbsp;€<small>{s.text}</small></button>
          {/each}
          <button onclick={() => { tip = trinkgeld ? komma(trinkgeld) : ""; tipFehler = ""; tipOffen = true; }}>Anders</button>
        </div>
      {/if}
      {@render rest()}
    {/if}
  </div>
  <div class="unten">
    {#if ende}
      <div class="reihe zwei"><button class="neben" onclick={() => { fuehlen("zurueck"); abendOeffnen(abend); }}><Symbol bild="zurueck" />Doch nicht</button>
        <button class="haupt" onclick={() => gehe("rueckblick")}>Fertig</button></div>
    {:else}
      <button class="haupt" onclick={abendBeenden}>Abend beenden</button>
      <div class="reihe gleich"><button class="neben" onclick={() => gehe("heute")}>Weiter buchen</button>
        <button class="neben" onclick={() => (ziehen = true)}>Weiterziehen</button></div>
    {/if}
  </div>
{/if}

<Sichern bind:this={sichern} />
<OrtBlatt bind:offen={ziehen} ziehen fertig={() => gehe("heute")} />
<Blatt bind:offen={tipOffen} titel="Trinkgeld">
  <form onsubmit={anders}>
    <!-- svelte-ignore a11y_autofocus -->
    <label class="fd">Betrag in €<input type="text" inputmode="decimal" autocomplete="off" bind:value={tip} oninput={() => (tipFehler = "")} autofocus /></label>
    <p class="fehl" role="alert">{tipFehler}</p>
    <button class="haupt">Übernehmen</button>
  </form>
</Blatt>
{#if richten && daten.laufend}<RichtenBlatt abend={daten.laufend} ids={richten} fertig={() => (richten = null)} />{/if}

<style>
  .bon { position: relative; padding: 8px 18px 16px; border-radius: 26px; }
  .bz { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-height: 58px; padding: 10px 0; border-bottom: 1px solid var(--trenn); }
  .bz span { min-width: 0; overflow-wrap: anywhere; }
  .bz b { font-weight: 620; }
  .bz small { display: block; font-size: 15px; color: var(--ink2); }
  .schon { border-bottom: 0; padding-bottom: 0; }
  .ges { display: flex; justify-content: space-between; align-items: baseline; padding-top: 14px; font-weight: 620; }
  .ges b { font: 680 30px/1 var(--gross); letter-spacing: -.03em; }
  .ganz, .sicher { margin-top: 16px; }

  .tg { display: grid; gap: 8px; }
  .tg button { min-height: 52px; padding: 0 4px; border-radius: 26px; text-align: center; font-weight: 600; background: var(--f2); box-shadow: inset 0 1px 0 var(--licht);
    font-size: min(17px, 4.2vw); white-space: nowrap; line-height: 1.2; }
  .tg button[aria-pressed="true"] { background: linear-gradient(180deg, var(--k1), var(--k2)); color: var(--kink); }
  .tg small { display: block; font-size: min(13px, 3.9vw); font-weight: 450; opacity: .8; }

  /* Der abgerissene Zettel */
  .bon.ab { border-radius: 26px 26px 0 0; padding-bottom: 34px; animation: ab .5s cubic-bezier(.3, 1.4, .5, 1);
    --zacken: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 18px 100%; -webkit-mask: var(--zacken); mask: var(--zacken); }
  .bon.ab:has(> .stempel:not(.ruht)) { padding-bottom: 88px; }
  @keyframes ab { 35% { transform: translateY(10px) rotate(.6deg); } }
  .stempel { position: absolute; right: 24px; bottom: 28px; border: 3px solid var(--akz); color: var(--akz); border-radius: 12px; padding: 5px 13px; font: 750 21px/1.2 var(--gross);
    rotate: -9deg; background: var(--g1); animation: stempel .28s .3s ease-out both; }
  .stempel.ruht { position: static; animation: none; font-size: 16px; padding: 3px 10px; border-width: 2.5px; rotate: -4deg; background: none; }
  @keyframes stempel { from { opacity: 0; scale: 1.7; } }
</style>
