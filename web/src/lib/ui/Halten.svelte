<!-- Löschen durch eine Sekunde Halten, mit Finger, Maus oder Tastatur. Kein „Bist du sicher?“-Dialog. -->
<script lang="ts">
  let { aktion, text, kurz = false }: { aktion: () => void; text: string; kurz?: boolean } = $props();
  let an = $state(false), uhr: ReturnType<typeof setTimeout> | undefined;

  function los() {
    stopp();
    an = true;
    uhr = setTimeout(() => { an = false; aktion(); }, 1000);
  }
  function stopp() { clearTimeout(uhr); an = false; }
  $effect(() => () => clearTimeout(uhr));
</script>

<button type="button" class={kurz ? "chip" : "neben"} class:an onpointerdown={(e) => { if (e.button === 0) los(); }} onpointerup={stopp} onpointercancel={stopp}
  onpointerleave={stopp} onblur={stopp} oncontextmenu={(e) => e.preventDefault()}
  onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) los(); } }} onkeyup={stopp}>
  <span>{text}: {kurz ? "halten" : "gedrückt halten"}</span>
</button>

<style>
  button { position: relative; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; }
  button::before { content: ""; position: absolute; inset: 0; background: var(--rot); transform: scaleX(0); transform-origin: left; }
  button.an::before { transform: none; transition: transform 1s linear; }
  button.an { color: #fff; }
  span { position: relative; pointer-events: none; }
</style>
