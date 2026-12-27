// Steht vor dieser App eine Abfrage? Sie kommt nur vor dem ersten Start: Wer schon Abende auf dem Handy hat, wird nie ausgesperrt.
// Gemerkt wird nichts, nach „Los geht's“ fragt die App von selbst nicht mehr.
import { satzPasst, type Zugang } from "../kern/zugang";

const verlangt = (window as { zugang?: Zugang | null }).zugang ?? null;
export const zugang = $state({ offen: !verlangt });

/** Leer, wenn der Satz stimmt, sonst was nicht geht. */
export async function satzPruefen(satz: string): Promise<string> {
  if (!crypto.subtle) return "Das geht nur auf einer Adresse mit https.";
  if (verlangt && !(await satzPasst(satz, verlangt))) return "Das ist er nicht.";
  zugang.offen = true;
  return "";
}
