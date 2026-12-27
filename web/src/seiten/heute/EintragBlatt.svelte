<!-- Ein Eintrag im Verlauf: Uhrzeit, Größe, Anzahl, Getränk und Preis ändern oder löschen. Ohne `ids` wird nachgetragen.
     Erst „Speichern“ übernimmt; daneben tippen verwirft. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { buchungenSetzen, karteVon, kopien, neueId } from "../../lib/daten/aktionen";
  import { buchungenVon } from "../../lib/daten/app.svelte";
  import { fuehlen } from "../../lib/daten/geraet.svelte";
  import { groessenVon, type Gewaehlt } from "../../lib/kern/karte";
  import { fest } from "../../lib/kern/text";
  import type { Abend, Buchung, Getraenk } from "../../lib/kern/typen";
  import { fuerWen } from "../../lib/kern/zahlen";
  import { betragLesen, jetztIso, komma, ms, tagVon, uhrFeld, zeitAm } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import Menge from "../../lib/ui/Menge.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import Getraenke from "./Getraenke.svelte";
  import Mischen from "./Mischen.svelte";

  let { abend, ids = [], fertig }: { abend: Abend; ids?: string[]; fertig: () => void } = $props();
  // Der Stand beim Öffnen; geändert wird erst mit „Speichern“
  const { alle, tag, spaeteste } = untrack(() => {
    const l = buchungenVon(abend.id);
    return { alle: l.filter((b) => ids.includes(b.id)), tag: tagVon(abend.beginn),
      spaeteste: l.length ? l.reduce((a, b) => (ms(b.zeit) > ms(a.zeit) ? b : a)).zeit : abend.beginn };
  });
  const erste: Buchung | undefined = alle[0], neu = !erste;
  const karte = untrack(() => karteVon(erste?.ort_id ?? abend.ort_id, tag));

  let offen = $state(true), schritt = $state<"eintrag" | "tausch" | "mischen">(neu ? "tausch" : "eintrag");
  let was = $state.raw<Gewaehlt | null>(erste ?? null), mischen = $state.raw<Getraenk | null>(null);
  let nur = $state(false), anzahl = $state(alle.length || 1), zeit = $state(uhrFeld(erste?.zeit ?? spaeteste)), preis = $state(erste ? komma(erste.preis_cent) : "");
  let haus = $state(!!erste?.vom_haus), fehler = $state("");
  const groessen = $derived(was ? groessenVon(karte, was) : []);
  $effect(() => { if (!offen) fertig(); });

  const passend = (g: Gewaehlt) => (g.preis_cent === null ? "" : komma(g.preis_cent));
  function nehmen(g: Gewaehlt) { was = g; preis = passend(g); fehler = ""; schritt = "eintrag"; }
  function groesse(g: Gewaehlt) { was = { ...was!, groesse: g.groesse, liter: g.liter, alkohol_g: g.alkohol_g, ex: g.ex }; if (g.preis_cent !== null) preis = passend(g); }
  function hausUmschalten() {
    haus = !haus;
    // Vom Haus stand 0 da; jetzt braucht es wieder einen Preis
    if (!haus && !betragLesen(preis)) { const g = groessen.find((x) => x.groesse === was!.groesse); preis = g ? passend(g) : ""; }
  }

  function speichern(e: Event) {
    e.preventDefault();
    const p = haus ? 0 : betragLesen(preis);
    if (p === null) { fehler = "Bitte einen Preis eintragen."; return; }
    const z = erste && zeit === uhrFeld(erste.zeit) ? erste.zeit : zeitAm(tag, zeit);
    if (!z) { fehler = "Bitte eine Uhrzeit eintragen."; return; }
    if (ms(z) > Date.now()) { fehler = "Diese Uhrzeit kommt erst noch."; return; }
    const { getraenk_id, mischer_id, name, kategorie, groesse, liter, alkohol_g, zaehlt, ex } = was!;
    const felder = { getraenk_id, mischer_id, name, kategorie, groesse, liter, alkohol_g, zaehlt, ex, preis_cent: p, vom_haus: haus, zeit: z };
    if (neu) {
      const eins: Buchung = { ...felder, id: neueId(), abend_id: abend.id, ort_id: abend.ort_id, fuer: "", bezahlt: false, angelegt: jetztIso() };
      buchungenSetzen(abend, [eins, ...kopien(eins, anzahl - 1)]);
    } else if (nur) buchungenSetzen(abend, [{ ...alle.at(-1)!, ...felder }]);
    else {
      const bleibt = alle.slice(0, anzahl).map((b) => ({ ...b, ...felder }));
      buchungenSetzen(abend, [...bleibt, ...kopien(bleibt.at(-1)!, anzahl - bleibt.length)], alle.slice(anzahl));
    }
    offen = false;
  }
  function loeschen() {
    fuehlen("weg");
    buchungenSetzen(abend, [], nur ? alle.slice(-1) : alle);
    offen = false;
  }
  function zurueck(): boolean {
    if (schritt === "mischen") { schritt = "tausch"; return true; }
    if (schritt === "tausch" && was) { schritt = "eintrag"; return true; }
    return false;
  }
</script>

<Blatt bind:offen {zurueck} titel={schritt === "mischen" ? `${mischen?.name} mit …` : neu ? "Getränk nachtragen" : schritt === "tausch" ? "Getränk tauschen" : "Eintrag ändern"}>
  {#if schritt === "tausch"}
    <Getraenke {karte} um {nehmen} mischen={(g) => { mischen = g; schritt = "mischen"; }} />
  {:else if schritt === "mischen" && mischen}
    <Mischen {karte} g={mischen} {nehmen} />
  {:else if was}
    <form onsubmit={speichern} oninput={() => (fehler = "")}>
      {#if erste?.fuer}<p class="unter">{fuerWen(alle)}</p>{/if}
      <div><Zeile text={was.name} unter={[groessen.length > 1 ? "" : fest(was.groesse), "Getränk tauschen"].filter(Boolean).join(" · ")} tun={() => (schritt = "tausch")} /></div>
      {#if groessen.length > 1}<div class="chips um">{#each groessen as g (g.groesse)}<button type="button" class="chip" aria-pressed={g.groesse === was.groesse} onclick={() => groesse(g)}>{fest(g.groesse)}</button>{/each}</div>{/if}
      {#if alle.length > 1}
        <div class="chips um"><button type="button" class="chip" aria-pressed={!nur} onclick={() => (nur = false)}>Alle {alle.length} ändern</button>
          <button type="button" class="chip" aria-pressed={nur} onclick={() => (nur = true)}>Nur eins</button></div>
      {/if}
      {#if !nur}<Menge {anzahl} weniger={() => anzahl--} mehr={() => anzahl++} />{/if}
      <div class="paar">
        <label class="fd">Uhrzeit<input type="time" bind:value={zeit} /></label>
        {#if !haus}<label class="fd">Preis je Stück in €<input type="text" inputmode="decimal" autocomplete="off" bind:value={preis} /></label>{/if}
      </div>
      {#if !erste?.fuer}<div class="chips um"><button type="button" class="chip" aria-pressed={haus} onclick={hausUmschalten}>Aufs Haus</button></div>{/if}
      <p class="fehl" role="alert">{fehler}</p>
      <button class="haupt">Speichern</button>
      {#if neu}<button type="button" class="neben" onclick={() => (offen = false)}>Zurück</button>
      {:else}<Halten text={nur || alle.length < 2 ? "Löschen" : `Alle ${alle.length} löschen`} aktion={loeschen} />{/if}
    </form>
  {/if}
</Blatt>
