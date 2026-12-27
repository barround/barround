// Das Tablett einer angefangenen Runde. Es überlebt, dass das Handy die App zwischendurch schließt, gilt aber nur am selben
// Ort und Abend. Danach ist es weg, auch aus dem Speicher: Es können Namen darin stehen.

import { app, daten, lokal, lokalLoeschen, lokalSetzen } from "./app.svelte";
import { LEER, type Tablett } from "../kern/runde";
import { tagVon } from "../kern/zeit";

interface Stand { ort: string; tag: string; tablett: Tablett }
function lesen(): Stand | null {
  try {
    const s = JSON.parse(lokal("runde") ?? "null") as Stand | null;
    if (s && Array.isArray(s.tablett.posten) && s.tag === tagVon(Date.now())) return s;
  } catch { /* unlesbar: weg damit */ }
  lokalLoeschen("runde");
  return null;
}
let stand = $state.raw<Stand | null>(lesen());

export const tablett = (): Tablett =>
  stand && stand.ort === (daten.laufend?.ort_id ?? app.ortWahl ?? "") && stand.tag === daten.heute ? stand.tablett : LEER;

export function tablettSetzen(t: Tablett): void {
  stand = t.posten.length ? { ort: daten.laufend?.ort_id ?? app.ortWahl ?? "", tag: tagVon(Date.now()), tablett: t } : null;
  if (stand) lokalSetzen("runde", JSON.stringify(stand)); else lokalLoeschen("runde");
}
/** Was vom Vortag noch auf dem Tablett steht, ist weg. */
export const tablettAufraeumen = (): void => { if (stand && stand.tag !== tagVon(Date.now())) tablettSetzen(LEER); };
export const tablettLeeren = (): void => { if (stand) tablettSetzen(LEER); };
