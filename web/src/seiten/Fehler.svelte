<!-- Auf dem Gerät liegt etwas, der Browser gibt es aber nicht her. Gelöscht wird dabei nichts. -->
<script lang="ts">
  import { starten } from "../lib/daten/app.svelte";
</script>

<div class="in kurz"><h2 class="t">Deine Abende lassen sich gerade nicht lesen</h2>
  <p>Die App hat nichts gelöscht. Schließ sie ganz und öffne sie neu, oder starte das Handy neu.</p></div>
<div class="unten"><button class="haupt" onclick={starten}>Nochmal versuchen</button></div>
