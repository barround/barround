// Die Motive der Startseite aus dem 3D-Modell. Jedes wird einmal gerechnet und danach nur noch als fertiges Bild gezeigt: Das spart Akku,
// und das eine Bild darf dafür länger dauern. Es entsteht wie ein Foto aus vielen leicht versetzten Aufnahmen: offene Blende
// (die Ferne wird weich), Sonne mit Ausdehnung (weiche Schatten), glatte Kanten. Dazu merkt sich der Zeichner, wie weit alles weg ist.
// Beim Kippen verschiebt sich das Bild danach: Nahes stärker, das Haus bleibt stehen, der Himmel läuft dagegen.
import type { Lage } from "../kern/himmel";
import { stoffeHolen } from "./stoffe";
import { innenleben } from "./umsehen";

export interface Motiv { id: string; motiv: string; name: string; lage: Lage; richtung: number | null; zeit: number; wetter?: string; liegt?: boolean }
interface Ziel { f: WebGLFramebuffer; t: WebGLTexture; z: WebGLRenderbuffer | null; b: number; h: number }
/** `farbe`: die Szene mit durchsichtigem Himmel. `fern`: der Himmel, im Alphawert die Nähe (0 = Himmel, 1 = ein Viertel der Entfernung zum Haus). */
interface Bild { schl: string; farbe: Ziel; fern: Ziel; seit: number; ton: number }
interface Platz { m: Motiv; jetzt: Bild | null; davor: Bild | null }

/** Auf langsamen Handys ist nach `GEDULD` Millisekunden Schluss, dann mit etwas weniger Weichheit. */
const AUFNAHMEN = 16, FEINE = 32, GEDULD = 1500, BLENDE = 0.1, SONNE = 1.1, RAND = 34, NAH = 4;
/** Wie weit die Kamera beim Kippen höchstens zur Seite und nach oben geht, in Metern. */
const WEG_X = 1, WEG_Y = 0.5;
const schluessel = (m: Motiv) => [m.motiv, m.lage, m.richtung, m.zeit, m.wetter, m.liegt].join("|");

/** 1/2, 1/4, 3/4, 1/8 …: füllt den Bereich von 0 bis 1 gleichmäßig, egal wann man aufhört. */
const umgekehrt = (k: number) => { let r = 0, f = 0.5; for (; k; k >>= 1, f /= 2) if (k & 1) r += f; return r; };

const FLAECHE = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const SUMME = "precision highp float;varying vec2 u;uniform sampler2D a;uniform float k;void main(){gl_FragColor=texture2D(a,u)*k;}";
const UNSCHARF = `precision highp float;varying vec2 u;uniform sampler2D a;uniform vec2 r;uniform float ab;
vec3 q(vec2 o){vec4 c=texture2D(a,u+o);return max(vec3(0.),c.rgb-ab*max(c.a,.35));}
void main(){vec3 s=q(vec2(0.))*.2;for(int i=1;i<7;i++){float f=float(i),g=.133*exp(-f*f*.055);s+=(q(r*f)+q(-r*f))*g;}gl_FragColor=vec4(s,0.);}`;
// Leuchten um helle Lampen und ein sanfter Kontrast
const ENTWICKELN = `precision highp float;varying vec2 u;uniform sampler2D a,l;uniform float k,st;uniform vec2 so,rg,bb;
void main(){vec4 c=texture2D(a,u)*k;vec3 x=c.rgb+texture2D(l,u).rgb*.55;
if(st>0.){float s=0.;vec2 d=(so-u)/40.;float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<40;i++){vec2 p=u+d*(float(i)+z);float n=length((p-so)*vec2(.46,1.));s+=(1.-texture2D(a,p).a*k)*exp(-n*n*70.)*(1.-float(i)/46.);}x+=vec3(rg,bb.x)*s*.045*st*exp(-length((u-so)*vec2(.46,1.))*2.6);}
gl_FragColor=vec4(min(x,vec3(1.)),c.a);}`;
const TIEFE = `void main(){if(wy>.5&&wp.y<-.03&&ar<.5)discard;if(ar>5.5&&ar<6.5&&laubRand()<0.)discard;gl_FragColor=vec4(0.,0.,0.,sqrt(clamp(dh/max(ti,.1)/${NAH.toFixed(1)},0.,1.)));}`;
/** Der weiche Saum einer Kante gehört zu dem, was vorn ist, sonst bliebe er beim Kippen als Geisterlinie stehen. Je unschärfer etwas ist, desto
 * breiter sein Saum; `s` = Bildpunkte Unschärfe je Einheit Nähe. */
