// Der Blick hinauf am eigenen Ort: Man bleibt vor dem Motiv stehen und schaut in den Himmel. Das Motiv ist ein Bild, das fest vor einem steht und
// genau wie der Himmel dahinter kippt; rundherum stehen Umrisse (umrisse.ts). Dafür braucht es kein 3D, es geht mit jedem Motiv und jedem Browser.
import { cs, hx, mi, zufall } from "../bild/farben";
import { G } from "../kern/himmel";
import { RUNDUM, hoeheBei, umrisse, type Punkt, type Umrisse } from "./umrisse";

/** Kamera des Fensters: Neigung `nk`, Brennweite `f`, sichtbarer Ausschnitt in Bildpunkten der Zeichnung. */
interface Kamera { nk: number; f: number; BR: number; HO: number; OB: number }
type Farben = Record<string, string> & { L: number };
interface Mittel {
  K: Kamera; FO: number; HY: number;
  /** Wo eine Richtung neben der Blickachse im Bild liegt; null = hinter einem. */
  auge: (richtung: number, hoehe: number) => [number, number] | null;
  hoeheY: (hoehe: number) => number;
}
/** Welchen Ausschnitt das Bild des Motivs zeigt, als Zeichnung und als Foto des 3D-Modells. Das Foto reicht weiter hinauf, damit Scheinwerfer auslaufen. */
const ZEICHNUNG = { BR: 1000, HO: 844, OB: 74 };
export const FOTO = { BR: 1000, HO: 1204, OB: -286 };
const RAND = { zeichnung: 25, foto: 41 };

const winkel = (a: number, b: number) => ((((a - b + 540) % 360) + 360) % 360) - 180;
const text = (c: number[]) => c.map(Math.round).join();

