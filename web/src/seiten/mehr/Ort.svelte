<!-- Ein Ort: seine Karte, sein Bild auf der Startseite, umbenennen, entfernen. -->
<script lang="ts">
  import { abendeAm, kartenStand, karteVon, nameVergeben, ortEntfernen, ortUmbenennen } from "../../lib/daten/aktionen";
  import { buchungenVon, daten, melden } from "../../lib/daten/app.svelte";
  import { unterschiede } from "../../lib/kern/aendern";
  import { karteAm } from "../../lib/kern/karte";
  import { karteAlsDatei, verlaufAlsDatei } from "../../lib/kern/kartendatei";
  import type { Ort } from "../../lib/kern/typen";
  import { getraenkeText } from "../../lib/kern/zahlen";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import { ablegen, teilbar, teilen, textdatei, TEILEN_FEHLER } from "../../lib/ui/ablegen";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import KarteEinlesen from "./KarteEinlesen.svelte";
  import OrtBild from "./OrtBild.svelte";

  let { ort }: { ort: Ort } = $props();
  const fassung = $derived(karteAm(daten.karten, ort.id));
  const abende = $derived(abendeAm(ort.id));
  const laeuftHier = $derived(!!daten.laufend && (daten.laufend.ort_id === ort.id || buchungenVon(daten.laufend.id).some((b) => b.ort_id === ort.id)));
  let nameOffen = $state(false), name = $state(""), fehler = $state(""), wegOffen = $state(false);

  function umbenennen(e: Event) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (nameVergeben(n, ort.id)) { fehler = "Den Namen gibt es schon."; return; }
    ortUmbenennen(ort, n);
    nameOffen = false;
    melden("Umbenannt");
  }
  function entfernen() { const n = ort.name; ortEntfernen(ort); gehe("mehr", "orte"); melden(`${n} entfernt`); }

  let einlesen: KarteEinlesen, weiterOffen = $state(false);
  const karte = $derived(karteVon(ort.id));
  const eigene = $derived(fassung?.basis ? unterschiede(fassung.basis.daten, fassung.daten).length : 0);
  const mehrere = $derived(daten.karten.filter((f) => f.ort_id === ort.id));
  let alleFassungen = $state(false), weiterFehler = $state("");
  // Schon fertig, bevor man tippt
  const datei = $derived.by(() => {
    if (!weiterOffen) return null;
    const alle = alleFassungen && mehrere.length > 1;
    const name = `${ort.name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "") || "karte"}-${alle ? "preisverlauf" : "karte"}-${daten.heute}`;
    return textdatei(JSON.stringify(alle ? verlaufAlsDatei(ort.name, mehrere) : karteAlsDatei(ort.name, jetzige()), null, 2), name);
  });
  const geht = $derived(!!datei && teilbar(datei));
  async function weitergeben() {
    weiterFehler = "";
    const wie = await teilen(datei!);
    if (wie === "ja") weiterOffen = false; else if (wie === "ging nicht") weiterFehler = TEILEN_FEHLER;
  }
  const jetzige = () => fassung ?? { gueltig_ab: daten.heute, bezeichnung: "", daten: karte };
</script>

<Titel text={ort.name} zurueck={["mehr", "orte"]} />
<div class="karte">
  <div class="fz"><span>{kartenStand(ort.id)}<small>{getraenkeText(karte.drinks.filter((d) => !d.hidden).length)}{eigene ? ` · ${eigene} selbst geändert` : ""}</small></span></div>
  <Zeile text="Karte ansehen" tun={() => gehe("mehr", "karte", ort.id)} />
  <Zeile text="Karte ändern" tun={() => gehe("aendern", ort.id, "ort")} />
  <Zeile text="Andere Karte aus Datei" tun={() => einlesen.auswaehlen()} />
  <Zeile text="Karte weitergeben" tun={() => { alleFassungen = false; weiterFehler = ""; weiterOffen = true; }} />
  {#if fassung}<Zeile text="Preisverlauf" tun={() => gehe("mehr", "preise", ort.id)} />{/if}
</div>
<KarteEinlesen bind:this={einlesen} ort={ort.id} />
<OrtBild {ort} />
<div class="karte luft">
  <Zeile text="Ort umbenennen" tun={() => { name = ort.name; fehler = ""; nameOffen = true; }} />
  <Zeile text="Ort entfernen" tun={() => (wegOffen = true)} />
</div>

<Blatt bind:offen={nameOffen} titel="Ort umbenennen">
  <form onsubmit={umbenennen}>
    <label class="fd">Name<input type="text" maxlength="60" bind:value={name} oninput={() => (fehler = "")} /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">Umbenennen</button><button type="button" class="neben" onclick={() => (nameOffen = false)}>Abbrechen</button>
  </form>
</Blatt>
<Blatt bind:offen={wegOffen} titel="{ort.name} entfernen?">
  {#if laeuftHier}
    <p>Der Abend dort läuft noch. Danach geht es.</p>
    <button class="haupt" onclick={() => (wegOffen = false)}>Fertig</button>
  {:else}
    <p>Die Karte verschwindet mit. Das lässt sich nicht zurücknehmen.{abende ? ` ${abende === 1 ? "Dein Abend dort bleibt" : `Deine ${abende} Abende dort bleiben`}.` : ""}</p>
    <Halten text="Ort entfernen" aktion={entfernen} />
    <button class="ohne" onclick={() => (wegOffen = false)}>Abbrechen</button>
  {/if}
</Blatt>
<Blatt bind:offen={weiterOffen} titel="Karte weitergeben">
  <p>In der Datei stehen die Karte und der Name des Orts, sonst nichts.</p>
  {#if mehrere.length > 1}<label class="fz"><span>Mit allen {mehrere.length} Fassungen</span><input type="checkbox" bind:checked={alleFassungen} /></label>{/if}
  <p class="fehl" role="alert">{weiterFehler}</p>
  {#if geht}<button class="haupt" onclick={weitergeben}>Weitergeben</button>{/if}
  <button class="{geht ? "neben" : "haupt"} ablegen" onclick={() => { ablegen(datei!, datei!.name); weiterOffen = false; }}>Auf diesem Handy ablegen</button>
</Blatt>

<style>
  .luft { margin-top: 28px; }
  .ablegen { white-space: normal; }
</style>
