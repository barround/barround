<!-- Der Promilleverlauf als eine Linie mit den Getränken darunter. `jetzt` null: Der Abend ist vorbei.
     Hinter „jetzt“ ist die Linie gepunktet und endet am nächsten erwarteten Höchstwert. Nie steht da, wann man wieder bei
     0,0 ist: Das läse sich wie eine Freigabe zum Fahren. -->
<script lang="ts">
  import { promille } from "../../lib/daten/geraet.svelte";
  import { promilleText, schaetzen, wertUm } from "../../lib/kern/promille";
  import { fest } from "../../lib/kern/text";
  import type { Buchung } from "../../lib/kern/typen";
  import { ms, uhrzeit } from "../../lib/kern/zeit";

  let { buchungen, jetzt, ende = 0 }: { buchungen: Buchung[]; jetzt: number | null; ende?: number } = $props();

  // VR: Platz für den größten Punkt ganz rechts. SPUR: Mitte der Punkte, unter der Achse.
  const VB = 350, VH = 216, VL = 26, VR = 18, VO = 12, VU = 52, SPUR = VH - VU + 18, MIN = 60_000;
  const nr = $props.id();
  const radius = (n: number) => (n < 2 ? 6 : Math.min(14, 9 + n * 0.9));

  interface Punkt { x: number; r: number; alle: Buchung[]; zeit: string; liste: string[] }
  /** Was sich berühren würde, wird ein größerer Punkt mit der Anzahl darin. */
  function zuPunkten(alle: Buchung[], x: (t: number) => number): Punkt[] {
    const p = [...alle].sort((a, b) => ms(a.zeit) - ms(b.zeit)).map((b) => ({ alle: [b], x: x(ms(b.zeit)) }));
    for (let k = 0; k < p.length - 1;) {
      const a = p[k], b = p[k + 1];
      if (b.x - a.x < radius(a.alle.length) + radius(b.alle.length) + 3) {
        const l = [...a.alle, ...b.alle];
        p.splice(k, 2, { alle: l, x: l.reduce((s, y) => s + x(ms(y.zeit)), 0) / l.length });
        k = Math.max(0, k - 1);
      } else k++;
    }
    return p.map((o) => {
      const von = uhrzeit(o.alle[0].zeit), bis = uhrzeit(o.alle.at(-1)!.zeit), m = new Map<string, number>();
      for (const b of o.alle) { const s = b.name + (b.groesse ? ", " + b.groesse : ""); m.set(s, (m.get(s) ?? 0) + 1); }
      return { ...o, r: radius(o.alle.length), zeit: von === bis ? von : `${von} bis ${bis}`,
        liste: [...m].map(([s, n]) => fest(o.alle.length > 1 ? `${n} × ${s}` : s)) };
    });
  }

  const bild = $derived.by(() => {
    const s = schaetzen(buchungen, promille, jetzt ?? ende), kv = s.kurve, vorbei = jetzt === null;
    if (!kv.length) return null;
    const zeiten = buchungen.map((b) => ms(b.zeit)), t0 = Math.min(...zeiten) - 5 * MIN, letzte = Math.max(...zeiten);
    // Heute bis zum nächsten erwarteten Höchstwert, danach bis „jetzt“. Vorbei: bis zum Ende des Abends, längstens vier
    // Stunden nach dem letzten Getränk, falls jemand das Beenden vergessen hat.
    let kommt: { t: number; v: number } | null = null;
    if (jetzt !== null) for (const p of kv) if (p.t > jetzt && p.v > (kommt ? kommt.v : s.jetzt + 0.005)) kommt = p;
    const te = vorbei ? Math.max(letzte + MIN, Math.min(ende, letzte + 240 * MIN)) : kommt?.t ?? jetzt!, t1 = Math.max(te, t0 + 60 * MIN);
    const gipfel = kv.reduce((a, p) => (p.t <= te && p.v > a.v ? p : a), kv[0]);
    // Feste Achse bis mindestens 2, sonst sieht jeder Abend gleich aus
    const oben = [2, 3, 4, 5].find((x) => x >= gipfel.v * 1.05) ?? Math.ceil(gipfel.v * 1.05);
    const x = (t: number) => VL + ((t - t0) / (t1 - t0)) * (VB - VL - VR), y = (v: number) => VO + (1 - v / oben) * (VH - VO - VU);
    const stellen: number[] = [];
    for (let t = t0; t < te; t += 3 * MIN) stellen.push(t);
    stellen.push(te);
    const linie = "M" + stellen.map((t) => `${x(t).toFixed(1)},${y(wertUm(kv, t)).toFixed(1)}`).join("L");
    const abstand = [30, 60, 120, 240].map((d) => d * MIN).find((d) => x(t0 + d) - x(t0) >= 52) ?? 240 * MIN;
    // Ganze Uhrzeiten der Ortszeit, nicht der Weltzeit
    const versatz = new Date(t0).getTimezoneOffset() * MIN, uhren: number[] = [];
    for (let t = Math.ceil((t0 - versatz) / abstand) * abstand + versatz; t <= t1; t += abstand) uhren.push(t);
    const um = uhrzeit(Math.round(gipfel.t / (10 * MIN)) * 10 * MIN), spitze = promilleText(gipfel.v, s.mindestens);
    return { kv, t0, t1, x, y, oben, linie, uhren, um, spitze, mindestens: s.mindestens, flaeche: `${linie}L${x(te).toFixed(1)},${y(0)}L${x(t0).toFixed(1)},${y(0)}Z`,
      xe: x(te), xn: jetzt === null ? VB : x(jetzt), punkte: zuPunkten(buchungen, x), kommtNoch: jetzt !== null && gipfel.t > jetzt + MIN,
      ruhe: vorbei ? [spitze, gipfel.t >= te - MIN ? "beim Beenden, geschätzt" : `Spitze gegen ${um}, geschätzt`] : [promilleText(s.jetzt, s.mindestens), "jetzt, geschätzt"] };
  });

  // Ablesen: oben die Kurve, unten in der Spur springt es auf den nächsten Punkt. Mit dem Finger bleibt der Zettel
  // stehen, bis man woanders hintippt.
  let stelle = $state.raw<{ x: number; punkt: Punkt | null } | null>(null), fixiert = false;
  let svg = $state<SVGElement>(), zettel = $state<HTMLElement>(), links = $state(0);
  $effect(() => {
    if (!zettel || !stelle?.punkt) return;
    const b = zettel.parentElement!.clientWidth, w = zettel.offsetWidth;
    links = Math.max(0, Math.min(b - w, (stelle.punkt.x / VB) * b - w / 2));
  });
  function lesen(e: PointerEvent) {
    if (!bild || !svg || (e.type === "pointermove" && e.pointerType !== "mouse" && !e.buttons)) return;
    const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * VB, py = ((e.clientY - r.top) / r.height) * VH;
    const naechster = py > VH - VU ? bild.punkte.reduce((a, o) => (Math.abs(o.x - px) < Math.abs(a.x - px) ? o : a)) : null;
    const punkt = naechster && Math.abs(naechster.x - px) <= Math.max(24, naechster.r + 8) ? naechster : null;
    fixiert = !!punkt && e.pointerType !== "mouse";
    stelle = { x: punkt ? punkt.x : Math.max(VL, Math.min(bild.xe, px)), punkt };
  }
  const loslassen = (e: PointerEvent) => { if (!fixiert && !(e.type === "pointerup" && e.pointerType === "mouse")) stelle = null; };
  const daneben = (e: PointerEvent) => { if (fixiert && !svg?.contains(e.target as Node)) { fixiert = false; stelle = null; } };
  const kopf = $derived.by(() => {
    if (!bild) return ["", ""];
    if (!stelle) return bild.ruhe;
    const t = bild.t0 + ((stelle.x - VL) / (VB - VL - VR)) * (bild.t1 - bild.t0);
    return [promilleText(wertUm(bild.kv, t), bild.mindestens), `um ${uhrzeit(t)}, geschätzt`];
  });
