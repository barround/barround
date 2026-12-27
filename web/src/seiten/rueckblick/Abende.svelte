<!-- Alle Abende, nach Monaten. -->
<script lang="ts">
  import { buchungenVon, daten, ortName } from "../../lib/daten/app.svelte";
  import type { Abend } from "../../lib/kern/typen";
  import { abendSumme, orteDesAbends } from "../../lib/kern/zahlen";
  import { euro, monatText, tagText, tagVon } from "../../lib/kern/zeit";
  import Leiste from "../../lib/ui/Leiste.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Titel from "../../lib/ui/Titel.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import Nachtragen from "./Nachtragen.svelte";

  const summe = (a: Abend) => abendSumme(a, buchungenVon(a.id));
  const monate = $derived.by(() => {
    const m = new Map<string, Abend[]>();
    for (const a of daten.vergangene) { const k = tagVon(a.beginn).slice(0, 7), l = m.get(k); if (l) l.push(a); else m.set(k, [a]); }
    return [...m].map(([monat, abende]) => ({ monat, abende, summe: abende.reduce((s, a) => s + summe(a), 0) }));
  });
  const name = (a: Abend) => (tagVon(a.beginn) === daten.heute ? "Heute" : tagText(tagVon(a.beginn)));
  const wo = (a: Abend) => [orteDesAbends(a, buchungenVon(a.id)).map(ortName).join(", "), a.notiz].filter(Boolean).join(" · ");

  let nachtragen: Nachtragen;
</script>

<div class="in">
  <Titel text="Alle Abende" zurueck={["rueckblick"]} />
  {#each monate as m (m.monat)}
    <div class="zt mz"><span>{monatText(m.monat)}</span><span>{euro(m.summe)}</span></div>
    <div class="karte">{#each m.abende as a (a.id)}<Zeile text={name(a)} unter={wo(a)} wert={euro(summe(a))} tun={() => gehe("rueckblick", "abend", a.id, "alle")} />{/each}</div>
  {:else}<p class="leise">Noch keine Abende</p>{/each}
</div>
<div class="unten"><button class="neben" onclick={() => nachtragen.auf()}><Symbol bild="plus" />Abend nachtragen</button><Leiste /></div>
<Nachtragen bind:this={nachtragen} />

<style>.mz { display: flex; justify-content: space-between; }</style>
