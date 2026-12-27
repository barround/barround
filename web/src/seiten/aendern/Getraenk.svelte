<!-- Ein aufgeklapptes Getränk: Name, Größen, Vol.-%, Kategorie, Beschreibung, Allergene. Jedes Feld gilt sofort. -->
<script lang="ts">
  import { onMount, tick } from "svelte";
  import { melden } from "../../lib/daten/app.svelte";
  import { gleicherName, groesseLesen, groesseSetzen, kategorieFinden, ueblicheGroessen, zahlText } from "../../lib/kern/aendern";
  import { angabenText } from "../../lib/kern/angaben";
  import { fest } from "../../lib/kern/text";
  import { kategorie } from "../../lib/kern/karte";
  import type { Getraenk, KartenDaten } from "../../lib/kern/typen";
  import Symbol from "../../lib/ui/Symbol.svelte";
  import Zeile from "../../lib/ui/Zeile.svelte";
  import Angaben from "./Angaben.svelte";
  import PreisFeld from "./PreisFeld.svelte";

  let { karte, g, alterPreis, tat, weg, neu = false }: { karte: KartenDaten; g: Getraenk; alterPreis: (label: string) => number | null | undefined;
    tat: (f: (g: Getraenk, k: KartenDaten) => void) => void; weg: () => void; neu?: boolean } = $props();
  const nurEssen = $derived(kategorie(karte, g.category)?.counts_as_drink === false);
  // Ein neues Getränk ohne übliche Größe fragt gleich nach einer
  let groesseNeu = $state(false), katNeu = $state(false), angabenOffen = $state(false), kasten: HTMLElement;
  const ueblich = $derived(ueblicheGroessen(karte, g));
  onMount(() => { if (neu && !ueblich.length) groesseNeu = true; });

  async function hin(wo: string) { await tick(); (kasten.querySelector(wo) as HTMLElement | null)?.focus(); }
  const letztes = ".groesse:last-of-type input[data-preis]";
  const enter = (e: KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); (e.currentTarget as HTMLElement).blur(); } };

  function name(feld: HTMLInputElement) {
    const n = feld.value.trim(), da = n && gleicherName(karte, n, g.id);
    if (!n || da) { melden(!n ? "Ein Name muss sein" : da && da.hidden ? `${da.name} steht unten bei Nicht mehr auf der Karte` : `${n} gibt es schon`); feld.value = g.name; return; }
    feld.value = n;
    tat((x) => { x.name = n; });
  }
  function groesse(feld: HTMLInputElement, i: number) {
    const r = groesseLesen(feld.value, g.sizes.filter((_, j) => j !== i));
    if ("fehler" in r) { if (r.fehler) melden(r.fehler); feld.value = g.sizes[i].label; return; }
    feld.value = r.label;
    tat((x) => groesseSetzen(x.sizes[i], r.label));
  }
  function groesseDazu(label: string) {
    tat((x) => { x.sizes.push({ label, price: null }); groesseSetzen(x.sizes.at(-1)!, label); });
    groesseNeu = false;
    hin(letztes);
  }
  function groesseGetippt(feld: HTMLInputElement) {
    const r = groesseLesen(feld.value, g.sizes);
    if (!("fehler" in r)) groesseDazu(r.label); else if (r.fehler) melden(r.fehler);
  }
  function staerke(feld: HTMLInputElement) {
    const t = feld.value.replace("%", "").trim(), n = Number(t.replace(",", "."));
    if (t && !(n >= 0 && n <= 96)) { melden("Möglich sind 0 bis 96"); feld.value = g.abv === undefined ? "" : zahlText(g.abv); return; }
    tat((x) => { if (t) x.abv = Math.round(n * 10) / 10; else delete x.abv; });
    feld.value = t ? zahlText(Math.round(n * 10) / 10) : "";
  }
  function katGewaehlt(feld: HTMLSelectElement) {
    if (feld.value) { katNeu = false; tat((x) => { x.category = feld.value; }); }
    else { katNeu = true; hin("[data-kat]"); }
  }
  function katGetippt(feld: HTMLInputElement) {
    const n = feld.value.trim();
    katNeu = false;
    if (n) tat((x, k) => { x.category = kategorieFinden(k, n); });
  }
  function beschreibung(feld: HTMLTextAreaElement) {
    const t = feld.value.trim();
    feld.value = t;
    tat((x) => { delete x.note; if (t) x.beschreibung = t; else delete x.beschreibung; });
  }
