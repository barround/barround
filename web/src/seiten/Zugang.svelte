<!-- Die Abfrage vor dem ersten Start, wenn die App nur für einen festen Kreis ist (lib/daten/zugang.svelte.ts). -->
<script lang="ts">
  import { satzPruefen } from "../lib/daten/zugang.svelte";
  import { NAME } from "../lib/name";
  import Ortsbild from "../lib/ui/Ortsbild.svelte";
  const zeit = Date.now();
  let satz = $state(""), fehler = $state(""), prueft = $state(false), hoehe = $state(160);
  async function weiter(e: Event) {
    e.preventDefault();
    if (!satz.trim() || prueft) return;
    prueft = true;
    fehler = await satzPruefen(satz);
    prueft = false;
  }
</script>

<div class="voll kommt" style="--unten: {hoehe + 10}px">
  <div class="orte"><section class="ok an">
    <Ortsbild motiv="biergarten" {zeit} />
    <h2>{NAME}</h2>
    <p>Geschlossene Beta</p>
    <p class="fehl" role="alert">{fehler}</p>
  </section></div>
</div>
<form class="unten" onsubmit={weiter} bind:clientHeight={hoehe}>
  <input type="text" aria-label="Satz" placeholder="Wie heißt der Satz?" autocomplete="off" autocapitalize="off" spellcheck="false" bind:value={satz} oninput={() => (fehler = "")} />
  <button class="haupt" disabled={prueft}>Weiter</button>
</form>

<style>
  .voll .fehl { color: #fff; }
  input { width: 100%; min-height: 58px; border: 0; border-radius: 29px; padding: 0 22px; font: inherit; font-size: 18px; background: var(--f2); color: var(--ink); }
</style>
