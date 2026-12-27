<!-- Karte ändern: Die Karte selbst ist das Formular. Alles steht auf einer Seite, jede Änderung ist sofort gespeichert, zeigt
     den alten Preis und lässt sich bis „Fertig“ zurücknehmen. Unten fehlt die Leiste, damit „Fertig“ der Ausgang ist. -->
<script lang="ts">
  import { tick, untrack } from "svelte";
  import { buchungenSetzen, heuteZumAltenPreis, karteSpeichern, karteVon } from "../../lib/daten/aktionen";
  import { daten, melden, ortName } from "../../lib/daten/app.svelte";
  import { still } from "../../lib/daten/geraet.svelte";
  import { gleicherName, groessenSortieren, kategorieFinden, kopie, neuesGetraenk, preisFehlt, stufenMitGetraenken, unterschiede, zahlText } from "../../lib/kern/aendern";
  import { kategorie, passtZu } from "../../lib/kern/karte";
  import { fest, fuge } from "../../lib/kern/text";
  import type { Getraenk, KartenDaten } from "../../lib/kern/typen";
  import { euro } from "../../lib/kern/zeit";
  import Blatt from "../../lib/ui/Blatt.svelte";
  import Halten from "../../lib/ui/Halten.svelte";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import { gehe } from "../../lib/weg.svelte";
  import { kategorieMerken } from "../heute/Getraenke.svelte";
  import GetraenkFelder from "./Getraenk.svelte";
  import PreisFeld from "./PreisFeld.svelte";
  import Unterschiede from "./Unterschiede.svelte";

  let { ort, zurueck }: { ort: string; zurueck: string[] } = $props();
  const start = untrack(() => karteVon(ort));
  const karte = $derived(karteVon(ort));
  let schritte = $state.raw<KartenDaten[]>([]);              // für „Rückgängig“
  let auf = $state(""), suche = $state(""), fehlend = $state.raw<Set<string> | null>(null), neuAngelegt = $state("");
  let neu = $state<{ kat: string; name: string } | null>(null);

  const geaendert = $derived(unterschiede(start, karte));
  const zahl = $derived(geaendert.length ? `${geaendert.length} ${geaendert.length === 1 ? "Änderung" : "Änderungen"}` : "Nichts geändert");

  // ---------------------------------------------------------------- Was dasteht
  const gefiltert = $derived(!!suche.trim() || !!fehlend);
  const zeigen = (d: Getraenk) => !d.hidden && (!suche.trim() || passtZu(d.name, suche)) && (!fehlend || fehlend.has(d.id));
  const kategorien = $derived(karte.categories.filter((c) => c.id === neu?.kat || karte.drinks.some((d) => !d.hidden && d.category === c.id)));
  const abschnitte = $derived(kategorien.map((c) => ({ ...c, drinks: karte.drinks.filter((d) => d.category === c.id && zeigen(d)) }))
    .filter((c) => c.drinks.length || c.id === neu?.kat));
  const stufen = $derived(gefiltert ? [] : stufenMitGetraenken(karte));
  const weg = $derived(gefiltert ? [] : karte.drinks.filter((d) => d.hidden));
  const ohnePreis = $derived(karte.drinks.filter(preisFehlt));
  const vorher = $derived(new Map(start.drinks.map((d) => [d.id, d])));
  const alterPreis = (g: Getraenk) => (label: string) => vorher.get(g.id)?.sizes.find((s) => s.label === label)?.price;
  const unter = (g: Getraenk) => [vorher.has(g.id) ? "" : "neu", kategorie(karte, g.category)?.counts_as_drink === false || g.abv === 0 ? ""
    : g.abv === undefined ? "Vol.-% fehlt" : `${zahlText(g.abv)} Vol.-%`].filter(Boolean).join(" · ");

  // ---------------------------------------------------------------- Ändern
  function tat(f: (k: KartenDaten) => void): boolean {
    const n = kopie(karte);
    f(n);
    if (JSON.stringify(n) === JSON.stringify(karte)) return false;
    schritte = [...schritte, karte];
    karteSpeichern(ort, n);
    return true;
  }
  const am = (id: string, f: (g: Getraenk, k: KartenDaten) => void) => tat((k) => f(k.drinks.find((d) => d.id === id)!, k));
  function rueckgaengig() {
    const letzter = schritte.at(-1);
    if (!letzter) return;
    schritte = schritte.slice(0, -1);
    karteSpeichern(ort, letzter);
    melden("Zurückgenommen");
  }
  function herunter(g: Getraenk) { am(g.id, (x) => { x.hidden = true; }); auf = ""; melden(`${g.name} ist nicht mehr auf der Karte`); }
  function loeschen(g: Getraenk) { tat((k) => { k.drinks = k.drinks.filter((d) => d.id !== g.id); }); melden(`${g.name} gelöscht`); }

  function neuBei(kat: string, name = "") {
    // Auf einer leeren Karte gibt es noch keine Kategorie
    if (!kat) tat((k) => { kat = kategorieFinden(k, "Getränke"); });
    neu = { kat, name };
    auf = suche = "";
    fehlend = null;
    ins("[data-neu]");
  }
  /** Gibt false zurück, wenn der Name fehlt oder schon vergeben ist. */
  function anlegen(): boolean {
    const n = neu!.name.trim(), da = n && gleicherName(karte, n);
    if (!n || da) { if (da) melden(da.hidden ? `${da.name} steht unten bei Nicht mehr auf der Karte` : `${da.name} gibt es schon`); ins("[data-neu]"); return false; }
    const kat = neu!.kat;
    let id = "";
    tat((k) => { id = neuesGetraenk(k, n, kat).id; });
    neu = null;
    auf = neuAngelegt = id;
    tick().then(() => inSicht(id));
    return true;
  }

  // ---------------------------------------------------------------- Rollen und springen
  let seite: HTMLElement, leiste: HTMLElement, stelle = $state(0), haftet = $state(false), springtBis = 0;
  const marken = $derived([...abschnitte.map((a) => a.name), ...(stufen.length ? ["Mischen"] : [])]);
  const ins = (wo: string) => tick().then(() => { const f = seite.querySelector<HTMLInputElement>(wo); f?.focus(); f?.select(); });
  const abschnitt = (i: number) => seite.querySelector<HTMLElement>(`[data-abschnitt="${i}"]`);
  const rollen = (oben: number) => { springtBis = Date.now() + (still() ? 60 : 650); seite.scrollTo({ top: oben, behavior: still() ? "instant" : "smooth" }); };
  function markieren(i: number) {
    stelle = i;
    const chips = leiste.querySelector<HTMLElement>(".chips"), c = chips?.querySelectorAll<HTMLElement>("[data-hin]")[i];
    if (chips && c) chips.scrollLeft = c.offsetLeft - 20;
  }
  async function hin(i: number) {
    const name = kategorien[i]?.name ?? "Mischen";
    if (gefiltert) { suche = ""; fehlend = null; await tick(); }
    const n = Math.max(0, marken.indexOf(name)), z = abschnitt(n);
    if (z) { rollen(z.offsetTop - leiste.offsetHeight - 2); markieren(n); }
  }
  /** Eine aufgeklappte Zeile ganz zeigen, soweit sie passt. */
  function inSicht(id: string) {
    const z = seite.querySelector<HTMLElement>(`[data-zeile="${CSS.escape(id)}"]`);
    if (!z) return;
    const oben = z.offsetTop - leiste.offsetHeight - 8;
    if (seite.scrollTop > oben || z.offsetTop + z.offsetHeight > seite.scrollTop + seite.clientHeight - 100) rollen(oben);
  }
  function gerollt() {
    haftet = seite.scrollTop > 44;
    if (gefiltert || Date.now() < springtBis) return;
    const o = seite.scrollTop + leiste.offsetHeight + 30;
    let n = 0;
    marken.forEach((_, i) => { if ((abschnitt(i)?.offsetTop ?? Infinity) <= o) n = i; });
    if (n !== stelle) markieren(n);
  }
  async function aufklappen(id: string) {
    auf = auf === id ? "" : id;
    neuAngelegt = "";
    neu = null;
    if (auf) { await tick(); inSicht(id); }
  }

  // ---------------------------------------------------------------- Fertig
  let listeOffen = $state(false), heuteOffen = $state(false), heute = $state.raw<ReturnType<typeof heuteZumAltenPreis>>([]);
  function fertig() {
    if (neu?.name.trim()) { anlegen(); return; }
    if (geaendert.length) {
      const n = kopie(karte);
      groessenSortieren(n);
      if (JSON.stringify(n) !== JSON.stringify(karte)) karteSpeichern(ort, n);
    }
    heute = heuteZumAltenPreis(ort, start, karte);
    if (heute.length) heuteOffen = true; else gehen(geaendert.length ? "Karte geändert" : "");
  }
  function heuteAendern() {
    const l = heute.flatMap((h) => h.buchungen.map((b) => ({ ...b, preis_cent: h.neu })));
    buchungenSetzen(daten.laufend!, l);
    gehen(`${l.length} von heute geändert`);
  }
  function gehen(text: string) {
    heuteOffen = false;
    const g = karte.drinks.find((d) => d.id === auf);
    if (g) kategorieMerken(g.category);
    gehe(...zurueck);
    if (text) melden(text);
  }
