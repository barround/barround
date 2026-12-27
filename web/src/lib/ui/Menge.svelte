<!-- Weniger, Anzahl, mehr. -->
<script lang="ts">
  import Symbol from "./Symbol.svelte";
  let { anzahl, weniger, mehr, min = 1 }: { anzahl: number; weniger: () => void; mehr: () => void; min?: number } = $props();
</script>

<div><button type="button" aria-label="Eins weniger" disabled={anzahl <= min} onclick={weniger}><Symbol bild="minus" /></button><span aria-live="polite">{anzahl}</span
  ><button type="button" aria-label="Eins mehr" disabled={anzahl >= 20} onclick={mehr}><Symbol bild="plus" /></button></div>

<style>
  div { display: grid; grid-template-columns: 76px 1fr 76px; align-items: center; text-align: center; font: 680 34px/1 var(--gross); }
  button { height: 64px; border-radius: 32px; background: var(--knopf); display: grid; place-items: center; }
  button:disabled { opacity: .35; }
</style>
