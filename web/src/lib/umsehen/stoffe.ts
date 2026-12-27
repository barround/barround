// Die fertig gerechneten Oberflächen (werkzeug/stoffe.js): sechzehn Kacheln in einem Bild, je einmal Farbe, Höhe und Rauheit. Sie werden erst geholt, wenn ein
// Startbild sie braucht, und liegen wie alles andere schon auf dem Handy.
import farbe from "./stoffe-farbe.webp";
import hoehe from "./stoffe-hoehe.webp";
import rauheit from "./stoffe-rauheit.webp";

const holen = (adresse: string) => new Promise<HTMLImageElement>((ja, nein) => {
  const b = new Image();
  b.onload = () => ja(b); b.onerror = () => nein(new Error("Oberfläche fehlt"));
  b.src = adresse;
});
export const stoffeHolen = () => Promise.all([farbe, hoehe, rauheit].map(holen));
