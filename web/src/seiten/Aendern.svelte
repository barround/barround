<!-- Der Änderungsmodus: #/aendern fragt nach der Karte, #/aendern/ORT ändert sie („ohne“: ohne Ort), #/aendern/ORT/ort kommt
     von der Seite des Orts und führt dorthin zurück. -->
<script lang="ts">
  import { karteVon } from "../lib/daten/aktionen";
  import { daten } from "../lib/daten/app.svelte";
  import { OHNE_ORT } from "../lib/kern/typen";
  import { getraenkeText } from "../lib/kern/zahlen";
  import Zeile from "../lib/ui/Zeile.svelte";
  import { gehe, weg } from "../lib/weg.svelte";
  import KarteAendern from "./aendern/KarteAendern.svelte";

  const [, wahl, von] = weg.teile;
  const ort = $derived(wahl === "ohne" ? OHNE_ORT : daten.offeneOrte.find((o) => o.id === wahl)?.id);
  const wieviele = (id: string) => getraenkeText(karteVon(id).drinks.filter((d) => !d.hidden).length);
</script>

{#if ort !== undefined}<KarteAendern {ort} zurueck={von === "ort" && ort ? ["mehr", "ort", ort] : ["heute"]} />
{:else}
  <div class="in kurz">
    <h2 class="t">Welche Karte?</h2>
    <div class="karte">
      {#each daten.offeneOrte as o (o.id)}<Zeile text={o.name} unter={wieviele(o.id)} tun={() => gehe("aendern", o.id)} />{/each}
      <Zeile text="Ohne Ort" unter={wieviele(OHNE_ORT)} tun={() => gehe("aendern", "ohne")} />
    </div>
  </div>
  <div class="unten"><button class="haupt" onclick={() => gehe("heute")}>Fertig</button></div>
{/if}
