<!-- Ort wechseln: aussuchen, neu anlegen und, wenn schon etwas gebucht ist, einmal fragen, wohin das gehört.
     `ziehen`: Man zieht weiter, der alte Ort ist bezahlt. `ziel`: gleich mit diesem Ort anfangen, „neu“ für einen neuen. -->
<script lang="ts">
  import { untrack } from "svelte";
  import { buchungenHier, hier, nameVergeben, ortAnlegen, ortWechseln } from "../../lib/daten/aktionen";
  import { daten, ortName } from "../../lib/daten/app.svelte";
  import { anzahl, getraenkeText, kosten } from "../../lib/kern/zahlen";
  import { euro } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Hierbin from "../../lib/ui/Hierbin.svelte";
  import MotivWahl from "../../lib/ui/MotivWahl.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";

  let { offen = $bindable(false), ziehen = false, ziel = null, fertig }:
    { offen: boolean; ziehen?: boolean; ziel?: string | null; fertig?: () => void } = $props();
  let schritt = $state<"liste" | "neu" | "frage">("liste"), neuer = $state(""), name = $state(""), motiv = $state("kneipe"), fehler = $state("");

  let warOffen = false, hierbin = $state<Hierbin>();
  $effect.pre(() => {
    const geradeAuf = offen && !warOffen;
    warOffen = offen;
    if (geradeAuf) untrack(() => {
      schritt = ziel === "neu" ? "neu" : "liste"; name = ""; motiv = "kneipe"; fehler = "";
      if (ziel !== null && ziel !== "neu") waehlen(ziel);
    });
  });

  const trinkgeld = $derived(daten.laufend?.trinkgeld[daten.laufend.ort_id] ?? 0);
  const n = $derived(anzahl(buchungenHier()));

  function wechseln(id: string, mit = false) {
    ortWechseln(id, { mit, bezahlt: ziehen });
    offen = false;
    fertig?.();
  }
  function waehlen(id: string) {
    if (daten.laufend && !ziehen && id !== hier() && (buchungenHier().length || trinkgeld)) { neuer = id; schritt = "frage"; }
    else wechseln(id);
  }
  function anlegen(e: Event) {
    e.preventDefault();
    const text = name.trim();
    if (!text) return;
    if (nameVergeben(text)) { fehler = "Den Namen gibt es schon."; return; }
    const { id } = ortAnlegen(text, motiv);
    hierbin?.fuerOrt(id);
    waehlen(id);
  }
</script>

<Blatt bind:offen titel={schritt === "neu" ? "Neuer Ort" : schritt === "frage" ? `Weiter in ${ortName(neuer)}` : ziehen ? "Wohin?" : "Wo bist du?"}>
  {#if schritt === "liste"}
    <div>
      {#each daten.offeneOrte as o (o.id)}
        {#if !ziehen || o.id !== hier()}<Zeile text={o.name} wert={o.id === hier() ? "jetzt" : ""} tun={() => waehlen(o.id)} />{/if}
      {/each}
    </div>
    <button class="neben" onclick={() => (schritt = "neu")}><Symbol bild="plus" />Neuer Ort</button>
  {:else if schritt === "neu"}
    <form onsubmit={anlegen}>
      <!-- svelte-ignore a11y_autofocus -->
      <label class="fd">Name<input type="text" maxlength="60" bind:value={name} oninput={() => (fehler = "")} autofocus /></label>
      <p class="fehl" role="alert">{fehler}</p>
      <MotivWahl {motiv} reihe waehlen={(m) => (motiv = m)} />
      <Hierbin bind:this={hierbin} />
      <button class="haupt">Hier starten</button>
    </form>
  {:else}
    <p class="unter">{n ? `${getraenkeText(n)} ${n === 1 ? "ist" : "sind"}` : `${euro(kosten(buchungenHier()) + trinkgeld)} sind`}
      {hier() ? `bei ${ortName(hier())}` : "ohne Ort"} gebucht.</p>
    <button class="haupt" onclick={() => wechseln(neuer, !hier())}>{hier() ? "Dort lassen" : "Hierher verschieben"}</button>
    <button class="neben" onclick={() => wechseln(neuer, !!hier())}>{hier() ? "Alles hierher verschieben" : "Ohne Ort lassen"}</button>
  {/if}
</Blatt>
