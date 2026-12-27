<!-- Die Strichsymbole. Sie sind nur Beiwerk; was ein Knopf tut, steht daneben oder im aria-label. -->
<script lang="ts" module>
  const BILDER = {
    glas: "M5 8h11v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM16 11h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2M5 8a3 3 0 0 1 2-5 4 4 0 0 1 7 0 2.6 2.6 0 0 1 2 5M9 12v5M12 12v5",
    blick: "M5 20v-7M12 20V5M19 20v-10",
    mehr: "M4 7h9.5M18.5 7H20M4 17h1.5M10.5 17H20M18.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M10.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0",
    plus: "M12 5v14M5 12h14", minus: "M5 12h14", ab: "M6 9l6 6 6-6", rechts: "M9 6l6 6-6 6", links: "M15 6l-6 6 6 6",
    zurueck: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6", bon: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
    haus: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", karte: "M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13",
    teilen: "M12 15V3m-4 4 4-4 4 4M7 11H5v10h14V11h-2",
    hier: "M12 3v3M12 18v3M3 12h3M18 12h3M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M13.500 12a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0",
    zu: "M7 7l10 10M17 7L7 17", runde: "M4 8h5l-.7 8H4.7zM15 8h5l-.7 8h-3.6zM9.5 4h5l-.7 8h-3.6zM3 20h18",
  };
  export type Bild = keyof typeof BILDER;
</script>

<script lang="ts">
  let { bild }: { bild: Bild } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true"><path d={BILDER[bild]} /></svg>

<style>
  svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex: none; }
</style>
