<!-- Überschrift einer Unterseite mit dem Weg zurück. -->
<script lang="ts">
  import { gehe } from "../weg.svelte";
  import Symbol from "./Symbol.svelte";
  let { text, zurueck }: { text: string; zurueck: string[] } = $props();
</script>

<div class="titelz"><button aria-label="Zurück" onclick={() => gehe(...zurueck)}><Symbol bild="links" /></button><h2 class="t">{text}</h2></div>
