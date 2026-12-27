// Das echte Wetter an einem Ort, wenn man es dort eingeschaltet hat. Hinaus geht nur die gerundete Lage. Es bleibt im
// Speicher des Fensters und wird nirgends abgelegt; ohne Netz zeigt das Bild wieder das Wetter der Jahreszeit.
import type { Lage } from "../kern/himmel";
import { WETTERDIENST } from "../kern/netz";
import type { Ort } from "../kern/typen";
import { wetterLesen, type Wetter } from "../kern/wetter";

const FRISCH = 30 * 60_000, NOCHMAL = 5 * 60_000, GILT = 3 * 3600_000;
const WERTE = "weather_code,cloud_cover,wind_speed_10m,snow_depth,temperature_2m";
const stand = $state<Record<string, { um: number; w: Wetter }>>({}), gefragt = new Map<string, number>();

export const wetterVon = (o: Ort, jetzt: number): Wetter | null => {
  const s = o.wetter && o.lage ? stand[o.lage.join()] : undefined;
  return s && jetzt - s.um < GILT ? s.w : null;
};

/** Holt höchstens alle halbe Stunde, nach einem Fehlschlag nach fünf Minuten. */
export async function wetterHolen(lage: Lage): Promise<void> {
  const k = lage.join(), t = Date.now();
  if (document.hidden || !navigator.onLine || t < (gefragt.get(k) ?? 0)) return;
  gefragt.set(k, t + NOCHMAL);
  try {
    const r = await fetch(`${WETTERDIENST}/v1/forecast?latitude=${lage[0]}&longitude=${lage[1]}&current=${WERTE}`,
      { credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(15_000) });
    const w = r.ok ? wetterLesen(await r.json()) : null;
    if (w) { stand[k] = { um: t, w }; gefragt.set(k, t + FRISCH); }
  } catch { /* kein Netz oder der Dienst antwortet nicht: Das Bild geht auch ohne */ }
}
