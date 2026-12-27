<!-- Eine Karte aus einer Datei oder über einen Link: Die Vorschau zeigt, was darin steht und was sich ändert, erst dann wird sie übernommen.
     Ohne `ort` sucht man ihn dabei aus. Mit `waehlen` wird sie nur ausgesucht: für einen Ort, den es noch nicht gibt. -->
<script lang="ts">
  import { karteNachEinlesen, karteUebernehmen, karteVon, nameVergeben, ortAnlegen } from "../../lib/daten/aktionen";
  import { daten, melden, ortName } from "../../lib/daten/app.svelte";
  import { unterschiede } from "../../lib/kern/aendern";
  import { karteAm, kategorienMitInhalt } from "../../lib/kern/karte";
  import { karteHolen } from "../../lib/daten/kartenlink";
  import { DATEI_MAX, kartendateiLesen, type GeleseneKarte } from "../../lib/kern/kartendatei";
  import { DateiFehler } from "../../lib/kern/pruefen";
  import { getraenkeText } from "../../lib/kern/zahlen";
  import { datumText } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Unterschiede from "../aendern/Unterschiede.svelte";

  let { ort = null, fertig, waehlen }: { ort?: string | null; fertig?: (ort: string) => void; waehlen?: (g: GeleseneKarte) => void } = $props();
  let feld: HTMLInputElement;
  let offen = $state(false), gelesen = $state.raw<GeleseneKarte | null>(null), fehler = $state(""), ziel = $state<string | null>(null), name = $state("");
  let behalten = $state(true), liste = $state(false);

  // Zuerst: woher? Danach dasselbe Blatt mit der Vorschau
  let woher = $state(false), link = $state(""), laedt = $state(false);

  export function auswaehlen(): void { gelesen = null; fehler = link = ""; laedt = false; woher = offen = true; }
  function datei(): void { feld.value = ""; feld.click(); }
  function nehmen(inhalt: string) {
    liste = false;
    behalten = true;
    const g = kartendateiLesen(inhalt);
    name = g.name;
    ziel = ort ?? daten.offeneOrte.find((o) => o.name.toLocaleLowerCase("de") === name.toLocaleLowerCase("de"))?.id ?? null;
    gelesen = g;
    woher = false;
  }
  const wort = (e: unknown) => { if (!(e instanceof DateiFehler)) console.warn("Karte nicht lesbar", e); return e instanceof DateiFehler ? e.message : "Die Karte lässt sich nicht lesen."; };
  async function holen(e: Event) {
    e.preventDefault();
    if (laedt || !link.trim()) return;
    fehler = "";
    laedt = true;
    const fuer = link;
    // Wer inzwischen schließt oder den Link ändert, bekommt keine verspätete Karte
    const gilt = () => offen && woher && link === fuer;
    try { const inhalt = await karteHolen(fuer); if (gilt()) nehmen(inhalt); } catch (x) { if (gilt()) fehler = wort(x); }
    laedt = false;
  }

  async function gewaehlt() {
    const d = feld.files?.[0];
    if (!d) return;
    gelesen = null;
    fehler = "";
    woher = false;
    try {
      if (d.size > DATEI_MAX) throw new DateiFehler("Die Datei ist zu groß für eine Karte.");
      nehmen(await d.text());
    } catch (e) { fehler = wort(e); }
    offen = true;
  }

  const neu = $derived(gelesen?.fassungen.at(-1));
  const kategorien = $derived(neu ? kategorienMitInhalt(neu.daten).map((k) => k.name) : []);
  const bisher = $derived(ziel === null ? null : karteAm(daten.karten, ziel));
  const eigene = $derived(bisher?.basis ? unterschiede(bisher.basis.daten, bisher.daten).length : 0);
  const anders = $derived(neu && ziel !== null && bisher ? unterschiede(karteVon(ziel), karteNachEinlesen(ziel, neu, behalten)) : []);

  function uebernehmen(e: Event) {
    e.preventDefault();
    if (waehlen) { waehlen(gelesen!); offen = false; return; }
    let wohin = ziel;
    if (wohin === null) {
      const n = name.trim();
      if (!n) { fehler = "Bitte einen Namen eintragen."; return; }
      if (nameVergeben(n)) { fehler = "Den Namen gibt es schon."; return; }
      wohin = ortAnlegen(n).id;
    }
    karteUebernehmen(wohin, gelesen!, behalten);
    offen = false;
    melden("Karte übernommen");
    fertig?.(wohin);
  }
</script>

<input type="file" hidden accept=".json,.txt,application/json,text/plain" aria-label="Kartendatei" bind:this={feld} onchange={gewaehlt} />
<Blatt bind:offen titel={woher ? "Karte einlesen" : !gelesen ? "Das geht nicht" : liste ? "Was sich ändert" : gelesen.name || "Karte ohne Namen"} zurueck={() => { const war = liste; liste = false; return war; }}>
  {#if woher}
    <button class="haupt" onclick={datei}>Datei auswählen</button>
    <form onsubmit={holen} oninput={() => (fehler = "")}>
      <label class="fd">Oder Link<input type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://" maxlength="2000" bind:value={link} /></label>
      <p class="fehl" role="alert">{fehler}</p>
      <button class="neben" disabled={laedt || !link.trim()}>{laedt ? "Einen Moment …" : "Link laden"}</button>
    </form>
  {:else if !gelesen || !neu}
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt" onclick={auswaehlen}>Nochmal</button>
    <button class="neben" onclick={() => (offen = false)}>Fertig</button>
  {:else if liste}
    <Unterschiede liste={anders} />
    <button class="haupt" onclick={() => (liste = false)}>Zurück</button>
  {:else}
    <p class="unter">{[neu.stand && `Stand ${datumText(neu.stand)}`, neu.bezeichnung, gelesen.fassungen.length > 1 && `${gelesen.fassungen.length} Fassungen`].filter(Boolean).join(" · ") || "Ohne Datum"}</p>
    <p><b>{getraenkeText(neu.daten.drinks.filter((d) => !d.hidden).length)}</b>: {kategorien.slice(0, 6).join(", ")}{kategorien.length > 6 ? ` und ${kategorien.length - 6} weitere Kategorien` : ""}</p>
    <form onsubmit={uebernehmen} oninput={() => (fehler = "")}>
      {#if ort === null && !waehlen}
        <div class="chips um"><button type="button" class="chip" aria-pressed={ziel === null} onclick={() => (ziel = null)}>Neuer Ort</button>
          {#each daten.offeneOrte as o (o.id)}<button type="button" class="chip" aria-pressed={ziel === o.id} onclick={() => (ziel = o.id)}>{o.name}</button>{/each}</div>
      {/if}
      {#if waehlen}<!-- Name und Ort stehen im Formular darunter -->
      {:else if ziel === null}<label class="fd">Name<input type="text" maxlength="60" autocomplete="off" bind:value={name} /></label>
      {:else}
        {#if eigene}<label class="fz"><span>{eigene === 1 ? "Meine Änderung" : `Meine ${eigene} Änderungen`} behalten</span><input type="checkbox" bind:checked={behalten} /></label>{/if}
        <p>Ersetzt die Karte von {ortName(ziel)}. Gebuchtes behält seinen Preis.</p>
        {#if anders.length}<button type="button" class="neben" onclick={() => (liste = true)}>{anders.length} {anders.length === 1 ? "Unterschied" : "Unterschiede"} ansehen</button>{/if}
      {/if}
      <p class="fehl" role="alert">{fehler}</p>
      <button class="haupt">Übernehmen</button>
    </form>
  {/if}
</Blatt>

<style>p b { font-weight: 640; }</style>
