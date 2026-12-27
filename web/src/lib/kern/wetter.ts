// Aus den Zahlen des Wetterdienstes wird eines der Wetter, die die Bilder kennen.

export type Wetterart = "" | "wolken" | "bedeckt" | "nebel" | "regen" | "schnee" | "gewitter" | "wind";
/** `liegt`: Am Boden liegt Schnee, auch wenn gerade keiner fällt. */
export interface Wetter { art: Wetterart; grad: number; liegt: boolean }

export const WETTERWORT: Record<Wetterart, string> = { "": "klar", wolken: "wolkig", bedeckt: "bedeckt", nebel: "Nebel", regen: "Regen", schnee: "Schnee", gewitter: "Gewitter", wind: "windig" };
export const wetterText = (w: Wetter): string => `${Math.round(w.grad) || 0}°, ${WETTERWORT[w.art]}`.replace("-", "−");

/** Wettercode nach WMO, Bewölkung in Prozent, Wind in km/h. Ab Windstärke 6 bewegt sich im Bild mehr. */
function art(code: number, wolken: number, wind: number): Wetterart {
  if (code >= 95) return "gewitter";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "schnee";
  if (code >= 51) return "regen";
  if (code === 45 || code === 48) return "nebel";
  if (wind >= 39) return "wind";
  return wolken >= 85 ? "bedeckt" : wolken >= 35 ? "wolken" : "";
}

/** Fremde Eingabe: Fehlt eine der Zahlen, die das Bild braucht, gibt es kein Wetter. */
export function wetterLesen(roh: unknown): Wetter | null {
  const c = (roh as { current?: Record<string, unknown> } | null)?.current;
  const z = (n: string) => { const x = c?.[n]; return typeof x === "number" && Number.isFinite(x) ? x : null; };
  const code = z("weather_code"), grad = z("temperature_2m");
  if (code === null || grad === null || Math.abs(grad) > 90) return null;
  return { art: art(code, z("cloud_cover") ?? 0, z("wind_speed_10m") ?? 0), grad, liegt: (z("snow_depth") ?? 0) >= 0.01 };
}
