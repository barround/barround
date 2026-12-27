<!-- Das gezeichnete Bild eines Orts. `steht`: ohne Bewegung, für die Auswahl. Im Bild steht nichts Eingegebenes, darum darf es
     als fertiges SVG hinein. -->
<script lang="ts">
  import { ortsBild } from "../bild/zeichnen";
  import type { Lage } from "../kern/himmel";
  import type { Wetter } from "../kern/wetter";
  let { motiv, name = "", lage, richtung = null, wetter, zeit, steht = false }:
    { motiv?: string; name?: string; lage?: Lage; richtung?: number | null; wetter?: Wetter | null; zeit: number; steht?: boolean } = $props();
</script>

{@html ortsBild({ motiv, name, lage, richtung, wetter: wetter?.art, liegt: wetter?.liegt }, zeit, steht)}
