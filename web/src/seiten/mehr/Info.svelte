<script lang="ts">
  import { app, melden } from "../../lib/daten/app.svelte";
  import { FASSUNG, FASSUNG_TEXT, jetztAktualisieren, nachUpdateSehen, neuDarin, offlineBereit, STAND } from "../../lib/daten/fassung.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";

  let neues = $state<string[]>([]);
  $effect(() => { if (app.neueFassung) neuDarin().then((l) => (neues = l)); });
  let bereit = $state<boolean | null>(null);
  offlineBereit().then((x) => (bereit = x));
  async function suchen() {
    const da = await nachUpdateSehen();
    melden(da ? "Neue Fassung wird geladen" : navigator.onLine ? "Du hast die neueste Fassung" : "Ohne Netz geht das nicht");
  }
</script>

<Titel text="Info" zurueck={["mehr"]} />
{#if app.neueFassung}
  <div class="karte">
    <Zeile text="Neue Fassung ist da" unter="Jetzt laden" tun={jetztAktualisieren} />
    {#if neues.length}<div class="fz"><span>Neu darin<small class="neu">{neues.join("\n")}</small></span></div>{/if}
  </div>
{/if}
<div class="karte">
  <div class="fz"><span>{FASSUNG_TEXT}<small>{FASSUNG}{STAND ? ` · Stand ${STAND}` : ""}</small></span>{#if !app.neueFassung}<button class="chip" onclick={suchen}>Suchen</button>{/if}</div>
  <div class="fz"><span>Ohne Netz<small>{bereit === null ? "wird geprüft" : bereit ? "Die App liegt ganz auf diesem Handy" : "Noch nicht, einmal mit Netz öffnen"}</small></span></div>
</div>
<div class="karte">
  <Zeile text="So verarbeitet die App deine Daten" tun={() => gehe("mehr", "text", "daten")} />
  <Zeile text="Lizenzen" tun={() => gehe("mehr", "text", "lizenzen")} />
</div>

<style>
  .neu { white-space: pre-line; }
</style>
