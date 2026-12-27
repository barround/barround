<!-- Heute: der Deckel. Oben die Kachel, darunter was schon dasteht; die ganze Zeile bucht noch eins. -->
<script lang="ts">
  import { buchungenHier, hier, karteVon, letzte, letztesFuer, letztesVomHaus, nochEins, rundeNochmal, zuruecknehmen } from "../lib/daten/aktionen";
  import { app, buchungenVon, daten, ortName } from "../lib/daten/app.svelte";
  import { budget, promille, promilleAn } from "../lib/daten/geraet.svelte";
  import { tablett, tablettSetzen } from "../lib/daten/runde.svelte";
  import { mischName, mischungenFuer, waehlen, type Gewaehlt } from "../lib/kern/karte";
  import { promilleText, schaetzen } from "../lib/kern/promille";
  import { tablettAnzahl, tablettSumme } from "../lib/kern/runde";
  import { ZUM_ANFANGEN } from "../lib/kern/standardkarte";
  import { fest } from "../lib/kern/text";
  import type { Getraenk } from "../lib/kern/typen";
  import { abendSumme, anzahl, bekannteNamen, favoriten, fuerWen, getraenkeText, gruppen, istGetraenk, kosten, massgeblich, meins, orteDesAbends } from "../lib/kern/zahlen";
  import { euro } from "../lib/kern/zeit";
  import Blatt from "../lib/ui/Blatt.svelte";
  import Leiste from "../lib/ui/Leiste.svelte";
  import Striche from "../lib/ui/Striche.svelte";
  import Symbol from "../lib/ui/Symbol.svelte";
  import Zeile from "../lib/ui/Zeile.svelte";
  import { gehe } from "../lib/weg.svelte";
  import Ablauf from "./heute/Ablauf.svelte";
  import Buchen from "./heute/Buchen.svelte";
  import EintragBlatt from "./heute/EintragBlatt.svelte";
  import Kachel from "./heute/Kachel.svelte";
  import Kurve from "./heute/Kurve.svelte";
  import OrtBlatt from "./heute/OrtBlatt.svelte";
  import RichtenBlatt from "./heute/RichtenBlatt.svelte";
  import RundeZeigen from "./heute/RundeZeigen.svelte";

  const abend = $derived(daten.laufend);
  const alle = $derived(abend ? buchungenVon(abend.id) : []);
  const hierGebucht = $derived(buchungenHier());
  const selbst = $derived(gruppen(hierGebucht.filter((b) => meins(b) && !b.vom_haus)));
  const fuerAndere = $derived(gruppen(hierGebucht.filter((b) => b.fuer && !b.runde)));
  /** Eine Runde ist eine Zeile, die jüngste oben. Drin steht nur, was die anderen bekamen. */
  const runden = $derived.by(() => {
    const m = new Map<string, typeof hierGebucht>();
    for (const b of hierGebucht) if (b.fuer && b.runde) { const l = m.get(b.runde); if (l) l.push(b); else m.set(b.runde, [b]); }
    return [...m].map(([id, l]) => ({ id, l })).reverse();
  });
  const t = $derived(tablett());
  const vomHaus = $derived(gruppen(hierGebucht.filter((b) => b.vom_haus)));
  const vorher = $derived(abend ? orteDesAbends(abend, alle).filter((o) => o !== abend.ort_id).reverse() : []);
  const zuletzt = $derived(letzte());
  const zuletztRunde = $derived(runden.some((r) => r.id === zuletzt?.runde) ? zuletzt!.runde! : "");
  function nochmal() { tablettSetzen(rundeNochmal(zuletztRunde)); gehe("karte", "runde", "nochmal"); }
  const getrunken = $derived(alle.filter(meins));

  // Alkoholfreies allein braucht keine Schätzung
  const schaetzung = $derived(promilleAn() && getrunken.some((b) => b.alkohol_g !== 0)
    ? schaetzen(getrunken.filter(istGetraenk), promille, app.jetzt) : null);

  interface Vorschlag { schluessel: string; oft: boolean; name: string; was: Gewaehlt | null; mischen: { g: Getraenk; vor: string } | null }
  const vorschlaege = $derived.by(() => {
    const karte = karteVon(hier()), l: Vorschlag[] = [];
    const finde = (id: string) => karte.drinks.find((d) => d.id === id && !d.hidden);
    for (const f of favoriten(daten.buchungen, hier(), app.jetzt)) {
      const g = finde(f.getraenk_id);
      if (!g || l.length >= 4) continue;
      if (f.mischer_id !== null) {
        if (!mischungenFuer(karte, g).length) continue;
        const womit = finde(f.mischer_id) ?? null;
        l.push({ schluessel: `${g.id}|+${womit?.id ?? ""}`, oft: true, name: mischName(g, womit), was: null, mischen: { g, vor: womit?.id ?? "" } });
      } else {
        const s = g.sizes.find((x) => x.label === f.groesse);
        if (s) l.push({ schluessel: `${g.id}|${s.label}`, oft: true, name: g.name, was: waehlen(karte, g, s), mischen: null });
      }
    }
    // Kennt die App den Ort noch kaum, füllt sie mit Üblichem auf
    for (const [id, groesse] of ZUM_ANFANGEN) {
      const g = finde(id), s = g?.sizes.find((x) => x.label === groesse), schluessel = `${id}|${groesse}`;
      if (g && s && l.length < 4 && !l.some((v) => v.schluessel === schluessel)) l.push({ schluessel, oft: false, name: g.name, was: waehlen(karte, g, s), mischen: null });
    }
    const schonDa = new Set(hierGebucht.filter((b) => meins(b) && !b.vom_haus).map((b) => b.getraenk_id + "|" + (b.mischer_id === null ? b.groesse : "+" + b.mischer_id)));
    return l.filter((v) => !schonDa.has(v.schluessel));
  });

  let buchen: Buchen;
  let ortOffen = $state(false), verlaufOffen = $state(false), fuerOffen = $state(false), wer = $state("");
  let eintrag = $state.raw<string[] | null>(null), richten = $state.raw<string[] | null>(null), rundeAuf = $state("");
  // Fällt der letzte Eintrag weg, gibt es keinen Verlauf mehr
  $effect(() => { if (!getrunken.length) verlaufOffen = false; });

  const namen = $derived(bekannteNamen(daten.buchungen).slice(0, 12));
  function fuer(name: string) { letztesFuer(name); fuerOffen = false; }
  const strichNeu = $derived(app.regung && !app.regung.zurueck ? app.regung.zeile : "");