const SAUM = `precision highp float;varying vec2 u;uniform sampler2D a;uniform vec2 g;uniform float s;
void main(){vec4 c=texture2D(a,u);float n=c.a;for(int k=0;k<4;k++){float r=k==0?1.:k==1?2.2:k==2?4.:7.;for(int i=0;i<12;i++){float w=float(i)*.5236+float(k)*.26;vec2 o=vec2(cos(w),sin(w))*r;float m=texture2D(a,(floor((u+o/g)*g)+.5)/g).a;if(m>n&&r<2.5+s*abs(m*m*${NAH.toFixed(1)}-1.))n=m;}}
gl_FragColor=vec4(c.rgb,n);}`;
/** Sucht zu jedem Bildpunkt von vorn nach hinten, was nach der Verschiebung dort zu sehen ist. Wo sich hinter dem Haus eine Lücke auftut, zieht
 * sich der Hintergrund hinein, nie das Haus. */
const KIPPEN = `precision highp float;varying vec2 u;uniform sampler2D c,f;uniform vec2 o,g,r0,r1;uniform float da,ton;
float nah(vec2 q){float a=texture2D(f,(floor(q*g)+.5)/g).a;return a*a*${NAH.toFixed(1)};}
float zu(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 p=mix(r0,r1,u),q=p+o;float w0=${NAH.toFixed(1)}+.2;if(abs(o.x)+abs(o.y)>.00004)for(int i=0;i<34;i++){float t=1.-float(i)/33.,w=${NAH.toFixed(1)}*t*t;vec2 r=p-o*(w-1.);float d=nah(r);
if(d>=w-.0005){if(d-w<(w0-w)*1.6+.02){vec2 s=p-o*(d-1.);if(abs(nah(s)-d)<.12*d+.02){q=s;break;}}}else q=r;w0=w;}else q=p;
vec4 k=texture2D(c,q);vec3 x=k.rgb+(1.-k.a)*texture2D(f,p+o).rgb;
if(ton>0.){float l=dot(x,vec3(.3,.59,.11));vec3 y=mix(x,x*x*(3.-2.*x),.24);y=mix(vec3(dot(y,vec3(.3,.59,.11))),y,1.05);y+=mix(vec3(-.008,.002,.022),vec3(.016,.004,-.016),smoothstep(.05,.6,l));vec2 v=u-.5;y*=1.-.42*pow(dot(v,v)*1.9,1.6);x=max(y,vec3(0.));}
gl_FragColor=vec4((x+(zu(gl_FragCoord.xy)-.5)/255.)*da,da);}`;

interface Rufe { ruhig: () => boolean; fertig: (id: string) => void; verloren: () => void }
let zeichner: ReturnType<typeof bauen> | null = null;
/** Hängt die Fläche in `halter`. Zeichner und Bild bleiben beim Wechseln der Seite erhalten: Das Einrichten dauert, das gibt es nur einmal je
 * Start der App. Wirft, wenn der Browser kein 3D kann. */
export function startbilderIn(halter: HTMLElement, rufe: Rufe) {
  zeichner ??= bauen();
  zeichner.zeigenIn(halter, rufe);
  return zeichner;
}

