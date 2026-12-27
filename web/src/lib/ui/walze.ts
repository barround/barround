// Walze: Die Ziffern laufen schnell los, werden langsam und rasten von links nach rechts ein, erst die Euro, dann die
// Cent. Buchen rollt nach oben, Zurücknehmen nach unten. Am Ende kippt die Ziffer eine Spur zu weit und fällt in die
// Raste zurück. Im Text steht immer nur der richtige Betrag, gezeichnet wird über ::before.

/** Zugleich die Laufzeit des Randlichts in Kachel.svelte (.64s). */
const DAUER = 640, KIPP = 60, RASTE = 0.86, ZUWEIT = 0.09;

const lauf = (u: number, schritte: number): number => u >= 1 ? schritte
  : u < RASTE ? (schritte + ZUWEIT) * (1 - (1 - u / RASTE) ** 3)
  : schritte + ZUWEIT * (1 - ((u - RASTE) / (1 - RASTE)) ** 2);

/** Die Summe in festen Feldern: vier vor dem Komma, zwei dahinter. Ohne Tausenderpunkt, der bräuchte sonst ein Feld. */
export function stellen(cent: number): [string, string] {
  const [a, b] = (cent / 100).toFixed(2).split(".");
  return [a.padStart(4), b];
}

interface Rolle { feld: Element; stelle: string; auf: 1 | -1; von: number; schritte: number; bilder: HTMLElement[]; leerVorher: boolean; leerNachher: boolean; dauer: number }

let bild = 0;
let stand: Record<string, number> = {};      // wo jede Ziffer gerade steht, falls der nächste Tipp mitten hinein kommt

export function walze(kachel: HTMLElement, alt: number, neu: number, anzahlAlt: number, anzahlNeu: number): void {
  cancelAnimationFrame(bild);
  kachel.querySelectorAll(".wz i").forEach((f) => f.remove());
  const lief = stand;
  stand = {};

  const reihe = (wo: Element, x: string, y: string, auf: 1 | -1, mindestens: number, art: string): Rolle[] => {
    const n = y.length, vorher = x.padStart(n).slice(-n);
    return [...wo.querySelectorAll(".wz")].flatMap((feld, k) => {
      const a = vorher[k].trim(), z = y[k].trim(), stelle = art + (n - k);
      if (!a && !z && lief[stelle] == null) return [];
      const von = lief[stelle] ?? +a;
      let schritte = (((+z - von) * auf) % 10 + 10) % 10;
      if (schritte < mindestens) schritte += 10;
      if (!schritte && a) return [];
      feld.classList.add("an");
      const bilder = Array.from({ length: 3 }, () => { const e = document.createElement("i"); e.ariaHidden = "true"; feld.append(e); return e; });
      return [{ feld, stelle, auf, von, schritte, bilder, leerVorher: !a && lief[stelle] == null, leerNachher: !z, dauer: 0 }];
    });
  };
  const geld = alt === neu ? [] : reihe(kachel.querySelector(".summe")!, stellen(alt).join(""), stellen(neu).join(""), neu > alt ? 1 : -1, 4, "g");
  geld.forEach((o, i) => { o.dauer = DAUER * (0.62 + 0.38 * (geld.length > 1 ? i / (geld.length - 1) : 1)); });
  // Die Anzahl kippt nur einen Schritt weiter und rastet mit der ersten Euro-Ziffer ein
  const zahl = anzahlAlt === anzahlNeu ? [] : reihe(kachel.querySelector(".zahl")!, String(anzahlAlt), String(anzahlNeu), anzahlNeu > anzahlAlt ? 1 : -1, 0, "n");
  zahl.forEach((o) => { o.dauer = DAUER * 0.62; });
  const rollen = [...zahl, ...geld];
  if (!rollen.length) return;

  kachel.classList.add("rollt");
  const start = performance.now();
  const zeichnen = (jetzt: number) => {
    if (!kachel.isConnected) return;
    const zeit = Math.max(0, jetzt - start);
    if (zeit >= DAUER) {
      stand = {};
      kachel.classList.remove("rollt");
      for (const o of rollen) { o.feld.classList.remove("an"); o.bilder.forEach((f) => f.remove()); }
      return;
    }
    stand = {};
    for (const o of rollen) {
      const ort = o.von + o.auf * lauf(zeit / o.dauer, o.schritte), mitte = Math.round(ort);
      stand[o.stelle] = ort;
      o.bilder.forEach((f, j) => {
        const nr = mitte + j - 1, abstand = nr - ort, gelaufen = (nr - o.von) * o.auf;
        f.dataset.z = (o.leerVorher && gelaufen < 0.5) || (o.leerNachher && gelaufen > o.schritte - 0.5) ? "" : String((nr % 10 + 10) % 10);
        f.style.opacity = String(Math.max(0, 1 - Math.abs(abstand) ** 1.6));
        f.style.transform = `translateX(-50%) translateZ(-.88em) rotateX(${(-abstand * KIPP).toFixed(2)}deg) translateZ(.88em)`;
      });
    }
    bild = requestAnimationFrame(zeichnen);
  };
  zeichnen(start);
}