</script>

<svelte:window onpointerdown={daneben} />

{#if bild}
  <div class="kurve">
    <div class="ablese"><b>{kopf[0]}</b><span>{kopf[1]}</span></div>
    <div class="feld">
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg bind:this={svg} viewBox="0 0 {VB} {VH}" role="group" aria-label="Promilleverlauf, {bild.ruhe.join(' ')}"
        onpointerdown={lesen} onpointermove={lesen} onpointerup={loslassen} onpointercancel={loslassen} onpointerleave={loslassen}>
        <defs>
          <clipPath id="{nr}a"><rect x="0" y="0" width={Math.max(0, bild.xn)} height={VH} /></clipPath>
          <clipPath id="{nr}b"><rect x={bild.xn} y="0" width={Math.max(0, VB - bild.xn)} height={VH} /></clipPath>
        </defs>
        {#each [0, bild.oben / 2, bild.oben] as v (v)}
          <line class="gl" x1={VL} x2={VB - VR} y1={bild.y(v)} y2={bild.y(v)} /><text x={VL - 7} y={bild.y(v) + 4.5} text-anchor="end">{String(v).replace(".", ",")}</text>
        {/each}
        {#each bild.uhren as t (t)}<text x={Math.min(bild.x(t), VB - 18)} y={VH - 5} text-anchor="middle">{uhrzeit(t)}</text>{/each}
        <g clip-path="url(#{nr}a)"><path class="fl" d={bild.flaeche} /><path class="rd" d={bild.linie} /></g>
        <g clip-path="url(#{nr}b)" class="spaeter"><path class="fl" d={bild.flaeche} /><path class="rd" d={bild.linie} /></g>
        {#if stelle || jetzt !== null}{@const xs = stelle?.x ?? bild.xn}<line class="nun" x1={xs} x2={xs} y1={VO - 6} y2={bild.y(0)} />{/if}
        {#each bild.punkte as p (p.x)}
          <g class="pk" class:ohnea={p.alle.every((b) => b.alkohol_g === 0)} class:an={stelle?.punkt === p} role="button" tabindex="0" aria-label="{p.zeit}: {p.liste.join('; ')}"
            onfocus={(e) => { if (e.currentTarget.matches(":focus-visible")) stelle = { x: p.x, punkt: p }; }} onblur={() => { if (!fixiert) stelle = null; }}>
            <circle cx={p.x} cy={SPUR} r={p.r} />{#if p.alle.length > 1}<text x={p.x} y={SPUR + 4.6} text-anchor="middle">{p.alle.length}</text>{/if}
          </g>
        {/each}
      </svg>
      {#if stelle?.punkt}
        <div class="zettel" bind:this={zettel} style:left="{links}px" style:bottom="{((VH - SPUR + stelle.punkt.r + 6) / VH) * 100}%">
          <time>{stelle.punkt.zeit}</time>{#each stelle.punkt.liste as z (z)}<div>{z}</div>{/each}</div>
      {/if}
    </div>
    {#if jetzt !== null}<p class="fakt">{bild.kommtNoch ? "Spitze kommt noch" : "Spitze"}: <b>{bild.spitze}</b> gegen {bild.um}</p>{/if}
    {#if bild.mindestens}<p>Ein Getränk ohne Angabe fehlt in der Kurve.</p>{/if}
    <p class="hinweis">Nur eine Schätzung. Nie zum Fahren verwenden.</p>
  </div>
{/if}

<style>
  .kurve { display: grid; gap: 12px; }
  .ablese { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; }
  .ablese b { font: 680 28px/1.1 var(--gross); letter-spacing: -.02em; white-space: nowrap; }
  .ablese span, .fakt { color: var(--ink2); font-size: 16px; }
  .fakt b { color: var(--ink); font-weight: 620; }
  .hinweis { color: var(--ink2); font-size: 15px; }
  .feld { position: relative; }
  svg { width: 100%; height: auto; display: block; touch-action: pan-y; cursor: crosshair; user-select: none; -webkit-user-select: none; }
  text { font-size: 13.5px; fill: var(--ink2); }
  .gl { stroke: var(--trenn); }
  .fl { fill: var(--akz); opacity: .16; }
  .rd { fill: none; stroke: var(--akz); stroke-width: 2.5; stroke-linejoin: round; }
  .spaeter .fl { opacity: .07; }
  .spaeter .rd { stroke-dasharray: 3 5; opacity: .75; }
  .nun { stroke: var(--ink); stroke-width: 1.5; }
  .pk { cursor: pointer; outline: none; }
  .pk circle { fill: var(--ink); stroke: var(--ink); stroke-width: 2; }
  .pk text { fill: var(--g1); font-weight: 680; font-size: 13px; }
  .pk.ohnea circle { fill: transparent; }
  .pk.ohnea text { fill: var(--ink); }
  .pk.an circle { fill: var(--akz); stroke: var(--akz); }
  .pk.an text { fill: var(--g1); }
  .zettel { position: absolute; z-index: 2; max-width: 86%; padding: 9px 13px; border-radius: 14px; background: var(--ink); color: var(--g1); font-size: 15px;
    font-weight: 600; line-height: 1.35; pointer-events: none; box-shadow: 0 6px 20px rgb(0 0 0 / .3); }
  .zettel time { display: block; font-weight: 450; font-size: 14px; opacity: .8; }
</style>