</script>

{#snippet plus()}<span class="pl"><Symbol bild="plus" /></span>{/snippet}

<div class="in">
  <div class="kopf">
    <div class="links">
      <button class="haus" aria-label="Zur Startseite" onclick={() => { if (!abend) app.ortWahl = null; gehe("ort"); }}><Symbol bild="haus" /></button>
      <button class="ort" onclick={() => (ortOffen = true)}><span>{ortName(hier())}</span><Symbol bild="ab" /></button>
    </div>
    <button class="mini" onclick={() => gehe("zahlen")}><Symbol bild="bon" />Zahlen</button>
  </div>

  <Kachel summe={abend ? abendSumme(abend, alle) : 0} anzahl={anzahl(alle)} budget={massgeblich(budget, daten.ausgegeben)}
    promille={schaetzung ? promilleText(schaetzung.jetzt, schaetzung.mindestens) : ""} oeffnen={getrunken.length ? () => (verlaufOffen = true) : undefined} />

  {#if selbst.length}
    <div class="liste">
      {#each selbst as g (g.schluessel)}
        {@const b = g.erste}
        <button class="z" aria-label="{b.name} {b.groesse} buchen" onclick={() => nochEins(b)}>
          <span><b>{b.name}</b><span class="u">{b.groesse ? fest(b.groesse) + " · " : ""}{euro(b.preis_cent)}<Striche anzahl={g.alle.length} neu={strichNeu === b.name + b.groesse} /></span></span>
          {@render plus()}
        </button>
      {/each}
    </div>
  {/if}
  {#if t.posten.length}<div class="karte ang"><Zeile text="Runde angefangen" unter="{getraenkeText(tablettAnzahl(t))} · {euro(tablettSumme(t))}" tun={() => gehe("karte", "runde")} /></div>{/if}
  {#if runden.length || fuerAndere.length}
    <div class="zt">Für andere</div>
    <div class="karte">
      {#each runden as r (r.id)}
        <button class="zl" onclick={() => (rundeAuf = r.id)}><span>Runde, {getraenkeText(r.l.length)}<small>{fuerWen(r.l)}</small></span><b>{euro(kosten(r.l))}</b></button>
      {/each}
      {#each fuerAndere as g (g.schluessel)}
        <button class="zl" onclick={() => (richten = g.alle.map((b) => b.id))}><span>{g.alle.length} × {g.erste.name}<small>{fuerWen(g.alle)}</small></span><b>{euro(kosten(g.alle))}</b></button>
      {/each}
    </div>
  {/if}
  {#if vomHaus.length}
    <div class="zt">Bekommen</div>
    <div class="karte">
      {#each vomHaus as g (g.schluessel)}<Zeile text="{g.alle.length} × {g.erste.name}" unter={[fest(g.erste.groesse), "aufs Haus"].filter(Boolean).join(" · ")}
        tun={() => (eintrag = g.alle.map((b) => b.id))} />{/each}
    </div>
  {/if}
  {#if vorschlaege.length}
    <div class="zt">{vorschlaege.some((v) => v.oft) ? "Wie immer" : "Zum Anfangen"}</div>
    <div>
      {#each vorschlaege as v (v.schluessel)}
        <button class="z" aria-label={v.was ? `${v.name} ${v.was.groesse} buchen` : `${v.name}, Größe wählen`} onclick={() => (v.was ? buchen.nehmen(v.was) : buchen.mischen(v.mischen!.g, v.mischen!.vor))}>
          <span><b>{v.name}</b><span class="u">{v.was ? `${v.was.groesse ? fest(v.was.groesse) + " · " : ""}${v.was.preis_cent === null ? "Preis eintragen" : euro(v.was.preis_cent)}` : "Größe wählen"}</span></span>
          {@render plus()}
        </button>
      {/each}
    </div>
  {/if}
  {#if vorher.length && abend}
    <div class="zt">Vorher</div>
    <div class="karte">
      {#each vorher as o (o)}
        {@const l = alle.filter((b) => b.ort_id === o)}
        <Zeile text={ortName(o)} unter={getraenkeText(anzahl(l)) + (l.length && l.every((b) => b.bezahlt) ? " · bezahlt" : "")}
          wert={euro(kosten(l) + (abend.trinkgeld[o] ?? 0))} tun={() => gehe("zahlen")} />
      {/each}
    </div>
  {/if}
</div>

<div class="unten">
  <div class="reihe" class:zwei={zuletzt && !zuletztRunde && (zuletzt.fuer || zuletzt.vom_haus)} class:drei={zuletzt && (zuletztRunde || (!zuletzt.fuer && !zuletzt.vom_haus))}>
    {#if zuletzt}
      <button class="neben" onclick={zuruecknehmen}><Symbol bild="zurueck" />Zurück</button>
      {#if zuletztRunde}<button class="neben" onclick={nochmal}>Nochmal</button>
      {:else if !zuletzt.fuer && !zuletzt.vom_haus}<button class="neben" onclick={() => { wer = ""; fuerOffen = true; }}>Für wen?</button>{/if}
    {/if}
    <button class="haupt" onclick={() => gehe("karte")}><Symbol bild="karte" />Karte</button>
  </div>
  <Leiste />
</div>

<Buchen bind:this={buchen} />
<OrtBlatt bind:offen={ortOffen} />

<Blatt bind:offen={verlaufOffen} titel="Verlauf">
  {#if promilleAn()}<Kurve buchungen={getrunken.filter(istGetraenk)} jetzt={app.jetzt} />{/if}
  <Ablauf buchungen={getrunken} oeffnen={(ids) => (eintrag = ids)} />
  <button class="haupt" onclick={() => (verlaufOffen = false)}>Fertig</button>
</Blatt>

<Blatt bind:offen={fuerOffen} titel="{zuletzt?.name ?? ''} für …">
  <form onsubmit={(e) => { e.preventDefault(); if (wer.trim()) fuer(wer.trim()); }}>
    {#if namen.length}<div class="chips um">{#each namen as n (n)}<button type="button" class="chip" onclick={() => fuer(n)}>{n}</button>{/each}</div>{/if}
    <label class="fd">{namen.length ? "Jemand anderes" : "Für wen?"}<input type="text" maxlength="30" placeholder="Name" autocomplete="off" bind:value={wer} /></label>
    <button class="haupt">Übernehmen</button>
    <button type="button" class="neben" onclick={() => { letztesVomHaus(); fuerOffen = false; }}>Ging aufs Haus</button>
  </form>
</Blatt>

{#if eintrag && abend}<EintragBlatt {abend} ids={eintrag} fertig={() => (eintrag = null)} />{/if}
{#if rundeAuf}<RundeZeigen id={rundeAuf} fertig={() => (rundeAuf = "")} />{/if}
{#if richten && abend}<RichtenBlatt {abend} ids={richten} fertig={() => (richten = null)} />{/if}

<style>
  .links { display: flex; align-items: center; min-width: 0; }
  .haus { flex: none; width: 48px; height: 48px; margin-left: -12px; display: grid; place-items: center; }
  .ort { display: flex; align-items: center; gap: 8px; min-height: 48px; min-width: 0; font-weight: 620; }
  .ort span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .liste, .ang { margin-top: 20px; }
  .z { width: 100%; min-height: 76px; display: flex; align-items: center; gap: 14px; padding: 10px 0; transition: transform .12s; }
  .z:active { transform: scale(.985); }
  .z > span:first-child { flex: 1; min-width: 0; }
  .z b { display: block; font-weight: 620; font-size: 18px; letter-spacing: -.01em; overflow-wrap: anywhere; }
  .u { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 12px; color: var(--ink2); font-size: 15.5px; min-height: 26px; }
  .pl { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; flex: none; color: var(--akz);
    background: linear-gradient(180deg, color-mix(in oklab, var(--knopf) 88%, #fff), var(--knopf)); box-shadow: inset 0 1px 0 var(--licht); }
</style>