export function hinaufBauen({ K, FO, HY, auge, hoeheY }: Mittel) {
  const vorn = document.createElement("div"), fall = document.createElement("canvas");
  vorn.className = "vorn"; fall.className = "fall";
  let motiv = "", foto = false, teile: Umrisse | null = null, rand = RAND.zeichnung;
  const neuerOrt = (m: string, alsFoto: boolean) => {
    if (teile && m === motiv && alsFoto === foto) return;
    motiv = m; foto = alsFoto; rand = RAND[foto ? "foto" : "zeichnung"]; teile = umrisse(m, rand);
  };

  return {
    vorn, fall,
    /** Das Motiv als Zeichnung (SVG ohne Himmel). */
    zeichnung(m: string, svg: string): void { neuerOrt(m, false); vorn.innerHTML = svg; },
    /** Das Motiv als Foto aus dem 3D-Modell. Ein älteres Bild bleibt darunter, bis das neue ganz da ist. */
    foto(m: string, bild: HTMLCanvasElement, weich: boolean): void {
      const alt = foto && m === motiv ? [...vorn.children].filter((x) => x !== bild) : [];
      neuerOrt(m, true); vorn.replaceChildren(...alt, bild);
      if (!alt.length || !weich) { vorn.replaceChildren(bild); return; }
      bild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" }).finished.then(() => alt.forEach((x) => x.remove()), () => {});
    },
    /** `neben`: wie weit der Blick rechts vom Motiv liegt. */
    stellen(breite: number, hoehe: number, neben: number, deckt: number): void {
      const b = foto ? FOTO : ZEICHNUNG, s = hoehe / K.HO, x = breite / 2, y = (HY - K.OB) * s, u = `50% ${(HY - b.OB) * s}px`;
      Object.assign(vorn.parentElement!.style, { perspective: `${K.f * s}px`, perspectiveOrigin: `${x}px ${y}px` });
      Object.assign(vorn.style, { visibility: deckt > 0 && Math.abs(neben) < 84 ? "visible" : "hidden", opacity: String(deckt), width: `${b.BR * s}px`, height: `${b.HO * s}px`, left: `${x - (b.BR / 2) * s}px`, top: `${y - (HY - b.OB) * s}px`,
        transformOrigin: u, transform: `translateZ(${K.f * s}px) rotateX(${K.nk}deg) rotateY(${neben}deg) translateZ(${-FO * s}px)` });
    },
    /** Umrisse und Boden auf die Himmelsfläche. `neben` wie oben, `nebel` = Farbe des Nebels oder null. */
    umrisse(x: CanvasRenderingContext2D, neben: number, F: Farben, hellTag: number, nebel: number[] | null): void {
      if (!teile) return;
      const { huegel, reihen, wasser } = teile, art = RUNDUM[motiv], links = 195 - K.BR / 2 - 5, unten = K.OB + K.HO + 30, y0 = hoeheY(0), e = K.f * G;
      if (y0 > unten + K.f * 0.5) return;
      const p = (w: number, h: number) => auge(winkel(w, neben), h), imBlick = (w: number, breit = 80) => Math.abs(winkel(w, neben)) < breit;
      /** Farbe `a` mit `k` Teilen `b`, dahinter so viel Nebel, wie weit es weg ist. */
      const farbe = (a: string, b: string, k: number, weit = 0) => { const c = mi(hx(a), hx(b), k); return cs(nebel ? mi(c, nebel, weit) : c); };
      const stadtboden = art === "stadt" || art === "haeuser", boden = art === "meer" || motiv === "skyline" ? F.wasser2 : art === "strand" ? F.sand : stadtboden ? F.strasse : F.bo;
      /** Von einer Linie am Himmel bis zum unteren Bildrand füllen. */
      const bis = (punkte: Punkt[], f: string | CanvasGradient) => {
        x.fillStyle = f; x.beginPath();
        let letzter: [number, number] | null = null;
        for (const [w, h] of punkte) { const q = imBlick(w, 84) && p(w, h); if (!q) continue; if (!letzter) x.moveTo(q[0], unten); x.lineTo(q[0], q[1]); letzter = q; }
        if (letzter) { x.lineTo(letzter[0], unten); x.fill(); }
      };
      const rundum = (schritt: number, h: (w: number) => number) => Array.from({ length: Math.floor(172 / schritt) + 1 }, (_, k): Punkt => { const w = neben - 86 + k * schritt; return [w, h(w)]; });

      bis(rundum(1.5, (w) => hoeheBei(huegel[0], w)), farbe(F.f, F.h, 0.12, 0.96));
      const hauch = x.createLinearGradient(0, hoeheY(7), 0, y0), dunst = text(hx(F.h));
      hauch.addColorStop(0, `rgba(${dunst},0)`); hauch.addColorStop(1, `rgba(${dunst},.5)`);
      if (!nebel) { x.fillStyle = hauch; x.fillRect(links, hoeheY(7), K.BR + 10, y0 - hoeheY(7) + 2); }
      bis(rundum(1.5, (w) => hoeheBei(huegel[1], w)), farbe(F.mt, F.h, 0.2, 0.9));

      // Der Boden hat am Motiv dessen Farbe und wird zur Seite hin dunkel
      const grund = x.createLinearGradient(195 - K.BR / 2, 0, 195 + K.BR / 2, 0), tief = K.f * Math.cos(K.nk * G) + K.f * Math.tan((9 + K.nk) * G) * Math.sin(K.nk * G);
      for (let i = 0; i <= 16; i++) {
        const w = Math.abs(winkel(Math.atan2((i / 16 - 0.5) * K.BR, tief) / G + neben, 0)), u = Math.max(0, Math.min(1, (w - (foto ? 16 : 22)) / (foto ? 20 : 26)));
        grund.addColorStop(i / 16, farbe(boden, F.v, u * u * (3 - 2 * u) * (art === "meer" ? 0.22 : 0.72), 0.35));
      }
      bis(rundum(4, () => 0), grund);
      if (art === "meer" || motiv === "skyline") for (const [f, deckt, ab] of [[F.h, 0.34, 0], [F.v, 0.16, 400]] as const) {
        x.fillStyle = f; x.globalAlpha = deckt; x.beginPath();
        for (let k = 0; k < 330; k++) {
          const w = zufall(k + ab) * 360, h = -0.5 - zufall(k + ab + 700) ** 2.2 * 34, q = imBlick(w, 75) && p(w, h);
          if (!q || q[1] > unten) continue;
          const b = e * (0.6 + zufall(k + ab + 90) * 1.2) * (0.5 - h * 0.07), d = e * (0.05 - h * 0.012);
          x.moveTo(q[0] - b, q[1]); x.quadraticCurveTo(q[0], q[1] - d, q[0] + b, q[1]); x.quadraticCurveTo(q[0], q[1] + d, q[0] - b, q[1]);
        }
        x.fill(); x.globalAlpha = 1;
      }

      const an = Math.max(0, (F.L - 0.3) / 0.7) * (nebel ? 0.6 : 1);
      reihen.forEach((o, k) => {
        const f = k ? farbe(F.v, F.n, 0.25, 0.5) : farbe(F.n, F.h, 0.1 + 0.1 * hellTag, 0.78);
        const zug = (q: Punkt[]) => { let n = 0; for (const [w, h] of q) { const s = p(w, h); if (!s) break; if (n++) x.lineTo(s[0], s[1]); else x.moveTo(s[0], s[1]); } };
        x.fillStyle = x.strokeStyle = f;
        x.beginPath(); for (const q of o.flaechen) if (imBlick(q[0][0])) zug(q); x.fill();
        x.lineWidth = (K.f / FO) * 2; x.beginPath(); for (const q of o.linien) if (imBlick(q[0][0])) zug(q); x.stroke();
        if (an > 0.02) {
          x.fillStyle = F.w; x.globalAlpha = an * (k ? 0.8 : 0.6); x.beginPath();
          for (const [w, h, b, t] of o.lichter) { const q = imBlick(w, 62) && p(w, h); if (q) x.rect(q[0] - (b * e) / 2, q[1] - (t * e) / 2, b * e, t * e); }
          x.fill(); x.globalAlpha = 1;
        }
        // Gras oder Hecke am Fuß, damit nichts auf einer geraden Linie steht; neben dem Motiv läuft sie aus
        if (wasser) return;
        const unterkante: [number, number][] = [];
        let n = 0;
        x.fillStyle = f; x.beginPath();
        for (const [w, h] of rundum(1.5, (w) => { const da = Math.max(0, Math.min(1, (Math.abs(winkel(w, 0)) - rand + 9) / 8)); return da * ((k ? -1.3 : 0.6) + (k ? 0.5 : 0.3) * Math.sin(w * 13 * G + k) + (k ? 0.3 : 0.2) * Math.sin(w * 31 * G + 2 * k)) - (1 - da) * 9; })) {
          const a = p(w, h), b = p(w, Math.min(h, k ? -3.2 : -1.4));
          if (!a || !b) continue;
          if (n++) x.lineTo(a[0], a[1]); else x.moveTo(a[0], a[1]);
          unterkante.unshift(b);
        }
        for (const q of unterkante) x.lineTo(q[0], q[1]);
        x.fill();
      });
      if (!wasser) {
        const nah = x.createLinearGradient(0, y0 + K.f * 0.03, 0, y0 + K.f * 0.6), v = text(hx(F.v));
        nah.addColorStop(0, `rgba(${v},0)`); nah.addColorStop(1, `rgba(${v},.4)`);
        x.fillStyle = nah; x.fillRect(links, y0 + K.f * 0.03, K.BR + 10, unten);
      }
    },
    /** Regen, Schnee und Nebel vor allem anderen. Die Tropfen fallen rund um einen herum: Schaut man hinauf, kommen sie auf einen zu. */
    wetter(art: "regen" | "schnee" | "nebel" | null, t: number, blick: number, farbe: number[], deckt: number): void {
      fall.style.opacity = String(art ? deckt : 0);
      if (!art) { if (fall.width > 1) fall.width = fall.height = 1; return; }
      const b = Math.round(fall.clientWidth || 390), h = Math.round(fall.clientHeight || 844), s = h / K.HO, x = fall.getContext("2d")!;
      if (fall.width !== b || fall.height !== h) { fall.width = b; fall.height = h; }
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, b, h); x.setTransform(s, 0, 0, s, ((K.BR - 390) / 2) * s, -K.OB * s);
      if (art === "nebel") {
        const v = x.createLinearGradient(0, hoeheY(30), 0, hoeheY(-12)), f = text(farbe);
        v.addColorStop(0, `rgba(${f},0)`); v.addColorStop(0.7, `rgba(${f},.42)`); v.addColorStop(1, `rgba(${f},.5)`);
        x.fillStyle = v; x.fillRect(195 - K.BR / 2 - 5, K.OB - 5, K.BR + 10, K.HO + 10);
        return;
      }
      const schnee = art === "schnee", auf = (w: number, r: number, y: number) => auge(winkel(w, blick), Math.atan2(y, r) / G);
      x.fillStyle = x.strokeStyle = `rgb(${text(farbe)})`; x.lineCap = "round";
      for (let k = 0; k < (schnee ? 230 : 210); k++) {
        const r = (schnee ? 1.2 : 1) + zufall(k + 17) * (schnee ? 9 : 8), tempo = schnee ? 0.8 + zufall(k) * 0.7 : 8 + zufall(k) * 3, H = 16;
        const y = ((((zufall(k + 27) * H - t * tempo) % H) + H) % H) - 3, w = zufall(k + 7) * 360 + (schnee ? (Math.sin(t * 0.6 + k) * 14) / r : 0), a = auf(w, r, y);
        if (!a) continue;
        if (schnee) { x.globalAlpha = 0.85; x.beginPath(); x.arc(a[0], a[1], Math.max(0.9, Math.min(4.5, (K.f * 0.02) / Math.hypot(r, y))), 0, 7); x.fill(); continue; }
        const o = auf(w, r, y + 0.42);
        if (!o) continue;
        x.globalAlpha = 0.18 + 0.32 / r; x.lineWidth = Math.max(0.8, Math.min(2, 3 / r)); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(o[0], o[1]); x.stroke();
      }
      x.globalAlpha = 1;
    },
  };
}
