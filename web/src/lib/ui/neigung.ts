// Wie das Handy gehalten wird, für das Kippen der Bilder. Als gerade gilt die Haltung der letzten Sekunden, nicht waagerecht: Im Liegen
// kippt es genauso wie im Stehen. Nichts davon wird gemerkt.

type Fragt = { requestPermission?: () => Promise<string> };
const Sensor = (typeof DeviceOrientationEvent === "undefined" ? null : DeviceOrientationEvent) as Fragt | null;
export const kannNeigen = !!Sensor && navigator.maxTouchPoints > 0;
/** Das iPhone fragt vorher, und nur nach einem Tippen. Die Funktion dafür gibt es auch in Chrome, dort ist der Sensor aber schon erlaubt. */
export const neigenFragt = typeof Sensor?.requestPermission === "function" && /^Apple/.test(navigator.vendor);
export const neigenErlauben = async (): Promise<boolean> => { try { return !Sensor?.requestPermission || (await Sensor.requestPermission()) === "granted"; } catch { return false; } };

const GANZ = 14; // Grad bis zum vollen Ausschlag
/** Meldet die Neigung von -1 bis 1 zur Seite und nach vorn. Zurück kommt das Abmelden. */
export function neigungHoeren(melde: (x: number, y: number) => void): () => void {
  let rx: number | null = null, ry = 0, um = 0;
  const hoeren = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.beta === null) return;
    // Quer gehalten tauschen die Achsen
    const quer = screen.orientation?.angle ?? 0, [x, y] = quer === 90 ? [e.beta, -e.gamma] : quer === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
    if (rx === null || Math.abs(x - rx) > 60 || Math.abs(y - ry) > 60) { rx = x; ry = y; }
    const k = 1 - Math.exp(-Math.min(200, um ? e.timeStamp - um : 0) / 4000);
    um = e.timeStamp;
    rx += (x - rx) * k; ry += (y - ry) * k;
    const auf = (z: number) => Math.max(-1, Math.min(1, z / GANZ));
    melde(auf(x - rx), auf(y - ry));
  };
  addEventListener("deviceorientation", hoeren);
  return () => removeEventListener("deviceorientation", hoeren);
}
