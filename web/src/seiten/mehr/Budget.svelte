<script lang="ts">
  import { daten } from "../../lib/daten/app.svelte";
  import { budget, budgetSpeichern, promille, promilleSpeichern } from "../../lib/daten/geraet.svelte";
  import type { BudgetArt } from "../../lib/kern/zahlen";
  import { betragLesen, euro, euroKurz } from "../../lib/kern/zeit";
  import Titel from "../../lib/ui/Titel.svelte";

  const ARTEN: [BudgetArt, string][] = [["tag", "Je Tag"], ["woche", "Je Woche"], ["monat", "Je Monat"]];
  /** Was noch übrig ist; ohne Budget, was bisher ausgegeben wurde. */
  function stand(art: BudgetArt): string {
    const g = budget[art], v = daten.ausgegeben[art];
    return !g ? `bisher ${euro(v)}` : v > g ? `${euro(v - g)} drüber` : `noch ${euro(g - v)}`;
  }
  const feld = (c: number) => (c ? euroKurz(c).replace("\u00a0€", "") : "");
  function setzen(art: BudgetArt, e: Event) {
    const f = e.target as HTMLInputElement, p = f.value.trim() ? betragLesen(f.value) : 0;
    if (p !== null) { budget[art] = p; budgetSpeichern(); }
    f.value = feld(budget[art]);
  }
  function gewicht(e: Event) {
    const f = e.target as HTMLInputElement, kg = Number(f.value.trim().replace(",", "."));
    if (!f.value.trim()) promille.gewicht = 0;
    else if (kg >= 30 && kg <= 300) promille.gewicht = kg;
    promilleSpeichern();
    f.value = promille.gewicht ? String(promille.gewicht).replace(".", ",") : "";
  }
</script>

<Titel text="Budget und Promille" zurueck={["mehr"]} />
<div class="zt">Budget in €</div>
<div class="karte">
  {#each ARTEN as [art, name] (art)}
    <label class="fz"><span>{name}<small>{stand(art)}</small></span><input type="text" inputmode="decimal" placeholder="keins" autocomplete="off" value={feld(budget[art])} onchange={(e) => setzen(art, e)} /></label>
  {/each}
</div>
<div class="zt">Promille</div>
<div class="karte">
  <label class="fz"><span>Promille schätzen</span><input type="checkbox" bind:checked={promille.an} onchange={promilleSpeichern} /></label>
  {#if promille.an}
    <label class="fz"><span>Gewicht in kg</span><input type="text" inputmode="decimal" autocomplete="off" value={promille.gewicht || ""} onchange={gewicht} /></label>
    <label class="fz"><span>Geschlecht</span><select bind:value={promille.geschlecht} onchange={promilleSpeichern}><option value="m">männlich</option><option value="w">weiblich</option></select></label>
  {/if}
</div>
<p class="leise">Nur eine Schätzung, kein Alkoholtest. Nach Kurzen eher zu niedrig. Nie zum Fahren verwenden.</p>
