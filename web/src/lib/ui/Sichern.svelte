<!-- Eine Sicherung speichern. Beim ersten Mal fragt die App nach einem Passwort, danach ist es ein Tipp und die Frage, wohin.
     `nurTeilen`: Der Speicher des Handys ist voll, dort ablegen hilft nicht. -->
<script lang="ts">
  import { app, melden } from "../daten/app.svelte";
  import { dateiBauen, gesichert, passwortMerken, sicherung, type Sicherungsdatei } from "../daten/sicherung.svelte";
  import { kannVerschluesseln, PASSWORT_MIN, passwortOrdnen } from "../kern/sicherung";
  import { DateiFehler } from "../kern/pruefen";
  import { ablegen, teilbar, teilen, TEILEN_FEHLER } from "./ablegen";
  import Blatt from "./Blatt.svelte";

  let { nurTeilen = false, fertig }: { nurTeilen?: boolean; fertig?: () => void } = $props();
  let offen = $state(false), schritt = $state<"schutz" | "wohin">("schutz"), pw = $state(""), fehler = $state("");
  let datei = $state.raw<Sicherungsdatei | null>(null), nr = 0;
  const geht = $derived(!!datei && teilbar(datei.datei));

  export function sichern(): void {
    pw = fehler = "";
    datei = null;
    offen = true;
    if (sicherung.schutz) bauen(); else schritt = "schutz";
  }
  async function bauen() {
    const meine = ++nr;
    schritt = "wohin";
    datei = null;
    try {
      const d = await dateiBauen();
      if (meine === nr) datei = d;
    } catch (e) {
      console.warn("Sicherung", e);
      if (meine === nr) fehler = e instanceof DateiFehler ? `Die Sicherung ließe sich nicht wieder einlesen. ${e.message}.`
        : kannVerschluesseln() ? "Die Sicherung ließ sich nicht erstellen." : "Mit Passwort geht es nur auf einer Adresse mit https.";
    }
  }
  function mit(e: Event) {
    e.preventDefault();
    if (!kannVerschluesseln()) { fehler = "Mit Passwort geht es nur auf einer Adresse mit https."; return; }
    if (passwortOrdnen(pw).length < PASSWORT_MIN) { fehler = `Mindestens ${PASSWORT_MIN} Zeichen.`; return; }
    passwortMerken(passwortOrdnen(pw));
    bauen();
  }
  function weg(wie: "weitergegeben" | "abgelegt") {
    gesichert(datei!, wie);
    app.jetzt = Date.now();
    offen = false;
    melden(wie === "abgelegt" ? "Abgelegt, meist in den Downloads" : "Sicherung weitergegeben");
    fertig?.();
  }
  async function weitergeben() {
    fehler = "";
    const wie = await teilen(datei!.datei);
    if (wie === "ja") weg("weitergegeben"); else if (wie === "ging nicht") fehler = TEILEN_FEHLER;
  }
</script>

<Blatt bind:offen titel={schritt === "schutz" ? "Sicherung speichern" : "Wohin damit?"}>
  {#if schritt === "schutz"}
    <p>Abende, Orte, Karten, Budget und Gewicht.</p>
    <form onsubmit={mit}>
      <label class="fd">Passwort<input type="text" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" bind:value={pw} oninput={() => (fehler = "")} /></label>
      <p class="fehl" role="alert">{fehler}</p>
      <p class="zust">Ohne Passwort kann jeder die Datei lesen, der sie findet. Vergisst du es, lässt sie sich nie mehr öffnen.</p>
      <button class="haupt">Mit Passwort speichern</button>
      <button type="button" class="neben" onclick={() => { passwortMerken(""); bauen(); }}>Ohne Passwort speichern</button>
    </form>
  {:else}
    <p>{datei ? `${datei.datei.name} · ${sicherung.schutz === "pw" ? "mit" : "ohne"} Passwort` : fehler ? "" : "Einen Moment …"}</p>
    <p class="fehl" role="alert">{fehler}</p>
    {#if datei}
      {#if !nurTeilen}<p class="zust">Liegt sie nur auf diesem Handy, ist sie mit ihm weg.</p>{/if}
      {#if geht}<button class="haupt" onclick={weitergeben}>Weitergeben</button>{/if}
      {#if !nurTeilen || !geht}<button class={geht ? "neben" : "haupt"} onclick={() => { ablegen(datei!.datei, datei!.datei.name); weg("abgelegt"); }}>Auf diesem Handy ablegen</button>{/if}
    {/if}
  {/if}
</Blatt>

<style>button { white-space: normal; }</style>