function bauen() {
  const leinwand = document.createElement("canvas");
  let { ruhig, fertig, verloren }: Rufe = { ruhig: () => true, fertig: () => {}, verloren: () => {} };
  const innen = innenleben(), M: any = innen.maler(leinwand);
  if (!M) throw new Error("kein WebGL");
  const g = M.g as WebGLRenderingContext, K = innen.K, himmelsflaeche = document.createElement("canvas");
  const teil = (fs: string) => {
    const pr = g.createProgram()!, un: Record<string, WebGLUniformLocation> = {};
    for (const [art, text] of [[g.VERTEX_SHADER, FLAECHE], [g.FRAGMENT_SHADER, fs]] as const) {
      const s = g.createShader(art)!;
      g.shaderSource(s, text); g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? "Shader");
      g.attachShader(pr, s);
    }
    g.bindAttribLocation(pr, 0, "p"); g.linkProgram(pr);
    for (let k = 0; k < g.getProgramParameter(pr, g.ACTIVE_UNIFORMS); k++) { const n = g.getActiveUniform(pr, k)!.name; un[n] = g.getUniformLocation(pr, n)!; }
    return { pr, un };
  };
  const summe = teil(SUMME), unscharf = teil(UNSCHARF), entwickeln = teil(ENTWICKELN), kippen = teil(KIPPEN), saum = teil(SAUM), tiefe = innen.tiefenprogramm(M, TIEFE);
  // Die feinen Oberflächen kommen erst, wenn ein Motiv sie braucht; fehlen sie, bleibt es beim einfachen Zeichner
  let stoffe: "" | "warten" | "da" | "ohne" = "";
  const wartet = (p: Platz | null) => !!p && innen.fein(p.m.motiv) && (stoffe === "" || stoffe === "warten");
  const holen = () => {
    if (stoffe) return;
    stoffe = "warten";
    stoffeHolen().then((s) => { if (!g.isContextLost()) { M.verfeinern(s); stoffe = "da"; } }).catch((f) => { console.warn(f); stoffe = "ohne"; }).finally(() => weiter());
  };
  const ecken = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, ecken);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  // Mit halber Genauigkeit addiert sich sauber; ohne sie wird laufend gemittelt
  const halb = g.getExtension("OES_texture_half_float"), kannHalb = !!halb && !!g.getExtension("EXT_color_buffer_half_float");

  const ziel = (b: number, h: number, { art = g.UNSIGNED_BYTE as number, tief = false } = {}): Ziel => {
    const t = g.createTexture()!, f = g.createFramebuffer()!;
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, b, h, 0, g.RGBA, art, null);
    for (const [n, w] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, art === g.UNSIGNED_BYTE || w !== g.LINEAR ? w : g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    const z = tief ? g.createRenderbuffer() : null;
    if (z) {
      g.bindRenderbuffer(g.RENDERBUFFER, z); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_STENCIL, b, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_STENCIL_ATTACHMENT, g.RENDERBUFFER, z);
    }
    return { f, t, z, b, h };
  };
  const weg = (z: Ziel) => { g.deleteTexture(z.t); g.deleteFramebuffer(z.f); if (z.z) g.deleteRenderbuffer(z.z); };
  const bildWeg = (b: Bild | null) => { if (b) { weg(b.farbe); weg(b.fern); } };
  const fuellen = (p: { pr: WebGLProgram; un: Record<string, WebGLUniformLocation> }, wohin: Ziel | null, texturen: Record<string, WebGLTexture>, zahlen: Record<string, number | number[]>) => {
    g.bindFramebuffer(g.FRAMEBUFFER, wohin?.f ?? null);
    if (wohin) g.viewport(0, 0, wohin.b, wohin.h);
    g.useProgram(p.pr);
    g.disable(g.DEPTH_TEST); g.disable(g.STENCIL_TEST);
    Object.entries(texturen).forEach(([n, t], k) => { g.activeTexture(g.TEXTURE3 + k); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(p.un[n], 3 + k); });
    for (const [n, z] of Object.entries(zahlen)) if (typeof z === "number") g.uniform1f(p.un[n], z); else g.uniform2f(p.un[n], z[0], z[1]);
    g.bindBuffer(g.ARRAY_BUFFER, ecken);
    for (let k = 1; k < 5; k++) g.disableVertexAttribArray(k);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };

  // ---------------------------------------------------------------- Rechnen (der Zeichner selbst ist ohne Typen)

  let mass = { b: 0, h: 0, q: 1 }, werk: { szene: Ziel; summe: Ziel; l1: Ziel; l2: Ziel } | null = null;
  const plaetze = new Map<string, Platz>();
  let reihenfolge: (string | null)[] = [], stelle = 0, rolle = 0, arbeit: (() => boolean) | null = null, halbfertig: Ziel | null = null;
  const abbrechen = () => { arbeit = null; if (halbfertig) { weg(halbfertig); halbfertig = null; } };

  function messen(): void {
    const b = leinwand.clientWidth, h = leinwand.clientHeight, q = Math.min(2, devicePixelRatio || 1);
    if (!b || !h || (b === mass.b && h === mass.h && q === mass.q)) return;
    mass = { b, h, q };
    leinwand.width = Math.round(b * q); leinwand.height = Math.round(h * q);
    if (werk) { Object.values(werk).forEach(weg); werk = null; }
    for (const p of plaetze.values()) { bildWeg(p.davor); p.davor = null; if (p.jetzt) p.jetzt.schl = ""; }
    abbrechen();
  }

  /** Rechnet ein Motiv, je Aufruf eine Aufnahme, damit nichts stockt. Gibt false zurück, wenn es fertig ist. */
  function rechner(p: Platz): () => boolean {
    const schl = schluessel(p.m), s = Math.max(mass.b / 390, mass.h / 844), BR = mass.b / s + 2 * RAND, HO = mass.h / s + 2 * RAND, OB = 918 - mass.h / s - RAND;
    const B = Math.round(BR * s * mass.q), H = Math.round(HO * s * mass.q);
    let vorab: Bild | null = null;
    /** Vom Negativ zum Bild: Leuchten um helle Lampen, dann fertig. */
    const abziehen = (von: Ziel, nach: Ziel, w: NonNullable<typeof werk>) => {
      fuellen(unscharf, w.l1, { a: von.t }, { r: [4 / B, 0], ab: 0.72 });
      fuellen(unscharf, w.l2, { a: w.l1.t }, { r: [0, 6 / H], ab: 0 });
      fuellen(entwickeln, nach, { a: von.t, l: w.l2.t }, { k: 1, st: strahlen, so: szene.sonne ?? [0, 0], rg: szene.glut.slice(0, 2), bb: [szene.glut[2], 0] });
    };
    const fein = stoffe === "da" && innen.fein(p.m.motiv), viele = fein ? FEINE : AUFNAHMEN, geduld = fein ? 2 * GEDULD : GEDULD;
    let strahlen = 0, n = 0, seit = 0, szene: { m: { d: number }; kam: number; licht: { o: { ri: number; hoch: number }; himmel?: number[] }; bewegen: (k: number) => void; sonne: number[] | null; glut: number[] }, fern: Ziel, ort: number[], sonne: { ri: number; hoch: number }, w: NonNullable<typeof werk>;
    return () => {
      if (n === 0) {
        seit = performance.now();
        w = werk ??= { szene: ziel(B, H, { tief: true }), summe: ziel(B, H, { art: kannHalb ? halb!.HALF_FLOAT_OES : g.UNSIGNED_BYTE }), l1: ziel(B >> 2, H >> 2), l2: ziel(B >> 2, H >> 2) };
        szene = innen.einrichten(p.m, M, [BR, HO, OB], fein);
        strahlen = fein && szene.sonne && szene.licht.o.hoch < 24 && !["regen", "gewitter", "schnee", "bedeckt", "nebel"].includes(p.m.wetter ?? "") ? 1 : 0;
        ort = K.ort; sonne = szene.licht.o;
        himmelsflaeche.width = B; himmelsflaeche.height = H;
        innen.himmel(himmelsflaeche);
        // Himmel und Nähe teilen sich eine Fläche: erst die Farben, dann nur der Alphawert
        const t = ziel(B, H);
        g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, himmelsflaeche);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        const roh = ziel(B, H, { tief: true });
        g.disable(g.BLEND);
        fuellen(summe, roh, { a: t.t }, { k: 1 });
        innen.tiefeMalen(M, tiefe, szene.kam, roh, szene.m.d);
        halbfertig = fern = ziel(B, H);
        fuellen(saum, fern, { a: roh.t }, { g: [B, H], s: (K.f * BLENDE * s * mass.q) / szene.m.d });
        weg(t); weg(roh);
        g.bindFramebuffer(g.FRAMEBUFFER, w.summe.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      }
      // Punkte auf einer Sonnenblumenspirale füllen die Blende gleichmäßig
      const r = Math.sqrt((n + 0.5) / viele), a = n * 2.39996, x = Math.cos(a) * r, y = Math.sin(a) * r, k = (szene.kam * Math.PI) / 180, ax = x * BLENDE, ay = y * BLENDE;
      K.ort = [ort[0] + Math.cos(k) * ax, ort[1] + ay, ort[2] + Math.sin(k) * ax];
      K.sx = (2 * K.f * ax) / BR / szene.m.d + ((((n * 0.7549) % 1) - 0.5) * 2) / B;
      K.sy = (2 * K.f * ay) / HO / szene.m.d + ((((n * 0.5698) % 1) - 0.5) * 2) / H;
      szene.licht.o = { ri: sonne.ri + y * SONNE, hoch: sonne.hoch + x * SONNE };
      // Jede Aufnahme bekommt ihr Himmelslicht aus einer anderen Richtung; zusammen ergibt das die Verschattung in Nischen und unter Kanten
      const oben = 0.1 + 0.9 * umgekehrt(n + 1), seite = Math.sqrt(1 - oben * oben);
      szene.licht.himmel = [Math.cos(n * 2.39996) * seite, oben, Math.sin(n * 2.39996) * seite];
      if (n) szene.bewegen(Math.floor(umgekehrt(n) * 8));
      M.lichtNeu();
      M.bild(szene.kam, szene.m, 3, w.szene);
      n++;
      g.enable(g.BLEND);
      if (kannHalb) g.blendFunc(g.ONE, g.ONE); else { g.blendColor(0, 0, 0, 1 / n); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); }
      fuellen(summe, w.summe, { a: w.szene.t }, { k: 1 });
      g.disable(g.BLEND);
      // Beim ersten Mal steht schon die erste Aufnahme da, sie wird danach nur noch weicher
      if (n === 1 && !p.jetzt) {
        p.jetzt = { schl: "", farbe: ziel(B, H), fern, seit: performance.now(), ton: fein ? 1 : 0 };
        halbfertig = null; vorab = p.jetzt;
        abziehen(w.szene, p.jetzt.farbe, w);
        fertig(p.m.id);
        return true;
      }
      if (n < viele && (n < 4 || performance.now() - seit < geduld)) return true;
      K.ort = ort; K.sx = K.sy = 0; szene.licht.o = sonne;
      const farbe = vorab?.farbe ?? ziel(B, H);
      fuellen(summe, w.szene, { a: w.summe.t }, { k: kannHalb ? 1 / n : 1 });
      abziehen(w.szene, farbe, w);
      if (vorab) { vorab.schl = schl; return false; }
      bildWeg(p.davor);
      p.davor = p.jetzt; p.jetzt = { schl, farbe, fern, seit: performance.now(), ton: fein ? 1 : 0 };
      halbfertig = null;
      fertig(p.m.id);
      return false;
    };
  }
  /** Erst der Ort, den man sieht, dann seine Nachbarn; weiter weg liegt nichts im Speicher. */
  function naechste(): Platz | null {
    for (const d of [0, 1, -1]) { const id = reihenfolge[stelle + d], p = id ? plaetze.get(id) : null; if (p && p.jetzt?.schl !== schluessel(p.m)) return p; }
    return null;
  }

  // ---------------------------------------------------------------- Zeigen

  let lauf = 0, an = false, kx = 0, ky = 0, zx = 0, zy = 0;
  const sanft = (t: number) => 1 - (1 - t) ** 3;
  function zeigen(t: number): boolean {
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, leinwand.width, leinwand.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const s = Math.max(mass.b / 390, mass.h / 844), BR = mass.b / s + 2 * RAND, HO = mass.h / s + 2 * RAND, still = ruhig();
    let regt = false;
    reihenfolge.forEach((id, k) => {
      const p = id && plaetze.get(id), dx = k - rolle;
      if (!p || !p.jetzt || Math.abs(dx) >= 1) return;
      g.viewport(Math.round(dx * leinwand.width), 0, leinwand.width, leinwand.height);
      for (const b of [p.davor, p.jetzt]) {
        if (!b) continue;
        const alt = (t - b.seit) / 1000, da = still || b === p.davor ? 1 : Math.min(1, Math.max(0, alt / 0.7)), herein = still || p.davor ? 0 : 1 - sanft(Math.min(1, Math.max(0, alt / 2.6)));
        if (da < 1 || herein > 0) regt = true;
        const mx = Math.max(-1, Math.min(1, (still ? 0 : kx - dx * 0.9) - herein * 0.9)), f = K.f / 29;
        fuellen(kippen, null, { c: b.farbe.t, f: b.fern.t }, { o: [(mx * WEG_X * f) / BR, ((still ? 0 : ky) * WEG_Y * f) / HO], g: [b.farbe.b, b.farbe.h], r0: [RAND / BR, RAND / HO], r1: [1 - RAND / BR, 1 - RAND / HO], da, ton: b.ton });
      }
      if (p.davor && t - p.jetzt.seit > 750) { bildWeg(p.davor); p.davor = null; }
    });
    g.disable(g.BLEND);
    return regt;
  }
  function schritt(t: number): void {
    lauf = 0;
    if (!an || document.hidden || g.isContextLost()) return;
    messen();
    if (!mass.b) return;
    const p = arbeit ? null : naechste();
    if (wartet(p)) holen(); else if (p) arbeit = rechner(p);
    if (arbeit && !arbeit()) arbeit = null;
    kx += (zx - kx) * 0.16; ky += (zy - ky) * 0.16;
    const regt = zeigen(t) || Math.abs(zx - kx) + Math.abs(zy - ky) > 0.004;
    const offen = naechste();
    if (regt || arbeit || (offen && !wartet(offen))) weiter();
  }
  const weiter = () => { if (!lauf && an) lauf = requestAnimationFrame(schritt); };
  const groesse = new ResizeObserver(weiter);
  groesse.observe(leinwand);
  document.addEventListener("visibilitychange", weiter);
  // Nimmt das Handy den Speicher weg, zeigt die Seite das flache Bild; beim nächsten Öffnen beginnt alles neu
  leinwand.addEventListener("webglcontextlost", () => { zeichner = null; groesse.disconnect(); document.removeEventListener("visibilitychange", weiter); if (an) verloren(); });
  const nurNoch = (ids: Set<string | null>) => { for (const [id, p] of plaetze) if (!ids.has(id)) { bildWeg(p.jetzt); bildWeg(p.davor); plaetze.delete(id); abbrechen(); } };

  return {
    setzen(liste: (Motiv | null)[], wo: number): void {
      stelle = wo;
      reihenfolge = liste.map((m) => m?.id ?? null);
      for (const m of liste) if (m) { const p = plaetze.get(m.id); if (p) p.m = m; else plaetze.set(m.id, { m, jetzt: null, davor: null }); }
      nurNoch(new Set(reihenfolge.slice(Math.max(0, wo - 1), wo + 2)));
      for (const [id, p] of plaetze) if (p.jetzt) fertig(id);
      weiter();
    },
    /** Wo die Reihe steht, in Orten: 0,5 ist halb zwischen dem ersten und dem zweiten. */
    rollen(x: number): void { rolle = x; weiter(); },
    /** Neigung von -1 bis 1. Winziges Zittern der Hand löst kein neues Bild aus. */
    neigen(x: number, y: number): void { if (Math.abs(x - zx) + Math.abs(y - zy) > 0.012) { zx = x; zy = y; weiter(); } },
    zeigenIn(halter: HTMLElement, rufe: Rufe): void { ({ ruhig, fertig, verloren } = rufe); halter.append(leinwand); an = true; weiter(); },
    /** Die Seite geht zu: anhalten und nur das Bild behalten, das zuletzt zu sehen war. */
    zu(): void {
      an = false; cancelAnimationFrame(lauf); lauf = 0;
      abbrechen();
      nurNoch(new Set([reihenfolge[stelle] ?? null]));
      if (werk) { Object.values(werk).forEach(weg); werk = null; }
      leinwand.remove();
    },
  };
}