</script>

<div class="auf" bind:this={kasten}>
  <label class="fd">Name<input type="text" maxlength="80" autocomplete="off" value={g.name} onchange={(e) => name(e.currentTarget)} onkeydown={enter} /></label>
  {#if g.sizes.length || groesseNeu}
    <div class="groessen">
      {#each g.sizes as s, i (i)}
        <div class="groesse"><input type="text" maxlength="24" autocomplete="off" aria-label="Größe" value={s.label} onchange={(e) => groesse(e.currentTarget, i)} onkeydown={enter} />
          <PreisFeld breit name={g.name} groesse={s.label} preis={s.price} alt={alterPreis(s.label)} setzen={(p) => tat((x) => { x.sizes[i].price = p; })} />
          <button aria-label="{s.label || 'Größe'} entfernen" onclick={() => tat((x) => { x.sizes.splice(i, 1); })}><Symbol bild="zu" /></button></div>
      {/each}
      {#if groesseNeu}
        <!-- svelte-ignore a11y_autofocus -->
        <input type="text" maxlength="24" autocomplete="off" aria-label="Neue Größe" placeholder="0,5 l" enterkeyhint="next" autofocus onchange={(e) => groesseGetippt(e.currentTarget)} onkeydown={enter} />
      {/if}
    </div>
  {/if}
  <div class="chips um">
    {#each ueblich as t (t)}<button class="chip" onclick={() => groesseDazu(t)}>+ {fest(t)}</button>{/each}
    <button class="chip" onclick={() => { groesseNeu = true; hin('[aria-label="Neue Größe"]'); }}>+ Größe</button>
  </div>
  <div class:paar={!nurEssen}>
    {#if !nurEssen}<label class="fd">Vol.-%<input type="text" inputmode="decimal" autocomplete="off" placeholder="fehlt" value={g.abv === undefined ? "" : zahlText(g.abv)}
      onchange={(e) => staerke(e.currentTarget)} onkeydown={enter} /></label>{/if}
    <label class="fd">Kategorie<span class="wahl"><select value={katNeu ? "" : g.category} onchange={(e) => katGewaehlt(e.currentTarget)}>
      {#each karte.categories as k (k.id)}<option value={k.id}>{k.name}</option>{/each}<option value="">Neue …</option></select><Symbol bild="ab" /></span></label>
  </div>
  {#if katNeu}<label class="fd">Neue Kategorie<input type="text" data-kat maxlength="40" autocomplete="off" onchange={(e) => katGetippt(e.currentTarget)} onkeydown={enter} /></label>{/if}
  {#if !nurEssen && g.abv === undefined}
    <div class="chips um">{#each [["Bier", 5], ["Wein", 12], ["Schnaps", 38], ["Ohne Alkohol", 0]] as const as [t, v] (t)}<button class="chip" onclick={() => tat((x) => { x.abv = v; })}>{t}</button>{/each}</div>
  {/if}
  <label class="fd">Beschreibung<textarea rows="2" maxlength="400" value={g.beschreibung ?? g.note ?? ""} onchange={(e) => beschreibung(e.currentTarget)}></textarea></label>
  <div><Zeile text="Allergene und Zusatzstoffe" unter={angabenText(g)} tun={() => (angabenOffen = true)} /></div>
  <button class="neben" onclick={weg}>Nicht mehr auf der Karte</button>
</div>
<Angaben bind:offen={angabenOffen} {g} {tat} />

<style>
  .wahl { display: grid; align-items: center; }
  .wahl > :global(*) { grid-area: 1 / 1; min-width: 0; }
  .wahl > :global(svg) { justify-self: end; margin-right: 12px; pointer-events: none; color: var(--ink2); }
  .wahl select { padding-right: 36px; text-overflow: ellipsis; }
  .auf { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; padding: 4px 0 18px; }
  .groessen { display: grid; gap: 10px; }
  .groesse { display: grid; grid-template-columns: minmax(0, 1fr) auto 44px; gap: 8px; align-items: center; }
  .groesse button { height: 48px; display: grid; place-items: center; border-radius: 22px; color: var(--ink2); }
</style>
