<!-- Die App ist in einem anderen Fenster offen. Zwei Fenster würden sich sonst gegenseitig überschreiben. -->
<script lang="ts">
  import { hierWeitermachen } from "../lib/daten/app.svelte";
</script>

<div class="in kurz"><h2 class="t">In einem anderen Fenster geöffnet</h2><p>Gebucht wird immer nur in einem.</p></div>
<div class="unten"><button class="haupt" onclick={hierWeitermachen}>Hier weitermachen</button></div>
