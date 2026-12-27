<!-- Mehr: die Einstellungen. Jede Zeile öffnet eine eigene Seite (#/mehr/…). -->
<script lang="ts">
  import { app, daten } from "../lib/daten/app.svelte";
  import { FASSUNG } from "../lib/daten/fassung.svelte";
  import { aussehen, budget, FARBEN, promilleAn } from "../lib/daten/geraet.svelte";
  import { sicherung, sicherungFaellig, sicherungText } from "../lib/daten/sicherung.svelte";
  import { euroKurz } from "../lib/kern/zeit";
  import Leiste from "../lib/ui/Leiste.svelte";
  import Zeile from "../lib/ui/Zeile.svelte";
  import { gehe, weg } from "../lib/weg.svelte";
  import Aussehen from "./mehr/Aussehen.svelte";
  import BudgetSeite from "./mehr/Budget.svelte";
  import Info from "./mehr/Info.svelte";
  import KarteAnsehen from "./mehr/KarteAnsehen.svelte";
  import MeineDaten from "./mehr/MeineDaten.svelte";
  import Ort from "./mehr/Ort.svelte";
  import Orte from "./mehr/Orte.svelte";
  import Preisverlauf from "./mehr/Preisverlauf.svelte";
  import Texte from "./mehr/Texte.svelte";

  const [, seite, wert] = weg.teile;
  const ort = $derived(daten.orte.find((o) => o.id === wert && !o.entfernt));
  /** Gleich die Karte, die gerade gilt. Läuft kein Abend, fragt die App zuerst, welche. */
  function bearbeiten() {
    const jetzt = daten.laufend?.ort_id ?? app.ortWahl;
    if (jetzt !== null || !daten.offeneOrte.length) gehe("aendern", jetzt || "ohne"); else gehe("aendern");
  }
  const budgetText = $derived([budget.tag && `Tag ${euroKurz(budget.tag)}`, budget.woche && `Woche ${euroKurz(budget.woche)}`,
    budget.monat && `Monat ${euroKurz(budget.monat)}`].filter(Boolean).join(", ") || "kein Budget");
</script>

<div class="in kurz">
  {#if seite === "budget"}<BudgetSeite />
  {:else if seite === "aussehen"}<Aussehen />
  {:else if seite === "orte"}<Orte />
  {:else if seite === "ort" && ort}<Ort {ort} />
  {:else if seite === "karte" && ort}<KarteAnsehen {ort} />
  {:else if seite === "preise" && ort}<Preisverlauf {ort} />
  {:else if seite === "daten"}<MeineDaten />
  {:else if seite === "info"}<Info />
  {:else if seite === "text"}<Texte welcher={wert} />
  {:else}
    <h2 class="t">Mehr</h2>
    <div class="karte">
      <Zeile text="Budget und Promille" unter={budgetText + (promilleAn() ? " · Promille an" : "")} tun={() => gehe("mehr", "budget")} />
      <Zeile text="Orte und Karten" unter={daten.offeneOrte.length ? `${daten.offeneOrte.length} ${daten.offeneOrte.length > 1 ? "Orte" : "Ort"}` : "Noch keine"} tun={() => gehe("mehr", "orte")} />
      <div class="fz modus"><span>Modus</span><div class="seg" role="group" aria-label="Modus"><button aria-pressed="true">Buchen</button><button aria-pressed="false" onclick={bearbeiten}>Bearbeiten</button></div></div>
      <Zeile text="Aussehen" unter={FARBEN.find((f) => f.id === aussehen.farbe)?.name} tun={() => gehe("mehr", "aussehen")} />
    </div>
    <div class="karte">
      <Zeile text="Meine Daten" unter={sicherung.zeit ? `Sicherung ${sicherungText()}` : "Noch keine Sicherung"} marke={sicherungFaellig() ? "Sicherung fällig" : ""} tun={() => gehe("mehr", "daten")} />
      <Zeile text="Info" unter={app.neueFassung ? "Neue Fassung verfügbar" : `Fassung ${FASSUNG}`} tun={() => gehe("mehr", "info")} />
    </div>
  {/if}
</div>
<div class="unten"><Leiste /></div>

<style>
  .modus { padding: 8px 0; gap: 6px; }
  .modus span { flex: none; }
  .modus button { font-size: 16px; padding: 0 12px; }
  @media (max-width: 374px) { .modus { display: grid; } .modus .seg button { flex: 1; } }
</style>
