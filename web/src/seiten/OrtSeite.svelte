<!-- Die Startseite: Wo bist du heute? Ein Ort füllt den Bildschirm, Wischen blättert. Ein Abend beginnt nur mit dem Knopf;
     ein Tipp aufs Bild öffnet „Umsehen“. -->
<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { niederschlag } from "../lib/bild/zeichnen";
  import { abendOeffnen, nochOffen } from "../lib/daten/aktionen";
  import { app, buchungenVon, daten, melden, ortName } from "../lib/daten/app.svelte";
  import { aussehen, still } from "../lib/daten/geraet.svelte";
  import { wetterHolen, wetterVon } from "../lib/daten/wetter.svelte";
  import { MITTE } from "../lib/kern/himmel";
  import { hatModell, motivVon } from "../lib/bild/motive";
  import type { Abend, Ort } from "../lib/kern/typen";
  import { abendSumme, anzahl, getraenkeText, orteDesAbends } from "../lib/kern/zahlen";
  import { wetterText } from "../lib/kern/wetter";
  import { euro, ms, tagText, tagVon, uhrzeit } from "../lib/kern/zeit";
  import { neigenErlauben, neigungHoeren } from "../lib/ui/neigung";
  import Leiste from "../lib/ui/Leiste.svelte";
  import Ortsbild from "../lib/ui/Ortsbild.svelte";
  import Zeile from "../lib/ui/Zeile.svelte";
  import { gehe } from "../lib/weg.svelte";
  import OrtBlatt from "./heute/OrtBlatt.svelte";

  const offen = $derived(nochOffen());
  const zuletzt = $derived.by(() => {
    const m = new Map<string, number>();
    for (const b of daten.buchungen) m.set(b.ort_id, Math.max(m.get(b.ort_id) ?? 0, ms(b.zeit)));
    return m;
  });
  const orteText = (a: Abend) => orteDesAbends(a, buchungenVon(a.id)).map(ortName).join(", ");
  const da = (id: string) => (daten.laufend?.ort_id === id ? "jetzt" : zuletzt.has(id) ? "zuletzt " + tagText(tagVon(zuletzt.get(id)!)) : "noch kein Abend");

  // Läuft ein Abend, liegt sein Ort oben; sonst der zuletzt besuchte
  let stelle = $state(untrack(() => Math.max(0, daten.offeneOrte.findIndex((o) => o.id === daten.laufend?.ort_id))));
  const orte = $derived(daten.offeneOrte), ort = $derived<Ort | undefined>(orte[stelle]), n = $derived(orte.length + 1);
  const knopf = $derived(!ort ? "Ort anlegen" : !daten.laufend ? "Hier starten" : daten.laufend.ort_id === ort.id ? "Weiter buchen" : "Hierher wechseln");
  // Alle zehn Minuten ein neues Bild: Die Sonne wandert, Lichter gehen an und aus
  const zeit = $derived(Math.floor(app.jetzt / 6e5) * 6e5);

  // Nur für den Ort, den man gerade sieht. app.jetzt läuft jede Minute weiter, darum kommt es von selbst wieder dran
  $effect(() => { if (app.jetzt && ort?.wetter && ort.lage) void wetterHolen(ort.lage); });

  let reihe: HTMLElement, hoehe = $state(250), kommt = $state(true);
  onMount(() => {
    reihe.scrollLeft = stelle * reihe.clientWidth;
    const uhr = setTimeout(() => (kommt = false), 4400);
    return () => { clearTimeout(uhr); fenster?.zu(true); bilder?.zu(); };
  });

  // Motive, die es in 3D gibt, zeigt eine gemeinsame Fläche hinter der Reihe. Geht das nicht, zeichnet der Ort sein flaches Bild wie bisher
  let flaeche: HTMLElement, bilder = $state.raw<ReturnType<typeof import("../lib/umsehen/startbild")["startbilderIn"]> | null>(null);
  let ohne3d = $state(false), steht = $state<Record<string, boolean>>({}), kommt3d = false;
  const in3d = (o: Ort) => !ohne3d && hatModell(o.motiv);
  const motive = $derived(orte.map((o) => {
    if (!in3d(o)) return null;
    const w = wetterVon(o, app.jetzt);
    return { id: o.id, motiv: motivVon(o.motiv), name: o.name, lage: o.lage ?? MITTE, richtung: o.richtung ?? null, zeit, wetter: w?.art, liegt: w?.liegt };
  }));
  $effect(() => {
    if (bilder) bilder.setzen(motive, stelle);
    else if (!kommt3d && motive.some(Boolean)) {
      kommt3d = true;
      import("../lib/umsehen/startbild").then(({ startbilderIn }) => {
        if (!flaeche?.isConnected) return;
        const b = startbilderIn(flaeche, { ruhig: still, feld: (id) => reihe.children[orte.findIndex((o) => o.id === id)], fertig: (id) => { if (!untrack(() => steht[id])) steht[id] = true; }, verloren: () => { ohne3d = true; } });
        b.rollen(reihe.scrollLeft / (reihe.clientWidth || 1));
        bilder = b;
      }).catch((e) => { console.warn("3D-Bild", e); ohne3d = true; });
    }
  });
  $effect(() => {
    if (!bilder || !aussehen.kippen || still()) return;
    const b = bilder, ab = neigungHoeren((x, y) => { if (!flaeche.closest(".umauf")) b.neigen(x, y); });     // nicht unter „Umsehen“
    // Das iPhone will nach jedem Start ein Tippen, bevor es die Neigung wieder hergibt
    const einmal = () => void neigenErlauben();
    addEventListener("pointerup", einmal, { once: true });
    return () => { ab(); removeEventListener("pointerup", einmal); b.neigen(0, 0); };
  });
  const maus = (e: PointerEvent) => { if (e.pointerType === "mouse" && !still()) bilder?.neigen((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };

  const blaettern = () => { bilder?.rollen(reihe.scrollLeft / (reihe.clientWidth || 1)); stelle = Math.max(0, Math.min(n - 1, Math.round(reihe.scrollLeft / (reihe.clientWidth || 1)))); };
  const springen = (k: number) => reihe.scrollTo({ left: k * reihe.clientWidth, behavior: still() ? "auto" : "smooth" });

  let blatt = $state(false), ziel = $state<string | null>(null);
  function los() {
    if (!ort) { ziel = "neu"; blatt = true; }
    else if (daten.laufend && daten.laufend.ort_id !== ort.id) { ziel = ort.id; blatt = true; }
    else waehlen(ort.id);
  }
  function waehlen(id: string) { if (!daten.laufend) app.ortWahl = id; gehe("heute"); }

  // Das Fenster ist groß und wird erst beim ersten Öffnen geladen
  let fenster: Awaited<ReturnType<typeof import("../lib/umsehen/umsehen")["umsehenIn"]>> | null = null, laedt = false;
  async function umsehen() {
    if (!ort || laedt) return;
    laedt = true;
    const o = ort, b = bilder, w = wetterVon(o, app.jetzt), m = { motiv: motivVon(o.motiv), name: o.name, lage: o.lage ?? MITTE, richtung: o.richtung ?? null, wetter: w?.art, liegt: w?.liegt, zeit: Date.now() };
    const foto = in3d(o) && b ? (zeit: number, da: (bild: HTMLCanvasElement | null) => void) => b.foto({ id: o.id, ...m, zeit }, da) : undefined;
    try {
      // Das Foto liegt meist schon bereit; länger als eine Sekunde wartet niemand darauf
      const [{ umsehenIn }] = await Promise.all([import("../lib/umsehen/umsehen"), foto && Promise.race([new Promise((da) => foto(m.zeit, da)), new Promise((da) => setTimeout(da, 1000))])]);
      if (!reihe.isConnected) return;
      fenster = umsehenIn(reihe.closest<HTMLElement>(".app")!);
      fenster.auf({ ...m, ruhig: still(), foto, ohne3d: () => melden("Dieser Browser kann keine 3D-Bilder zeigen") });
    } catch (e) { console.warn("Umsehen", e); melden("Das ging gerade nicht"); }
    finally { laedt = false; }
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (die Maus kippt nur das Bild) -->
<div class="voll" class:kommt style="--unten: {hoehe}px" onpointermove={maus}>
  <div class="drei" bind:this={flaeche} aria-hidden="true"></div>
  <div class="orte" bind:this={reihe} onscroll={blaettern} ontouchstart={() => bilder?.finger(true)} ontouchend={() => bilder?.finger(false)} ontouchcancel={() => bilder?.finger(false)}>
    {#each orte as o, k (o.id)}
      {@const w = wetterVon(o, app.jetzt)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (dafür gibt es den Knopf „Umsehen“) -->
      <section class="ok" class:an={k === stelle} aria-label={o.name} onclick={umsehen}>
        {#if in3d(o)}{@html niederschlag(steht[o.id] ? w?.art : undefined)}{:else}<Ortsbild motiv={o.motiv} name={o.name} lage={o.lage} richtung={o.richtung} wetter={w} {zeit} />{/if}
        <h2>{o.name}</h2><p>{da(o.id)}{w ? " · " + wetterText(w) : ""}</p>
      </section>
    {/each}
    <section class="ok" class:an={stelle === n - 1} aria-label="Neuer Ort">
      <Ortsbild motiv="weinberg" {zeit} /><h2>Neuer Ort</h2><p>Name und Bild</p>
    </section>
  </div>
  <div class="oben">
    <h1>Wo bist du heute?</h1>
    {#if ort}
      <button class="umk" onclick={umsehen} aria-label="Umsehen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 7.5l5 8 4.5-6 4 7 4-10" />
        <g><circle cx="3.5" cy="7.5" r="2" /><circle cx="8.5" cy="15.5" r="1.7" /><circle cx="13" cy="9.5" r="2.2" /><circle cx="17" cy="16.5" r="1.7" /><circle cx="21" cy="6.5" r="2" /></g></svg></button>
    {/if}
    {#if daten.laufend}
      <div class="karte"><Zeile text="Dein Abend läuft" unter="{ortName(daten.laufend.ort_id)} · {euro(abendSumme(daten.laufend, buchungenVon(daten.laufend.id)))}"
        tun={() => gehe("heute")} /></div>
    {:else if offen}
      <div class="karte"><Zeile text="Abend wieder öffnen" unter="{orteText(offen)} · {getraenkeText(anzahl(buchungenVon(offen.id)))} · beendet um {uhrzeit(offen.ende!)}"
        tun={() => { abendOeffnen(offen); gehe("heute"); }} /></div>
    {/if}
  </div>
</div>
<div class="unten" bind:clientHeight={hoehe}>
  {#if n > 9}
    <p class="punkte">{stelle + 1} von {n}</p>
  {:else if n > 1}
    <div class="punkte">
      {#each { length: n } as _, k (k)}<button onclick={() => springen(k)} aria-label={orte[k]?.name ?? "Neuer Ort"} aria-current={k === stelle ? "true" : undefined}></button>{/each}
    </div>
  {/if}
  <button class="haupt" onclick={los}>{knopf}</button>
  {#if !daten.laufend}<button class="ohne" onclick={() => waehlen("")}>Ohne Ort buchen</button>{/if}
  <Leiste />
</div>
<OrtBlatt bind:offen={blatt} {ziel} fertig={() => gehe("heute")} />

<style>
  .drei, .drei :global(canvas) { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ok:not(:last-child) { cursor: pointer; }
  .oben { position: absolute; inset: 0 0 auto; z-index: 1; padding: max(20px, env(safe-area-inset-top)) 22px 0; pointer-events: none; transition: opacity .45s; }
  .oben > :global(*) { pointer-events: auto; }
  .oben::before { content: ""; position: absolute; inset: 0 0 auto; height: 170px; z-index: -1; pointer-events: none;
    background: linear-gradient(rgb(0 0 0 / .55), rgb(0 0 0 / .4) 60px, transparent); }
  h1 { padding-right: 58px; font: 680 21px/1.3 var(--gross); letter-spacing: -.01em; text-shadow: 0 1px 12px rgb(0 0 0 / .4); pointer-events: none; }
  .umk { position: absolute; top: max(14px, env(safe-area-inset-top)); right: 16px; width: 48px; height: 48px; border-radius: 24px; display: grid; place-items: center;
    background: rgb(12 14 26 / .42); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .22); backdrop-filter: blur(14px); }
  .umk svg { width: 25px; height: 25px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; } .umk g { fill: currentColor; stroke: none; }
  .oben .karte { margin-top: 24px; color: #fff; background: rgb(12 14 26 / .5); backdrop-filter: blur(18px); box-shadow: inset 0 1px 0 rgb(255 255 255 / .12);
    --ink: #fff; --ink2: rgb(255 255 255 / .8); --trenn: rgb(255 255 255 / .16); }
  .unten { gap: 4px; transition: opacity .45s; } .ohne { min-height: 48px; } .haupt + :global(nav) { margin-top: 8px; }
  .punkte { display: flex; margin: 0 0 6px 2px; font-size: 15px; }
  p.punkte { padding: 4px; }
  .punkte button { width: 24px; height: 30px; display: grid; place-items: center; }
  .punkte button::before { content: ""; width: 7px; height: 7px; border-radius: 4px; background: rgb(255 255 255 / .55); transition: width .25s, background .25s; }
  .punkte [aria-current]::before { width: 18px; background: #fff; }
</style>
