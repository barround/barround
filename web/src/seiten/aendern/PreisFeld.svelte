<!-- Eine Preistafel zum Hineintippen. Der Preis gilt, sobald man das Feld verlässt; der alte steht durchgestrichen darunter.
     „Weiter“ auf der Tastatur springt zum nächsten Preis auf der Seite. -->
<script lang="ts">
  import { melden } from "../../lib/daten/app.svelte";
  import { preisText } from "../../lib/kern/aendern";
  import { fest } from "../../lib/kern/text";
  import { betragLesen, cent, euro } from "../../lib/kern/zeit";

  /** `alt`: der Preis zu Beginn; undefined, wenn es die Größe da noch nicht gab. */
  let { name, groesse, preis, alt, breit = false, setzen }:
    { name: string; groesse: string; preis: number | null; alt?: number | null; breit?: boolean; setzen: (preis: number | null) => void } = $props();
  const zeigen = (p: number | null) => (p === null ? "" : euro(cent(p)));
  const neu = $derived(alt !== undefined && alt !== preis);
  let feld: HTMLInputElement, puls = $state(false);

  /** undefined: Das ist kein Preis. */
  function lesen(): number | null | undefined {
    if (!feld.value.replace("€", "").trim()) return null;
    const c = betragLesen(feld.value);
    return c === null || c > 1_000_000 ? undefined : c / 100;
  }
  function geaendert() {
    const p = lesen();
    if (p === undefined) { feld.value = zeigen(preis); melden("Das ist kein Preis"); return; }
    if (p !== preis) { puls = p !== null; setzen(p); }
    feld.value = zeigen(p);
  }
  function taste(e: KeyboardEvent) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    if (lesen() === undefined) { feld.select(); melden("Das ist kein Preis"); return; }
    const alle = [...document.querySelectorAll<HTMLInputElement>("input[data-preis]")], naechstes = alle[alle.indexOf(feld) + 1];
    if (naechstes) naechstes.focus(); else feld.blur();
  }
</script>

<label class:neu class:breit class:puls onanimationend={() => (puls = false)}>
  {#if !breit}<small>{fest(groesse)}</small>{/if}
  <input type="text" data-preis inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="Preis?" aria-label="{name}{groesse ? ` ${groesse}` : ''}, Preis in Euro"
    bind:this={feld} value={zeigen(preis)} onchange={geaendert} onkeydown={taste}
    onfocus={() => { feld.value = feld.value.replace(/\s*€/, ""); feld.select(); }} onblur={() => { if (lesen() !== undefined) feld.value = zeigen(lesen()!); }} />
  <s>{neu ? preisText(alt!) : ""}</s>
</label>

<style>
  label { display: grid; justify-items: center; align-content: center; min-height: 62px; padding: 4px 2px; border-radius: 20px; background: var(--knopf); line-height: 1.2; cursor: text; }
  label:focus-within { outline: 3px solid var(--akz); outline-offset: 1px; background: var(--f1); }
  .neu { box-shadow: inset 0 0 0 2px var(--akz); }
  .breit { width: 112px; min-height: 52px; }
  small { font-size: 14px; }
  input:not([type="checkbox"], [type="file"]) { all: unset; box-sizing: border-box; width: 100%; min-width: 0; text-align: center; font-size: 16px; font-weight: 640; color: var(--ink); cursor: text; }
  .neu input:not([type="checkbox"], [type="file"]) { color: var(--akz); }
  input::placeholder { color: var(--akz); opacity: 1; }
  s { font-size: 13.5px; color: var(--ink2); }
  s:empty { display: none; }
  .puls { animation: puls .5s ease-out; }
  @keyframes puls { 40% { transform: scale(1.07); } }
  @media (max-width: 374px) { input:not([type="checkbox"], [type="file"]) { font-size: 15px; } }
</style>
