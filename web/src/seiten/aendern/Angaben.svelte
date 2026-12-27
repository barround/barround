<!-- Allergene und Zusatzstoffe anhaken. Kein Häkchen und nicht „Geprüft“ heißt: keine Angabe. -->
<script lang="ts">
  import { angabeUmschalten, geprueftSetzen, LISTEN, type AngabenFeld } from "../../lib/kern/angaben";
  import type { Getraenk } from "../../lib/kern/typen";
  import Blatt from "../../lib/ui/Blatt.svelte";

  let { offen = $bindable(false), g, tat }: { offen: boolean; g: Getraenk; tat: (f: (g: Getraenk) => void) => void } = $props();
  const FELDER: [AngabenFeld, string][] = [["allergene", "Allergene"], ["zusatzstoffe", "Zusatzstoffe"]];
  // Eine leere Liste kann nur von einer Prüfung kommen. Sind in beiden nur Häkchen, hat das noch niemand behauptet.
  let gesetzt = $state<boolean | null>(null);
  const geprueft = $derived(gesetzt ?? (!!g.allergene && !!g.zusatzstoffe && !(g.allergene.length && g.zusatzstoffe.length)));
  // Unbekannte Kennungen aus einer Datei lassen sich hier wenigstens abwählen
  const liste = (f: AngabenFeld) => [...LISTEN[f], ...(g[f] ?? []).filter((k) => !LISTEN[f].some(([x]) => x === k)).map((k): [string, string] => [k, k])];
</script>

<Blatt bind:offen titel={g.name}>
  {#each FELDER as [feld, titel] (feld)}
    <div class="zt">{titel}</div>
    <div class="chips um">{#each liste(feld) as [k, n] (k)}<button class="chip" aria-pressed={!!g[feld]?.includes(k)} onclick={() => tat((x) => angabeUmschalten(x, feld, k, geprueft))}>{n}</button>{/each}</div>
  {/each}
  <label class="fz"><span>Geprüft, sonst nichts enthalten</span><input type="checkbox" checked={geprueft} onchange={(e) => { const an = (gesetzt = e.currentTarget.checked); tat((x) => geprueftSetzen(x, an)); }} /></label>
  <button class="haupt" onclick={() => (offen = false)}>Fertig</button>
</Blatt>

<style>.zt { margin: 4px 0 -4px; }</style>
