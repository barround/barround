<!-- Einen vergangenen Abend nachtragen: Ort, Tag und Beginn, dann die Getränke. Ohne Getränk bleibt nichts zurück. -->
<script lang="ts">
  import { abendEntwerfen } from "../../lib/daten/aktionen";
  import { daten } from "../../lib/daten/app.svelte";
  import { istTag, ms, tagPlus, zeitAm } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import { gehe } from "../../lib/weg.svelte";

  let offen = $state(false), ort = $state(""), tag = $state(""), beginn = $state("20:00"), fehler = $state("");
  export function auf() { ort = daten.offeneOrte[0]?.id ?? ""; tag = tagPlus(daten.heute, -1); beginn = "20:00"; fehler = ""; offen = true; }
  function weiter(e: Event) {
    e.preventDefault();
    if (!istTag(tag)) { fehler = "Bitte einen Tag eintragen."; return; }
    const z = zeitAm(tag, beginn);
    if (!z) { fehler = "Bitte eine Uhrzeit eintragen."; return; }
    if (ms(z) > Date.now()) { fehler = "Dieser Zeitpunkt kommt erst noch."; return; }
    gehe("rueckblick", "abend", abendEntwerfen(ort, z).id, "alle");
  }
</script>

<Blatt bind:offen titel="Abend nachtragen">
  <form onsubmit={weiter} oninput={() => (fehler = "")}>
    <label class="fd">Ort<select bind:value={ort}>{#each daten.offeneOrte as o (o.id)}<option value={o.id}>{o.name}</option>{/each}<option value="">Ohne Ort</option></select></label>
    <div class="paar"><label class="fd">Tag<input type="date" max={daten.heute} bind:value={tag} /></label>
      <label class="fd">Beginn<input type="time" bind:value={beginn} /></label></div>
    <p class="fehl" role="alert">{fehler}</p>
    <button class="haupt">Weiter</button>
    <button type="button" class="neben" onclick={() => (offen = false)}>Abbrechen</button>
  </form>
</Blatt>
