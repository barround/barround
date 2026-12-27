<!-- Eine Zeile zum Antippen: links Text mit Unterzeile, rechts ein Wert und der Pfeil. `marke`: roter Punkt mit diesem Wortlaut. -->
<script lang="ts">
  import Symbol from "./Symbol.svelte";
  let { text, unter = "", wert = "", marke = "", tun }: { text: string; unter?: string; wert?: string; marke?: string; tun: () => void } = $props();
</script>

<button type="button" class="zl" onclick={tun}><span>{text}{#if unter}<small>{unter}</small>{/if}</span>{#if marke}<i class="marke" role="img" aria-label={marke}></i>{/if}{#if wert}<b>{wert}</b>{/if}<Symbol bild="rechts" /></button>
