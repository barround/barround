<!-- Ein Blatt von unten (Auswahl, Ändern, Bestätigen). Ein echtes <dialog>: Fokus, Escape und Hintergrund bringt der
     Browser mit. `zurueck` geht einen Schritt zurück statt zu schließen; gibt es true zurück, bleibt das Blatt offen. -->
<script lang="ts">
  import type { Snippet } from "svelte";

  let { offen = $bindable(false), titel, zurueck, children }:
    { offen: boolean; titel: string; zurueck?: () => boolean; children: Snippet } = $props();
  let dialog: HTMLDialogElement;

  $effect(() => {
    if (offen && !dialog.open) dialog.showModal();
    if (!offen && dialog.open) dialog.close();
  });
  // Der Browser meldet das Schließen verspätet: Ist bis dahin schon das nächste Blatt offen, gilt die Meldung nicht mehr
  const geschlossen = (e: Event & { currentTarget: HTMLDialogElement }) => { if (!e.currentTarget.open) offen = false; };
  const zu = () => { if (!zurueck?.()) offen = false; };
</script>

<dialog bind:this={dialog} onclose={geschlossen} oncancel={(e) => { e.preventDefault(); zu(); }}
  onclick={(e) => { if (e.target === dialog) zu(); }} aria-label={titel}>
  {#if offen}
    <div class="innen"><h3>{titel}</h3>{@render children()}</div>
  {/if}
</dialog>

<style>
  dialog { margin: auto auto 0; width: 100%; max-width: 520px; max-height: 92dvh; padding: 0; border: 0; border-radius: 34px 34px 0 0; color: var(--ink);
    background: linear-gradient(180deg, var(--g1), var(--f1)); box-shadow: 0 -20px 50px -10px rgb(0 0 0 / .4); overflow-y: auto; }
  dialog[open] { animation: hoch .24s cubic-bezier(.2, .9, .3, 1); }
  dialog::backdrop { background: rgb(0 0 0 / .45); animation: auf .18s; }
  @keyframes hoch { from { transform: translateY(60px); opacity: 0; } }
  @keyframes auf { from { opacity: 0; } }
  .innen { padding: 24px 20px max(20px, env(safe-area-inset-bottom)); display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  h3 { font: 680 24px/1.2 var(--gross); letter-spacing: -.02em; overflow-wrap: anywhere; }
  .innen :global(form) { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .innen :global(.unter) { color: var(--ink2); font-size: 16px; margin-top: -8px; }
</style>