</script>

<div class="in" class:haftet bind:this={seite} onscroll={gerollt}>
  <h2 class="t">Karte ändern</h2>
  <p class="leise">{ortName(ort)}</p>
  <div class="oben" bind:this={leiste}>
    <input type="text" placeholder="Suchen" aria-label="Auf der Karte suchen" autocomplete="off" bind:value={suche} oninput={() => { fehlend = null; neu = null; auf = ""; seite.scrollTop = 0; }} />
    <div class="chips">
      {#if ohnePreis.length || fehlend}<button class="chip" aria-pressed={!!fehlend} onclick={() => { fehlend = fehlend ? null : new Set(ohnePreis.map((d) => d.id)); suche = auf = ""; seite.scrollTop = 0; }}>Preis fehlt: {ohnePreis.length}</button>{/if}
      {#each [...kategorien.map((k) => k.name), ...(stufenMitGetraenken(karte).length ? ["Mischen"] : [])] as k, i (i)}
        <button class="chip" data-hin aria-pressed={!gefiltert && marken[stelle] === k} onclick={() => hin(i)}>{k}</button>
      {/each}
    </div>
  </div>

  {#each abschnitte as a, i (a.id)}
    <div class="ab" data-abschnitt={i}><h3>{a.name}</h3>
      {#if !gefiltert}<button aria-label="Getränk bei {a.name} hinzufügen" onclick={() => neuBei(a.id)}><Symbol bild="plus" /></button>{/if}</div>
    <div class="karte">
      {#if neu && neu.kat === a.id}
        <form class="neu" onsubmit={(e) => { e.preventDefault(); anlegen(); }}>
          <label class="fd">Neues Getränk<input type="text" data-neu maxlength="80" autocomplete="off" enterkeyhint="next" bind:value={neu.name} /></label>
          <div class="reihe zwei"><button type="button" class="neben" onclick={() => (neu = null)}>Abbrechen</button><button class="haupt">Weiter</button></div>
        </form>
      {/if}
      {#each a.drinks as g (g.id)}
        <div class="g" class:auf={auf === g.id} data-zeile={g.id}>
          <div class="zeile">
            <button class="gname" aria-expanded={auf === g.id} onclick={() => aufklappen(g.id)}>{fuge(g.name)}{#if unter(g)}<small>{unter(g)}</small>{/if}</button>
            {#if auf !== g.id}
              <div class="tafeln">
                {#each g.sizes as s, j (j)}<PreisFeld name={g.name} groesse={s.label} preis={s.price} alt={alterPreis(g)(s.label)} setzen={(p) => am(g.id, (x) => { x.sizes[j].price = p; })} />{/each}
              </div>
            {/if}
          </div>
          {#if auf === g.id}<GetraenkFelder {karte} {g} alterPreis={alterPreis(g)} neu={neuAngelegt === g.id} tat={(f) => am(g.id, f)} weg={() => herunter(g)} />{/if}
        </div>
      {/each}
    </div>
  {:else}
    {#if suche.trim()}
      <p class="leise nichts">Nichts gefunden.</p>
      <button class="neben" onclick={() => neuBei(kategorien[Math.min(stelle, kategorien.length - 1)]?.id ?? "", suche.trim())}><Symbol bild="plus" />„{suche.trim()}“ hinzufügen</button>
    {:else if fehlend}<p class="leise nichts">Alle Preise sind da.</p>
    {:else}<button class="neben" onclick={() => neuBei("")}><Symbol bild="plus" />Getränk hinzufügen</button>{/if}
  {/each}

  {#if stufen.length}
    <div class="ab" data-abschnitt={abschnitte.length}><h3>Mischen</h3></div>
    {#each stufen as s (s.id)}
      <div class="karte">
        <p class="wer"><b>{karte.mix_tiers[s.id].name}</b>{#if s.namen.length > 1 || s.namen[0] !== karte.mix_tiers[s.id].name}<br />{s.namen.slice(0, 3).join(", ")}{s.namen.length > 3 ? ` und ${s.namen.length - 3} weitere` : ""}{/if}</p>
        {#each karte.mix_tiers[s.id].mixes as m, j (m.id)}
          {@const alt = start.mix_tiers[s.id]?.mixes.find((x) => x.id === m.id)}
          <div class="g"><div class="zeile"><span class="gname">{m.match ? `Mit ${m.match}` : "Gemischt"}</span>
            <div class="tafeln">{#each m.sizes as x, n (n)}<PreisFeld name={m.match ? `Gemischt mit ${m.match}` : "Gemischt"} groesse={x.label} preis={x.price}
              alt={alt?.sizes.find((y) => y.label === x.label)?.price} setzen={(p) => tat((k) => { k.mix_tiers[s.id].mixes[j].sizes[n].price = p; })} />{/each}</div></div></div>
        {/each}
      </div>
    {/each}
  {/if}
  {#if weg.length}
    <div class="ab"><h3>Nicht mehr auf der Karte</h3></div>
    <div class="karte">
      {#each weg as g (g.id)}
        <div class="g fort"><b>{g.name}</b><div class="chips um"><button class="chip" onclick={() => { am(g.id, (x) => { delete x.hidden; }); tick().then(() => inSicht(g.id)); }}>Zurückholen</button>
          <Halten kurz text="Löschen" aktion={() => loeschen(g)} /></div></div>
      {/each}
    </div>
  {/if}
</div>
<div class="unten"><div class="fuss">
  <button class="neben" aria-label="Rückgängig" disabled={!schritte.length} onclick={rueckgaengig}><Symbol bild="zurueck" /></button>
  <button class="neben" disabled={!geaendert.length} onclick={() => (listeOffen = true)}>{zahl}</button>
  <button class="haupt" onclick={fertig}>Fertig</button>
</div></div>

<Blatt bind:offen={listeOffen} titel={zahl}>
  <Unterschiede liste={geaendert} />
  <button class="haupt" onclick={() => (listeOffen = false)}>Weiter ändern</button>
  <button class="neben" onclick={() => { schritte = [...schritte, karte]; karteSpeichern(ort, start); auf = ""; listeOffen = false; }}>Alle zurücknehmen</button>
</Blatt>
<Blatt bind:offen={heuteOffen} titel="Heute schon gebucht" zurueck={() => { gehen("Karte geändert"); return true; }}>
  <div>{#each heute as h (h.name + h.groesse)}<div class="fz"><span>{h.buchungen.length} × {h.name} {fest(h.groesse)}</span><b>{euro(h.alt)} → {euro(h.neu)}</b></div>{/each}</div>
  <button class="haupt" onclick={heuteAendern}>Heute mitändern</button>
  <button class="neben" onclick={() => gehen("Karte geändert")}>Erst ab jetzt</button>
</Blatt>

<style>
  .in { position: relative; padding-bottom: 130px; scroll-padding: 138px 0 190px; }
  h2.t { margin-bottom: 0; }
  .leise { margin: 2px 0 8px; }
  .nichts { padding: 8px 4px; }
  .oben { position: sticky; top: calc(-1 * max(18px, env(safe-area-inset-top))); z-index: 3; margin: 0 -20px; padding: 14px 20px 0; }
  .haftet .oben { background: linear-gradient(var(--bg) 88%, transparent); }
  .oben .chips { padding: 12px 20px 14px; position: relative; }
  .ab { display: flex; align-items: center; justify-content: space-between; min-height: 52px; margin-top: 10px; }
  .ab h3 { margin: 0 4px; font: 660 20px/1.2 var(--gross); }
  .ab button { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 24px; color: var(--akz); flex: none; }
  .g + .g, .neu + .g, .wer + .g { border-top: 1px solid var(--trenn); }
  .zeile { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 12px; padding: 10px 0; }
  .auf .zeile { grid-template-columns: minmax(0, 1fr); padding-bottom: 0; }
  .auf .gname { font-size: 19px; }
  .gname small { display: block; font-size: 14.5px; font-weight: 400; color: var(--ink2); }
  .neu { display: grid; gap: 14px; padding: 14px 0 18px; }
  .wer { padding: 14px 0 8px; color: var(--ink2); font-size: 15px; }
  .wer b { color: var(--ink); font-weight: 660; font-size: 17px; }
  .fort { display: grid; gap: 8px; padding: 12px 0; }
  .fort b { font-weight: 620; }
  .fuss { display: grid; grid-template-columns: 58px 1fr minmax(0, 1fr); gap: 8px; }
  .fuss .neben { padding: 0 8px; white-space: nowrap; font-size: 16px; }
  .fuss .neben:disabled { color: var(--ink2); }
  .fz b { white-space: nowrap; }
  @media (max-width: 374px) { .zeile { gap: 5px; } .fuss { grid-template-columns: 46px auto minmax(0, 1fr); gap: 6px; } .fuss .neben { font-size: 15px; padding: 0 6px; } }
</style>
