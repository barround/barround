<!-- Der erste Start. Bis „Los geht's“ speichert die App nichts. Auf dem iPhone kommt im Browser zuerst der Weg auf den
     Home-Bildschirm: Dort hat die App einen eigenen Speicher, und was man vorher bucht, fehlt dort. -->
<script lang="ts" module>
  // Ein iPad gibt sich als Mac aus, hat aber einen Bildschirm zum Antippen
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const geraet = /iPhone|iPod/.test(navigator.userAgent) ? "iPhone" : "iPad";
  const imBrowser = !(navigator as { standalone?: boolean }).standalone && !matchMedia("(display-mode: standalone)").matches;
</script>

<script lang="ts">
  import { losGehts } from "../lib/daten/app.svelte";
  import Einlesen from "../lib/ui/Einlesen.svelte";
  import Ortsbild from "../lib/ui/Ortsbild.svelte";
  import Symbol from "../lib/ui/Symbol.svelte";
  import { gehe } from "../lib/weg.svelte";
  const zeit = Date.now();
  let fehler = $state(""), hoehe = $state(90), erstHome = $state(apple && imBrowser), einlesen = $state<Einlesen>();
  async function los() {
    if (await losGehts()) gehe("heute");
    else fehler = "Auf diesem Handy lässt sich hier nichts speichern. In einem privaten Fenster geht es nicht.";
  }
</script>

{#if erstHome}
  <div class="in kurz">
    <h2 class="t">Zuerst auf den Home-Bildschirm</h2>
    <p class="zust">Im Browser kann das {geraet} deine Abende wieder löschen. Auf dem Home-Bildschirm beginnt die App leer, darum am besten gleich.</p>
    <div class="karte schritte">
      <div class="fz"><i>1</i><span>Teilen antippen<small>Manchmal erst unter ···</small></span><Symbol bild="teilen" /></div>
      <div class="fz"><i>2</i><span>Zum Home-Bildschirm</span></div>
      <div class="fz"><i>3</i><span>Dort öffnen</span></div>
    </div>
  </div>
  <div class="unten"><button class="neben" onclick={() => (erstHome = false)}>Trotzdem hier weiter</button></div>
{:else}
  <div class="voll kommt" style="--unten: {hoehe + 10}px">
    <div class="orte"><section class="ok an">
      <Ortsbild motiv="biergarten" {zeit} />
      <h2>Dein Deckel</h2>
      <p>Ohne Konto. Alles bleibt auf diesem Handy.</p>
      <p class="fehl" role="alert">{fehler}</p>
    </section></div>
  </div>
  <div class="unten" bind:clientHeight={hoehe}>
    <button class="haupt" onclick={los}>Los geht’s</button>
    <button class="ohne" onclick={() => einlesen?.auswaehlen()}>Sicherung einlesen</button>
  </div>
  <Einlesen bind:this={einlesen} fertig={() => gehe("heute")} />
{/if}

<style>
  .voll .fehl { color: #fff; }
  .schritte { margin-top: 18px; }
  .schritte .fz { justify-content: flex-start; gap: 14px; }
  .schritte span { flex: 1; }
  .schritte i { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-weight: 680;
    background: linear-gradient(180deg, var(--k1), var(--k2)); color: var(--kink); }
  .schritte :global(svg) { color: var(--ink2); }
</style>
