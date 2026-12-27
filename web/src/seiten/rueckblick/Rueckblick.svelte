<!-- Rückblick auf einen Monat oder ein Jahr. Blättern mit den Pfeilen oder einem Tipp auf einen Balken. Kein Gesamtwert über
     alles, zur Menge nur die Anzahl. Kommt man von einem Abend zurück, steht man wieder an derselben Stelle. -->
<script lang="ts" module>
  const wahl = $state({ zeitraum: "" });      // "": der laufende Monat
  let stelle = 0;                              // wie weit gerollt war
</script>

<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { buchungenVon, daten, ortName } from "../../lib/daten/app.svelte";
  import { budget } from "../../lib/daten/geraet.svelte";
  import { balkenMonate, dauer, dauerText, imZeitraum, istJahr, lieblinge, nachOrten, rekorde, rueck, summeVon, vergleich, weiter, wofuer, type Liebling, type OrtZeile, type Rueck } from "../../lib/kern/rueckblick";
  import { anzahl, getraenkeText, kosten, orteDesAbends } from "../../lib/kern/zahlen";
  import { euro, euroKurz, monatText, tagText } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Leiste from "../../lib/ui/Leiste.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import Nachtragen from "./Nachtragen.svelte";

  const alle = $derived(daten.vergangene.map((a) => rueck(a, buchungenVon(a.id))));
  const jetzt = $derived(daten.heute.slice(0, 7));
  const z = $derived(wahl.zeitraum || jetzt), jahr = $derived(istJahr(z)), heutiger = $derived(jahr ? jetzt.slice(0, 4) : jetzt);
  const erster = $derived((alle.at(-1)?.tag ?? daten.heute).slice(0, 7));
  const l = $derived(imZeitraum(alle, z)), summe = $derived(summeVon(l));
  const titel = $derived(jahr ? z : monatText(z));
  const setzen = (neu: string) => { wahl.zeitraum = neu === jetzt ? "" : neu; };

  const balken = $derived(balkenMonate(z, erster, daten.heute).map((m) => ({ m, summe: summeVon(imZeitraum(alle, m)) })));
  const hoechster = $derived(Math.max(1, ...balken.map((b) => b.summe)));
  const kurz = (m: string, zeichen: number) => new Date(m + "-15T12:00").toLocaleDateString("de-DE", { month: "long" }).slice(0, zeichen);

  const orte = $derived(nachOrten(l)), arten = $derived(wofuer(l)), top = $derived(lieblinge(l)), rek = $derived(rekorde(l));
  const getraenke = $derived(l.reduce((s, x) => s + anzahl(x.buchungen), 0));
  const imBudget = $derived(l.filter((x) => x.summe <= budget.tag).length);
  const meta = $derived([alle.length ? vergleich(alle, z, daten.heute) : "", z === heutiger && daten.laufend ? "ohne den laufenden Abend" : ""].filter(Boolean).join(" · "));

  let ort = $state.raw<OrtZeile | null>(null), lieb = $state.raw<Liebling | null>(null), blatt = $state(false), nachtragen: Nachtragen;
  const name = (x: Rueck) => (x.tag === daten.heute ? "Heute" : tagText(x.tag));
  const wo = (x: Rueck) => orteDesAbends(x.abend, x.buchungen).map(ortName).join(", ");
  const auf = (x: Rueck) => gehe("rueckblick", "abend", x.abend.id);
  const dort = (x: Rueck, o: string) => x.buchungen.filter((b) => b.ort_id === o);

  let seite: HTMLElement;
  onMount(() => { seite.scrollTop = stelle; });
  onDestroy(() => { stelle = seite?.scrollTop ?? 0; });
</script>

