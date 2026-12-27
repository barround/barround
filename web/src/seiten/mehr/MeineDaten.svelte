<!-- Was hier liegt, die Sicherung, und wie man alles wieder loswird. -->
<script lang="ts">
  import { allesVergessen, daten, melden } from "../../lib/daten/app.svelte";
  import { passwortMerken, sicherung, sicherungFaellig, sicherungText } from "../../lib/daten/sicherung.svelte";
  import { kannVerschluesseln, PASSWORT_MIN, passwortOrdnen } from "../../lib/kern/sicherung";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Einlesen from "../../lib/ui/Einlesen.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import Sichern from "../../lib/ui/Sichern.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";

  let offen = $state(false), pwOffen = $state(false), pw = $state(""), fehler = $state(""), vorweg = false;
  let sichern: Sichern, einlesen: Einlesen;
  const zahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;
  async function loeschen() {
    try { await allesVergessen(); } catch (e) { console.warn("Nicht gelöscht", e); melden("Das hat nicht geklappt"); return; }
    location.hash = "";
    location.reload();
  }
  function merken(e: Event) {
    e.preventDefault();
    if (!kannVerschluesseln()) { fehler = "Mit Passwort geht es nur auf einer Adresse mit https."; return; }
    if (passwortOrdnen(pw).length < PASSWORT_MIN) { fehler = `Mindestens ${PASSWORT_MIN} Zeichen.`; return; }
    passwortMerken(passwortOrdnen(pw));
    pwOffen = false;
    melden("Passwort gemerkt");
  }
</script>

{#snippet letzte()}<div class="fz"><span>Letzte Sicherung<small>{sicherungText()}</small></span>{#if sicherungFaellig()}<i class="marke" role="img" aria-label="Sicherung fällig"></i>{/if}</div>{/snippet}

<Titel text="Meine Daten" zurueck={["mehr"]} />
<div class="kacheln">
  <div class="kc"><b>{daten.abende.length}</b><span>{daten.abende.length === 1 ? "Abend" : "Abende"} auf diesem Handy</span></div>
  <div class="kc"><b>0</b><span>auf einem Server</span></div>
</div>
<div class="karte">
  {@render letzte()}
  {#if sicherung.schutz}<Zeile text="Passwort" unter={sicherung.schutz === "pw" ? "auf diesem Handy gemerkt" : "keins"} tun={() => { pw = sicherung.pw; fehler = ""; pwOffen = true; }} />{/if}
</div>
<div class="reihe">
  <button class="haupt" onclick={() => { vorweg = false; sichern.sichern(); }}>Sicherung speichern</button>
  <button class="neben" onclick={() => einlesen.auswaehlen()}>Sicherung einlesen</button>
</div>
<p class="leise">Die Datei bringt deine Abende auch auf ein neues Handy.</p>
<div class="karte weg"><Zeile text="Alles löschen" tun={() => (offen = true)} /></div>

<Sichern bind:this={sichern} fertig={() => { if (vorweg) offen = true; }} />
<Einlesen bind:this={einlesen} />

<Blatt bind:offen={pwOffen} titel="Passwort">
  <form onsubmit={merken}>
    <label class="fd">Für neue Sicherungen<input type="text" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" bind:value={pw} oninput={() => (fehler = "")} /></label>
    <p class="fehl" role="alert">{fehler}</p>
    <p class="zust">Ältere Dateien behalten ihr altes Passwort.</p>
    <button class="haupt">Merken</button>
    {#if sicherung.schutz === "pw"}<button type="button" class="neben" onclick={() => { passwortMerken(""); pwOffen = false; melden("Neue Sicherungen ohne Passwort"); }}>Künftig ohne Passwort</button>{/if}
  </form>
</Blatt>

<Blatt bind:offen titel="Alles löschen?">
  <p>{daten.vergangene.length ? `${zahl(daten.vergangene.length, "Abend", "Abende")}, ` : ""}{daten.laufend ? "der laufende Abend, " : ""}Orte, Karten und Einstellungen verschwinden von diesem Handy.
    Das lässt sich nicht zurücknehmen.</p>
  <div class="karte ruhig">{@render letzte()}</div>
  <p class="zust">Sicherungsdateien löscht die App nicht. Liegt eine auf diesem Handy, bleibt sie dort.</p>
  <button class="haupt" onclick={() => { offen = false; vorweg = true; sichern.sichern(); }}>Vorher sichern</button>
  <Halten text="Alles löschen" aktion={loeschen} />
  <button class="ohne" onclick={() => (offen = false)}>Abbrechen</button>
</Blatt>

<style>
  .leise { margin: 16px 4px 0; }
  .weg { margin-top: 28px; }
  .ruhig { margin: 0; }
</style>
