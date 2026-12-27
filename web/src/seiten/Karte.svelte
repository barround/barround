<!-- Die Karte: Eine Tafel antippen bucht und führt zurück auf Heute, der Name öffnet die Seite des Getränks. Als Runde
     (#/karte/runde) legt jeder Tipp eins aufs Tablett. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { buchungenHier, dazugeschrieben, hier, karteVon } from "../lib/daten/aktionen";
  import { app, daten, melden } from "../lib/daten/app.svelte";
  import { fuehlen } from "../lib/daten/geraet.svelte";
  import { tablett, tablettSetzen } from "../lib/daten/runde.svelte";
  import { ARTEN, getraenk, type ArtId } from "../lib/kern/karte";
  import { auffrischen, dazu, RUNDE_MAX, tablettAnzahl, tablettSumme, voll, type Bepreist } from "../lib/kern/runde";
  import { ZUM_ANFANGEN } from "../lib/kern/standardkarte";
  import type { Getraenk } from "../lib/kern/typen";
  import { favoriten, getraenkeText } from "../lib/kern/zahlen";
  import { betragLesen, euro } from "../lib/kern/zeit";
  import Blatt from "../lib/ui/Blatt.svelte";
  import Symbol from "../lib/ui/Symbol.svelte";
  import { gehe, weg } from "../lib/weg.svelte";
  import Buchen from "./heute/Buchen.svelte";
  import Getraenke from "./heute/Getraenke.svelte";
  import GetraenkBlatt from "./heute/GetraenkBlatt.svelte";
  import RundeBlatt from "./heute/RundeBlatt.svelte";

  const runde = weg.teile[1] === "runde";
  const karte = $derived(karteVon(hier()));
  const t = $derived(tablett()), n = $derived(tablettAnzahl(t));
  let rundeOffen = $state(runde && weg.teile[2] === "nochmal");
  // Seit dem letzten Mal kann sich ein Preis geändert haben
  if (runde) untrack(() => { if (t.posten.length) tablettSetzen(auffrischen(t, karte)); });

  /** Für die Runde: zuerst, was heute schon da war, dann das Übliche. Einmal gelesen, damit nichts unter dem Finger wandert. */
  const zuletztIds = untrack(() => {
    if (!runde) return [];
    const ids = [...buchungenHier().reverse().map((b) => b.getraenk_id), ...favoriten(daten.buchungen, hier(), app.jetzt).map((f) => f.getraenk_id), ...ZUM_ANFANGEN.map(([id]) => id)];
    return [...new Set(ids)].filter((id) => getraenk(karte, id)).slice(0, 6);
  });
  const zuletzt = $derived(zuletztIds.map((id) => getraenk(karte, id)).filter((g) => g !== undefined));

  let buchen: Buchen, seite = $state.raw<Getraenk | null>(null);
  function aufsTablett(was: Bepreist) {
    if (voll(t)) { melden(`Höchstens ${RUNDE_MAX} auf einmal`); return; }
    tablettSetzen(dazu(t, was));
    fuehlen("tipp");
  }
  const marke = (g: Getraenk, groesse: string | null) => t.posten.filter((p) => p.was.getraenk_id === g.id
    && (groesse === null ? p.was.mischer_id !== null : p.was.mischer_id === null && p.was.groesse === groesse)).reduce((s, p) => s + p.anzahl, 0);

  let offen = $state(false), name = $state(""), preis = $state(""), groesse = $state(""), art = $state<ArtId | null>(null), fehler = $state("");
  function frei(e: Event) {
    e.preventDefault();
    const p = betragLesen(preis);
    if (!name.trim()) { fehler = "Bitte eintragen, was es war."; return; }
    if (p === null) { fehler = "Bitte einen Preis eintragen."; return; }
    if (!art) { fehler = "Welche Art ist es?"; return; }
    offen = false;
    buchen.fertig(dazugeschrieben(name.trim(), groesse.trim(), p, art));
  }
</script>

<div class="in">
  <div class="kopf"><h2 class="t">{runde ? "Runde" : "Karte"}</h2>
    {#if !runde}<button class="mini" onclick={() => gehe("karte", "runde")}><Symbol bild="runde" />Runde</button>{/if}</div>
  <Getraenke {karte} {zuletzt} marke={runde ? marke : undefined} nehmen={(w) => buchen.nehmen(w)} mischen={(g) => buchen.mischen(g)} zeigen={(g) => (seite = g)} />
</div>
{#snippet fehlt()}<button class="neben fehlt" onclick={() => { name = preis = groesse = fehler = ""; art = null; offen = true; }}>Steht nicht auf der Karte</button>{/snippet}
<div class="unten"><div class="reihe">
  {#if runde}
    {@render fehlt()}
    <div class="reihe zwei"><button class="neben" aria-label="Zurück" onclick={() => gehe("heute")}><Symbol bild="links" /></button>
      <button class="haupt" disabled={!n} onclick={() => (rundeOffen = true)}>{n ? `${getraenkeText(n)}, ${euro(tablettSumme(t))}` : "Getränke antippen"}</button></div>
  {:else}<div class="reihe zwei"><button class="neben" aria-label="Zurück" onclick={() => gehe("heute")}><Symbol bild="links" /></button>{@render fehlt()}</div>{/if}
</div></div>
<Buchen bind:this={buchen} aufs={runde ? aufsTablett : undefined} />
{#if seite}<GetraenkBlatt {karte} g={seite} ort={hier()} nehmen={(w) => { seite = null; buchen.nehmen(w); }} mischen={(g) => { seite = null; buchen.mischen(g); }} fertig={() => (seite = null)} />{/if}
{#if runde}<RundeBlatt bind:offen={rundeOffen} />{/if}

<Blatt bind:offen titel="Steht nicht auf der Karte">
  <form onsubmit={frei} oninput={() => (fehler = "")}>
    <!-- svelte-ignore a11y_autofocus -->
    <label class="fd">Was<input type="text" maxlength="60" bind:value={name} autofocus /></label>
    <div class="paar">
      <label class="fd">Preis in €<input type="text" inputmode="decimal" autocomplete="off" bind:value={preis} /></label>
      <label class="fd">Größe<input type="text" maxlength="24" placeholder="0,5 l" autocomplete="off" bind:value={groesse} /></label>
    </div>
    <div class="chips um">
      {#each ARTEN as a (a.id)}<button type="button" class="chip" aria-pressed={art === a.id} onclick={() => { art = a.id; fehler = ""; }}>{a.name}</button>{/each}
    </div>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">{runde ? "Merken" : "Merken und buchen"}</button>
  </form>
</Blatt>

<style>
  .fehlt { padding: 0 10px; white-space: nowrap; font-size: min(17px, 4.7vw); }
</style>