<div class="in kurz" bind:this={seite} onscroll={() => (stelle = seite.scrollTop)}>
  {#if !alle.length}
    <h2 class="t">Rückblick</h2>
    <p class="leise leer">Noch keine Abende</p>
    <button class="neben" onclick={() => nachtragen.auf()}><Symbol bild="plus" />Abend nachtragen</button>
  {:else}
    <div class="seg" role="group" aria-label="Zeitraum"><button aria-pressed={!jahr} onclick={() => { if (jahr) setzen(z === jetzt.slice(0, 4) ? jetzt : `${z}-12`); }}>Monat</button>
      <button aria-pressed={jahr} onclick={() => setzen(z.slice(0, 4))}>Jahr</button></div>
    <div class="blt"><h2 class="t" aria-live="polite">{titel}</h2>
      <button aria-label="{jahr ? 'Jahr' : 'Monat'} davor" disabled={z <= erster.slice(0, z.length)} onclick={() => setzen(weiter(z, -1))}><Symbol bild="links" /></button>
      <button aria-label="{jahr ? 'Jahr' : 'Monat'} danach" disabled={z >= heutiger} onclick={() => setzen(weiter(z, 1))}><Symbol bild="rechts" /></button></div>
    <div class="summe">{euro(summe).slice(0, -5)}<small>{euro(summe).slice(-5)}</small></div>
    {#if meta}<p class="meta">{meta}</p>{/if}
    {#if balken.length > 1}
      <div class="sae" class:zwoelf={jahr}>
        {#each balken as b (b.m)}
          <button class:an={jahr ? b.summe > 0 : b.m === z} disabled={b.m > jetzt || b.m < erster} aria-label="{monatText(b.m)}, {euro(b.summe)}" onclick={() => setzen(b.m)}>
            <i style:height="{b.summe ? Math.max(8, Math.round((b.summe / hoechster) * 104)) : 4}px"></i>{kurz(b.m, jahr ? 1 : 3)}</button>
        {/each}
      </div>
    {/if}
    {#if l.length}
      <div class="kacheln">
        <div class="kc"><b>{l.length}</b><span>{l.length === 1 ? "Abend" : "Abende"}, {orte.length}&nbsp;{orte.length === 1 ? "Ort" : "Orte"}</span></div>
        <div class="kc"><b>{getraenke}</b><span>{getraenke === 1 ? "Getränk" : "Getränke"}</span></div>
        <div class="kc"><b>{euroKurz(Math.round(summe / l.length))}</b><span>je Abend</span></div>
        {#if budget.tag}<div class="kc"><b>{imBudget} von {l.length}</b><span>im Tagesbudget</span></div>{/if}
      </div>
    {:else}<p class="leise leer">Keine Abende</p>{/if}
    <button class="neben" onclick={() => gehe("rueckblick", "abende")}>Alle Abende<Symbol bild="rechts" /></button>
    {#if orte.length}
      <div class="zt">Orte</div>
      <div class="karte">{#each orte as o (o.ort)}<Zeile text={ortName(o.ort)} unter="{o.abende.length} {o.abende.length === 1 ? 'Abend' : 'Abende'}" wert={euro(o.summe)} tun={() => { ort = o; lieb = null; blatt = true; }} />{/each}</div>
    {/if}
    {#if arten.length}
      <div class="zt">Wofür</div>
      <div class="karte">{#each arten as a (a.name)}<div class="wf"><span>{a.name}</span><b>{euro(a.summe)}</b><div><i style:width="{Math.max(1, (a.summe / summe) * 100)}%"></i></div></div>{/each}</div>
    {/if}
    {#if top.length}
      <div class="zt">Lieblingsgetränke</div>
      <div class="karte">{#each top as t (t.schluessel)}<Zeile text={t.name} unter="{t.anzahl} ×" wert={euro(t.summe)} tun={() => { lieb = t; ort = null; blatt = true; }} />{/each}</div>
    {/if}
    {#if rek}
      <div class="zt">Rekorde</div>
      <div class="karte"><Zeile text="Teuerster Abend" unter="{name(rek.teuerster)} · {wo(rek.teuerster)}" wert={euro(rek.teuerster.summe)} tun={() => auf(rek.teuerster)} />
        {#if rek.laengster}{@const x = rek.laengster}<Zeile text="Längster Abend" unter="{name(x)} · {wo(x)}" wert={dauerText(dauer(x))} tun={() => auf(x)} />{/if}</div>
    {/if}
  {/if}
</div>
<div class="unten"><Leiste /></div>
<Nachtragen bind:this={nachtragen} />

<Blatt bind:offen={blatt} titel={ort ? ortName(ort.ort) : lieb?.name ?? ""}>
  <p class="unter">{titel}</p>
  <div>
    {#if ort}{@const o = ort}{#each o.abende as x (x.abend.id)}<Zeile text={name(x)} unter={getraenkeText(anzahl(dort(x, o.ort)))} wert={euro(kosten(dort(x, o.ort)) + (x.abend.trinkgeld[o.ort] ?? 0))} tun={() => auf(x)} />{/each}
    {:else if lieb}{#each lieb.abende as x (x.rueck.abend.id)}<Zeile text={name(x.rueck)} unter={wo(x.rueck)} wert="{x.anzahl} ×" tun={() => auf(x.rueck)} />{/each}{/if}
  </div>
  <button class="neben" onclick={() => (blatt = false)}>Fertig</button>
</Blatt>

<style>
  .leer { margin: 20px 0; }
  .seg button { flex: 1; }
  .blt { display: flex; align-items: center; gap: 4px; margin: 16px 0 2px; }
  .blt .t { flex: 1; min-width: 0; margin: 0; }
  .blt button { width: 48px; height: 48px; border-radius: 24px; display: grid; place-items: center; background: var(--f2); }
  .blt button:disabled { opacity: .35; }
  .summe { font: 680 clamp(44px, 15vw, 60px)/1.05 var(--gross); letter-spacing: -.045em; white-space: nowrap; }
  .summe small { font-size: .55em; font-weight: 560; letter-spacing: -.02em; }
  .meta { color: var(--ink2); font-size: 16px; margin-top: 4px; }
  .sae { display: flex; align-items: flex-end; gap: 10px; height: 150px; margin-top: 20px; }
  .sae button { flex: 1; max-width: 72px; min-width: 0; min-height: 48px; display: flex; flex-direction: column; justify-content: flex-end; text-align: center; font-size: 15px; color: var(--ink2); }
  .sae i { display: block; width: 100%; border-radius: 12px; margin-bottom: 7px; background: color-mix(in oklab, var(--ink) 16%, var(--f2)); transition: height .35s cubic-bezier(.2, .8, .2, 1); }
  .sae .an { color: var(--ink); font-weight: 640; }
  .sae .an i { background: linear-gradient(180deg, var(--k1), var(--k2)); box-shadow: 0 8px 24px -8px var(--k2); }
  .zwoelf { gap: 4px; }
  .zwoelf i { border-radius: 7px; }
  .kacheln { margin: 20px 0 14px; }
  .kc b { font-size: clamp(22px, 7vw, 32px); }
  .kacheln:has(> :nth-child(3):last-child) { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .kacheln:has(> :nth-child(3):last-child) .kc { padding: 14px 10px; border-radius: 22px; }
  .kacheln:has(> :nth-child(3):last-child) b { font-size: clamp(18px, 5.6vw, 24px); }
  .wf { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; padding: 14px 0; }
  .wf + .wf { border-top: 1px solid var(--trenn); }
  .wf span { font-weight: 600; overflow-wrap: break-word; }
  .wf b { font-weight: 620; }
  .wf div { grid-column: 1 / -1; height: 8px; border-radius: 8px; background: color-mix(in oklab, var(--ink) 13%, transparent); overflow: hidden; }
  .wf i { display: block; height: 100%; border-radius: 8px; background: linear-gradient(90deg, var(--k2), var(--k1)); }
</style>
