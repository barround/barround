<!-- Ein vergangener Abend: Kurve, alle Getränke, Tag, Orte und Trinkgeld, Notiz. Alles lässt sich noch ändern.
     Die Kurve rechnet mit dem heutigen Gewicht; je Abend wird keins gespeichert. -->
<script lang="ts">
  import { onDestroy } from "svelte";
  import { abendAendern, abendLoeschen, ortImAbendAendern, tagAendern } from "../../lib/daten/aktionen";
  import { app, buchungenVon, daten, melden, ortName } from "../../lib/daten/app.svelte";
  import { promilleAn } from "../../lib/daten/geraet.svelte";
  import { abendSumme, anzahl, istGetraenk, orteDesAbends, trinkgeldSumme } from "../../lib/kern/zahlen";
  import { betragLesen, euro, istTag, komma, ms, tagText, tageZwischen, tagVon, umTage } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import Leiste from "../../lib/ui/Leiste.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe, weg } from "../../lib/weg.svelte";
  import Ablauf from "../heute/Ablauf.svelte";
  import EintragBlatt from "../heute/EintragBlatt.svelte";
  import Kurve from "../heute/Kurve.svelte";

  const id = weg.teile[2], zurueck = weg.teile[3] === "alle" ? ["rueckblick", "abende"] : ["rueckblick"];
  const entwurf = $derived(app.entwurf?.id === id ? app.entwurf : null);
  const abend = $derived(entwurf ?? daten.vergangene.find((a) => a.id === id) ?? null);
  const alle = $derived(buchungenVon(id));
  const tag = $derived(abend ? tagVon(abend.beginn) : "");
  const orte = $derived(abend ? orteDesAbends(abend, alle) : []);
  $effect(() => { if (!abend) gehe(...zurueck); });
  // Ohne Getränk bleibt von einem nachgetragenen Abend nichts zurück
  onDestroy(() => { if (app.entwurf?.id === id) app.entwurf = null; });

  let eintrag = $state.raw<string[] | null>(app.entwurf?.id === id ? [] : null);
  let tagOffen = $state(false), neuerTag = $state(""), ortOffen = $state(false), altOrt = $state(""), neuOrt = $state(""), trinkgeld = $state(""), fehler = $state("");

  function tagOk(e: Event) {
    e.preventDefault();
    if (!istTag(neuerTag)) { fehler = "Bitte einen Tag eintragen."; return; }
    const n = tageZwischen(tag, neuerTag);
    if (neuerTag > daten.heute || alle.some((b) => ms(umTage(b.zeit, n)) > Date.now())) { fehler = "Dieser Zeitpunkt kommt erst noch."; return; }
    tagAendern(abend!, neuerTag);
    tagOffen = false;
  }
  function ortAuf(o: string) {
    altOrt = neuOrt = o;
    trinkgeld = abend!.trinkgeld[o] ? komma(abend!.trinkgeld[o]) : "";
    fehler = "";
    ortOffen = true;
  }
  function ortOk(e: Event) {
    e.preventDefault();
    const p = trinkgeld.trim() ? betragLesen(trinkgeld) : 0;
    if (p === null) { fehler = "Das ist kein Betrag."; return; }
    ortImAbendAendern(abend!, altOrt, neuOrt, p);
    ortOffen = false;
  }
  const waehlbar = $derived([...new Set([altOrt, ...daten.offeneOrte.map((o) => o.id), ""])]);
</script>

{#if abend}
  <div class="in kurz">
    <Titel text={tag === daten.heute ? "Heute" : tagText(tag)} {zurueck} />
    <p class="leise wo">{orte.map(ortName).join(", ")}</p>
    <div class="kacheln"><div class="kc"><b>{euro(abendSumme(abend, alle))}</b><span>ausgegeben</span></div>
      <div class="kc"><b>{anzahl(alle)}</b><span>{anzahl(alle) === 1 ? "Getränk" : "Getränke"}</span></div></div>
    {#if promilleAn() && alle.some((b) => istGetraenk(b) && b.alkohol_g)}<div class="karte kurve"><Kurve buchungen={alle.filter(istGetraenk)} jetzt={null} ende={ms(abend.ende!)} /></div>{/if}
    {#if alle.length}<div class="karte"><Ablauf buchungen={alle} trinkgeld={trinkgeldSumme(abend)} oeffnen={(ids) => (eintrag = ids)} /></div>{/if}
    <button class="neben dazu" onclick={() => (eintrag = [])}><Symbol bild="plus" />Getränk nachtragen</button>
    {#if alle.length}
      <div class="karte">
        <Zeile text="Tag" unter={tagText(tag)} tun={() => { neuerTag = tag; fehler = ""; tagOffen = true; }} />
        {#each orte as o (o)}<Zeile text={ortName(o)} unter={abend.trinkgeld[o] ? `${euro(abend.trinkgeld[o])} Trinkgeld` : "Kein Trinkgeld"} tun={() => ortAuf(o)} />{/each}
      </div>
      <label class="fd">Notiz<input type="text" maxlength="200" value={abend.notiz} oninput={(e) => abendAendern(abend, { notiz: e.currentTarget.value })} /></label>
      <div class="weg"><Halten text="Abend löschen" aktion={() => { abendLoeschen(abend); melden("Abend gelöscht"); }} /></div>
    {/if}
  </div>
  {#if eintrag}<EintragBlatt {abend} ids={eintrag} fertig={() => (eintrag = null)} />{/if}
{/if}
<div class="unten"><Leiste /></div>

<Blatt bind:offen={tagOffen} titel="Welcher Tag?">
  <form onsubmit={tagOk} oninput={() => (fehler = "")}>
    <label class="fd">Tag<input type="date" max={daten.heute} bind:value={neuerTag} /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">Übernehmen</button><button type="button" class="neben" onclick={() => (tagOffen = false)}>Abbrechen</button>
  </form>
</Blatt>
<Blatt bind:offen={ortOffen} titel="Ort und Trinkgeld">
  <form onsubmit={ortOk} oninput={() => (fehler = "")}>
    <label class="fd">Ort<select bind:value={neuOrt}>{#each waehlbar as o (o)}<option value={o}>{ortName(o)}</option>{/each}</select></label>
    <label class="fd">Trinkgeld in €<input type="text" inputmode="decimal" placeholder="0" autocomplete="off" bind:value={trinkgeld} /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">Übernehmen</button><button type="button" class="neben" onclick={() => (ortOffen = false)}>Abbrechen</button>
  </form>
</Blatt>

<style>
  .wo { margin: -8px 0 16px; }
  .kurve { padding: 16px 18px; }
  .dazu { margin-bottom: 16px; }
  .weg { margin-top: 16px; }
</style>
