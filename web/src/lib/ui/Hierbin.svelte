<!-- Beim Anlegen eines Orts gleich die Lage mitnehmen. Nie vorangekreuzt; das Handy wird erst beim Einschalten gefragt. Buchen
     wartet nicht darauf: Kommt die Lage erst nach dem Anlegen, trägt sie sich nach. -->
<script lang="ts">
  import { ortBildAendern } from "../daten/aktionen";
  import { daten } from "../daten/app.svelte";
  import { lageText, type Lage } from "../kern/himmel";
  import { standort } from "./standort";

  let an = $state(false), lage = $state.raw<Lage | null>(null), fehlt = $state(""), ziel = "", nr = 0;
  const eintragen = () => { const o = daten.orte.find((x) => x.id === ziel && !x.entfernt); if (o && lage) ortBildAendern(o, { lage }); };

  /** Der Ort ist angelegt; die Lage gehört zu ihm. */
  export function fuerOrt(id: string): void { ziel = id; if (an) eintragen(); }

  async function umschalten() {
    const meine = ++nr;
    lage = null;
    fehlt = "";
    if (!an) return;
    const l = await standort();
    if (meine !== nr) return;
    if (typeof l === "string") { an = false; fehlt = l; } else { lage = l; eintragen(); }
  }
</script>

<label class="fz"><span>Hier bin ich gerade<small aria-live="polite">{fehlt ? fehlt : lage ? lageText(lage) : an ? "Einen Moment …"
  : "Für Sonne, Mond und Sterne im Bild, auf rund 10\u00a0km gerundet. Bleibt auf diesem Handy."}</small></span><input type="checkbox" bind:checked={an} onchange={umschalten} /></label>
