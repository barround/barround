<!-- Eine Sicherung einlesen: erst zeigen, dann übernehmen. Falsche Datei, falsches Passwort und Schließen ändern nichts. -->
<script lang="ts">
  import { app, daten, melden, ortName } from "../daten/app.svelte";
  import { einlesen, nimmtBudget, nimmtGewicht, sicherung, vorschau } from "../daten/sicherung.svelte";
  import { DateiFehler } from "../kern/pruefen";
  import { kannVerschluesseln, passwortOrdnen, SICHERUNG_MAX, sicherungOeffnen, umschlagLesen, type Abgleich, type Inhalt, type Umschlag } from "../kern/sicherung";
  import { tagText, tagVon } from "../kern/zeit";
  import Blatt from "./Blatt.svelte";

  let { fertig }: { fertig?: () => void } = $props();
  let feld: HTMLInputElement;
  let offen = $state(false), name = $state(""), fehler = $state(""), pw = $state(""), arbeitet = $state(false), zurueck = $state(false);
  let umschlag = $state.raw<Umschlag | null>(null), inhalt = $state.raw<Inhalt | null>(null);
  // Einmal gerechnet und dann fest: Beim Übernehmen soll sich die Vorschau nicht unter dem Finger ändern
  let ab = $state.raw<Abgleich | null>(null), zeilen = $state.raw<[string, string][]>([]);
  function zeigen(i: Inhalt) { ab = vorschau(i, zurueck); zeilen = inZeilen(ab, i); inhalt = i; }

  export function auswaehlen(): void { feld.value = ""; feld.click(); }

  const wort = (e: unknown) => { if (!(e instanceof DateiFehler)) console.warn("Sicherung nicht lesbar", e); return e instanceof DateiFehler ? e.message : "Die Datei lässt sich nicht lesen."; };
  async function gewaehlt() {
    const d = feld.files?.[0];
    if (!d) return;
    umschlag = inhalt = null;
    fehler = pw = "";
    zurueck = false;
    name = d.name;
    try {
      if (d.size > SICHERUNG_MAX) throw new DateiFehler("Die Datei ist zu groß.");
      const u = umschlagLesen(await d.text());
      if (u.schutz && !kannVerschluesseln()) throw new DateiFehler("Mit Passwort geht es nur auf einer Adresse mit https.");
      if (!u.schutz) zeigen(await sicherungOeffnen(u));
      // Dasselbe Passwort wie hier: nicht noch einmal fragen
      else if (sicherung.pw) { try { const i = await sicherungOeffnen(u, sicherung.pw); pw = sicherung.pw; zeigen(i); } catch { /* ein anderes */ } }
      umschlag = u;
    } catch (e) { fehler = wort(e); }
    offen = true;
  }
  async function oeffnen(e: Event) {
    e.preventDefault();
    if (!pw.trim() || arbeitet) return;
    fehler = "";
    arbeitet = true;
    try { zeigen(await sicherungOeffnen(umschlag!, pw)); } catch (x) { fehler = wort(x); }
    arbeitet = false;
  }

  const zahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;
  const weg = $derived(ab ? ab.geloescht.abende.length + ab.geloescht.orte.length : 0);
  const wegText = $derived.by(() => {
    if (!ab) return "";
    const { abende, orte } = ab.geloescht, a = abende[0];
    if (weg === 1) return a ? `${tagText(tagVon(a.beginn))} · ${inhalt!.orte.find((o) => o.id === a.ort_id)?.name ?? ortName(a.ort_id)}` : orte[0].name;
    return [abende.length && zahl(abende.length, "Abend", "Abende"), orte.length && zahl(orte.length, "Ort", "Orte")].filter(Boolean).join(", ");
  });
  function inZeilen(ab: Abgleich, inhalt: Inhalt): [string, string][] {
    const l: [string, string][] = [], leer = !daten.abende.length;
    const neu = ab.neu, anders = ab.ersetzt + ab.behalten, schon = ab.gleich ? `${ab.gleich} hast du schon` : "";
    if (neu) l.push([leer ? zahl(neu, "Abend", "Abende") : zahl(neu, "Abend kommt dazu", "Abende kommen dazu"), schon]);
    else if (schon) l.push(["Kein neuer Abend", schon]);
    if (anders) l.push([zahl(anders, "Abend ist anders", "Abende sind anders"), "Die zuletzt geänderte Fassung bleibt"]);
    if (ab.orteNeu) l.push([leer ? zahl(ab.orteNeu, "Ort", "Orte") : zahl(ab.orteNeu, "Ort kommt dazu", "Orte kommen dazu"), ""]);
    if (ab.kartenNeuer) l.push([zahl(ab.kartenNeuer, "Karte wird neuer", "Karten werden neuer"), ""]);
    const mit = [nimmtBudget(inhalt) && "Budget", nimmtGewicht(inhalt) && "Gewicht"].filter(Boolean).join(" und ");
    if (mit) l.push([mit, ""]);
    else if (!leer) l.push(["Budget und Gewicht", "bleiben wie auf diesem Handy"]);
    return l;
  }
  async function uebernehmen() {
    if (arbeitet) return;
    arbeitet = true;
    const n = ab!.uebernommen.length, da = await einlesen(inhalt!, umschlag!.gesichert, umschlag!.schutz ? passwortOrdnen(pw) : "", zurueck);
    arbeitet = false;
    if (!da) { fehler = "Dieses Handy nimmt nichts an. Es ist alles wie vorher."; return; }
    app.jetzt = Date.now();
    offen = false;
    melden(n ? `${zahl(n, "Abend", "Abende")} übernommen` : "Übernommen");
    fertig?.();
  }
</script>

<input type="file" hidden aria-label="Sicherungsdatei" bind:this={feld} onchange={gewaehlt} />
<Blatt bind:offen titel={inhalt ? `Sicherung vom ${tagText(tagVon(umschlag!.gesichert)).slice(4).replace(". ", ".\u00a0")}` : umschlag ? "Passwort der Datei" : "Das geht nicht"}>
  {#if inhalt}
    <div class="karte">
      {#each zeilen as [t, u] (t)}<div class="fz"><span>{t}{#if u}<small>{u}</small>{/if}</span></div>{/each}
      {#if weg}<label class="fz"><span>Gelöschtes zurückholen<small>{wegText}</small></span><input type="checkbox" bind:checked={() => zurueck, (an) => { zurueck = an; zeigen(inhalt!); }} /></label>{/if}
    </div>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt" disabled={arbeitet} onclick={uebernehmen}>{arbeitet ? "Einen Moment …" : "Übernehmen"}</button>
    <button class="neben" onclick={() => (offen = false)}>Abbrechen</button>
  {:else if umschlag}
    <p class="unter">{name}</p>
    <form onsubmit={oeffnen}>
      <label class="fd">Passwort<input type="text" maxlength="80" autocomplete="off" autocapitalize="none" spellcheck="false" bind:value={pw} oninput={() => (fehler = "")} /></label>
      <p class="fehl" role="alert">{fehler}</p>
      <button class="haupt" disabled={arbeitet}>{arbeitet ? "Einen Moment …" : "Öffnen"}</button>
    </form>
  {:else}
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt" onclick={auswaehlen}>Andere Datei</button>
    <button class="neben" onclick={() => (offen = false)}>Schließen</button>
  {/if}
</Blatt>

<style>.karte { margin: 0; }</style>
