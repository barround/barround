// Die Motive der Startseite aus dem 3D-Modell. Jedes wird einmal gerechnet und danach nur noch als fertiges Bild gezeigt: Das spart Akku,
// und das eine Bild darf dafür länger dauern. Es entsteht wie ein Foto aus vielen leicht versetzten Aufnahmen: offene Blende
// (die Ferne wird weich), Sonne mit Ausdehnung (weiche Schatten), glatte Kanten. Dazu merkt sich der Zeichner, wie weit alles weg ist,
// und legt das Bild in Lagen ab: Boden mit fernen Bergen, hinter dem Haus, das Haus, davor, und Licht in der Luft.
// Beim Kippen verschiebt sich das Bild danach: Nahes stärker, das Haus bleibt stehen, der Himmel läuft dagegen.
// Für „Umsehen“ macht er außerdem ein breites Foto ohne Himmel (hinauf.ts).
import type { Lage } from "../kern/himmel";
import { FOTO } from "./hinauf";
import { stoffeHolen } from "./stoffe";
import { RUNDUM } from "./umrisse";
import { innenleben } from "./umsehen";

export interface Motiv { id: string; motiv: string; name: string; lage: Lage; richtung: number | null; zeit: number; wetter?: string; liegt?: boolean }
interface Ziel { f: WebGLFramebuffer; t: WebGLTexture; z: WebGLRenderbuffer | null; b: number; h: number }
/** `lagen`: Boden, hinter und neben dem Haus, das Haus, davor; jede mit durchsichtigem Rest. So ist hinter allem etwas da, wenn sich beim Kippen eine Lücke
 * auftut. `himmel`: der Himmel, im Alphawert die Nähe des Bodens. `nah`: die Nähe der drei oberen Lagen in Rot, Grün und Blau, 0 heißt leer. `grob`: das
 * Größte daraus je Feld von 8 Punkten, damit die Suche auch dünne Äste trifft, im Alphawert die Nähe von Licht
 * in der Luft. `licht`: Lichtschein, Strahlen und Dunst für sich, in halber Größe: Sie sind weich und haben keine Kante, der man folgen könnte. */
interface Bild { schl: string; lagen: Ziel[]; himmel: Ziel; nah: Ziel; grob: Ziel; licht: Ziel; seit: number; ton: number; luecke: number }
interface Platz { m: Motiv; jetzt: Bild | null; davor: Bild | null }

/** Auf langsamen Handys ist nach `GEDULD` Millisekunden Schluss, dann mit etwas weniger Weichheit. Dauert eine Aufnahme länger als `LANGSAM`, bleibt es bei
 * wenigen mit weniger Bildpunkten, und die Nachbarorte kommen erst beim Hinblättern dran. */
const LANGSAM = 400, AUFNAHMEN = 16, FEINE = 32, GEDULD = 1500, BLENDE = 0.055, SONNE = 1.1, RAND = 34, NAH = 4;
/** Nähe = Entfernung zum Haus durch Entfernung zum Ding. In welchem Bereich sie je Lage gespeichert wird. */
const GRENZEN = [[0, 1.4], [0.6, 1.5], [0.6, 4]];
/** Wie weit die Kamera beim Kippen höchstens zur Seite und nach oben geht, in Metern. */
const WEG_X = 0.8, WEG_Y = 0.45;
const schluessel = (m: Motiv) => [m.motiv, m.lage, m.richtung, m.zeit, m.wetter, m.liegt].join("|");

/** 1/2, 1/4, 3/4, 1/8 …: füllt den Bereich von 0 bis 1 gleichmäßig, egal wann man aufhört. */
const umgekehrt = (k: number) => { let r = 0, f = 0.5; for (; k; k >>= 1, f /= 2) if (k & 1) r += f; return r; };

/** Die Farbstimmung der feinen Motive: etwas Kontrast, kühle Schatten, warme Lichter. */
const STIMMUNG = "float l=dot(y,vec3(.3,.59,.11));y=mix(y,y*y*(3.-2.*y),.24);y=mix(vec3(dot(y,vec3(.3,.59,.11))),y,1.05);y+=mix(vec3(-.008,.002,.022),vec3(.016,.004,-.016),smoothstep(.05,.6,l));";
const FLAECHE = "attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const SUMME = "precision highp float;varying vec2 u;uniform sampler2D a;uniform float k;void main(){gl_FragColor=texture2D(a,u)*k;}";
const UNSCHARF = `precision highp float;varying vec2 u;uniform sampler2D a;uniform vec2 r;uniform float ab;
vec3 q(vec2 o){vec4 c=texture2D(a,u+o);return max(vec3(0.),c.rgb-ab*max(c.a,.35));}
void main(){vec3 s=q(vec2(0.))*.2;for(int i=1;i<7;i++){float f=float(i),g=.133*exp(-f*f*.055);s+=(q(r*f)+q(-r*f))*g;}gl_FragColor=vec4(s,0.);}`;
// Leuchten um helle Lampen und ein sanfter Kontrast
const ENTWICKELN = `precision highp float;varying vec2 u;uniform sampler2D a,l,w;uniform float k,st,voll;uniform vec2 so,rg,bb;
void main(){vec4 c=texture2D(a,u)*k;vec3 x=texture2D(l,u).rgb*.55;
if(st>0.){float s=0.;vec2 d=(so-u)/40.;float z=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<40;i++){vec2 p=u+d*(float(i)+z);float n=length((p-so)*vec2(.46,1.));s+=(1.-texture2D(w,p).a)*exp(-n*n*70.)*(1.-float(i)/46.);}x+=vec3(rg,bb.x)*s*.045*st*exp(-length((u-so)*vec2(.46,1.))*2.6);}
gl_FragColor=vec4(min(c.rgb+x*max(voll,c.a),vec3(1.)),c.a);}`;
// Das Foto für „Umsehen“, auf dem Kopf und mit reinen Farben, wie die Zeichenfläche es haben will. Zur Seite wird das Motiv zum Umriss wie seine Nachbarn
// (`rgb` und wie stark), oben läuft Licht weich aus
const ABZUG = `precision highp float;varying vec2 u;uniform sampler2D a,l;uniform float k,ton;uniform vec2 rg,bd;
void main(){vec2 p=vec2(u.x,1.-u.y);vec4 c=texture2D(a,p)*k;c.rgb+=texture2D(l,p).rgb*.55*c.a;vec3 y=c.a>0.?min(c.rgb/c.a,vec3(1.)):vec3(0.);if(ton>0.){${STIMMUNG}y=max(y,vec3(0.));}
float x=min(u.x,1.-u.x);y=mix(y,vec3(rg,bd.x),bd.y*(1.-smoothstep(.05,.25,x)));gl_FragColor=vec4(y,c.a*smoothstep(0.,bd.y>0.?.045:.22,x)*smoothstep(0.,.24,u.y));}`;
// Alle Lagen übereinander, so wie sie ohne Kippen zu sehen sind
const STAPEL = `precision highp float;varying vec2 u;uniform sampler2D a,b,c,d,e;uniform float k;
void main(){vec4 x=texture2D(d,u)*k;x+=(1.-x.a)*texture2D(c,u)*k;x+=(1.-x.a)*texture2D(b,u)*k;x+=(1.-x.a)*texture2D(a,u)*k;vec4 l=texture2D(e,u)*k;gl_FragColor=l+(1.-l.a)*x;}`;
// Wasser geht beim Kippen nicht mit: Sonst liefe die Spiegelung von dem weg, was sich darin spiegelt
const TIEFE = `uniform vec2 gr;void main(){if(fort()||wy>.5&&wp.y<-.03&&ar<.5)discard;if(ar>5.5&&ar<6.5&&laubRand()<0.)discard;if(ar>1.5&&ar<2.5&&dot(uv,uv)>1.1)discard;
float n=dh/max(ti,.1);if(ar>3.5&&ar<4.5)n=min(n,1.);if(eb<-2.5){float w=ar<2.5?max(0.,1.1-dot(uv,uv)):.5;gl_FragColor=vec4(sqrt(clamp(n/${NAH.toFixed(1)},0.,1.))*w,0.,0.,w);return;}gl_FragColor=vec4(eb<-.5?sqrt(clamp(n/${NAH.toFixed(1)},0.,1.)):clamp((n-gr.x)/(gr.y-gr.x),.004,1.));}`;
const VEK = (k: number) => `vec3(${GRENZEN.map((x) => x[k].toFixed(2)).join()})`;
/** Der weiche Saum einer Kante gehört zu dem, was vorn ist, sonst bliebe er beim Kippen als Geisterlinie stehen. Je unschärfer etwas ist, desto
 * breiter sein Saum; `s` = Bildpunkte Unschärfe je Einheit Nähe, `fs` = Entfernung der Schärfe durch Entfernung zum Haus. */
const SAUM = `precision highp float;varying vec2 u;uniform sampler2D a;uniform vec2 g;uniform float s,fs;
void main(){vec3 n=texture2D(a,u).rgb;for(int k=0;k<4;k++){float r=k==0?1.:k==1?2.2:k==2?4.:7.;for(int i=0;i<12;i++){float w=float(i)*.5236+float(k)*.26;vec2 o=vec2(cos(w),sin(w))*r;vec3 m=texture2D(a,(floor((u+o/g)*g)+.5)/g).rgb;
vec3 weit=2.3+s*abs((${VEK(0)}+m*(${VEK(1)}-${VEK(0)}))*fs-1.);n=max(n,m*step(vec3(r),weit));}}gl_FragColor=vec4(n,1.);}`;
const GROB = `precision highp float;varying vec2 u;uniform sampler2D a,l;uniform vec2 g,kl;
void main(){vec3 n=vec3(0.);for(int i=0;i<12;i++)for(int k=0;k<12;k++)n=max(n,texture2D(a,(floor(u*g+vec2(float(i),float(k))*2.-11.)+.5)/g).rgb);
vec2 s=vec2(0.);for(int i=0;i<9;i++)for(int k=0;k<9;k++){vec2 v=vec2(float(i),float(k))-4.;s+=texture2D(l,u+v/kl).ra*exp(-dot(v,v)*.5);}gl_FragColor=vec4(n,s.y>0.?s.x/s.y:0.);}`;
/** Sucht zu jedem Bildpunkt, was nach der Verschiebung dort zu sehen ist: in jeder Lage für sich, von vorn nach hinten. Findet eine Lage nichts, scheint die
 * nächste durch. Nur wo eine Lage knapp hinter sich selbst liegt, zieht sich das Hintere in die Lücke: Neben einem Kamin gehört Dach hin und nicht der Himmel. */
const KIPPEN = `precision highp float;varying vec2 u;uniform sampler2D c0,c1,c2,c3,h,nah,grob,licht;uniform vec2 o,g,r0,r1;uniform float da,ton,lu;
float zu(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float an(vec2 q,vec3 m,vec2 b){float v=dot(texture2D(nah,(floor(q*g)+.5)/g).rgb,m);return v>0.?b.x+v*(b.y-b.x):0.;}
vec4 lage(sampler2D c,vec2 p,vec3 m,vec2 b,float weg){if(weg<.3)return texture2D(c,p);
float zahl=floor(clamp(weg*(b.y-b.x)/6.,3.,35.)),eps=max((b.y-b.x)*.006,1.2/weg),best=0.,dv=0.;vec2 q=p,vor=p,fuell=p;bool davor=false,luecke=false;
for(int i=0;i<36;i++){float f=float(i)/zahl;if(f>1.001)break;float w=mix(b.y,b.x,f);if(best>=w)break;
vec2 r=p-o*(w-1.);float D=dot(texture2D(grob,r).rgb,m);if(D<=0.){davor=false;continue;}D=b.x+D*(b.y-b.x);
float d=an(r,m,b);if(d>0.){float e=an(p-o*(d-1.),m,b);if(e>0.){vec2 s=p-o*(e-1.);float z=an(s,m,b);if(z>best&&abs(z-e)<eps){best=z;q=s;}}
if(d<w){vor=r;dv=d;davor=true;}else{if(davor&&!luecke&&d-dv<(m.y>.5?lu:.4)*d){luecke=true;fuell=vor;}davor=false;}}else davor=false;
vec2 s=p-o*(D-1.);if(D>best&&abs(an(s,m,b)-D)<eps){best=D;q=s;}}
if(best<=0.){if(!luecke)return vec4(0.);q=fuell;}return texture2D(c,q);}
float schein(vec2 q){vec2 k=ceil(g/8.),x=q*k-.5,f=fract(x),e=vec2(1.,0.);x=floor(x)+.5;
vec4 a=vec4(texture2D(grob,x/k).a,texture2D(grob,(x+e)/k).a,texture2D(grob,(x+e.yx)/k).a,texture2D(grob,(x+1.)/k).a),w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y)*step(.001,a);float s=dot(w,vec4(1.));return s>0.?dot(a,w)/s:0.;}
void main(){vec2 p=mix(r0,r1,u),q=p+o;float weg=length(o*g);
vec4 x=lage(c3,p,vec3(0.,0.,1.),vec2(${GRENZEN[2].map((x) => x.toFixed(2)).join()}),weg);
if(x.a<.996)x+=(1.-x.a)*lage(c2,p,vec3(0.,1.,0.),vec2(${GRENZEN[1].map((x) => x.toFixed(2)).join()}),weg);
if(x.a<.996)x+=(1.-x.a)*lage(c1,p,vec3(1.,0.,0.),vec2(${GRENZEN[0].map((x) => x.toFixed(2)).join()}),weg);
if(x.a<.996){for(int i=0;i<7;i++){float a=texture2D(h,q).a;q=p-o*(a*a*${NAH.toFixed(1)}-1.);}vec4 b=texture2D(c0,q);b.rgb+=(1.-b.a)*texture2D(h,p+o).rgb;x.rgb+=(1.-x.a)*b.rgb;}
// Licht liegt weich über allem; es geht mit seiner Lampe mit
q=p;for(int i=0;i<3;i++){float a=schein(q);q=p-o*(a>0.?min(a*a*${NAH.toFixed(1)},1.6)-1.:0.);}vec4 l=texture2D(licht,q);
vec3 y=x.rgb*(1.-l.a)+l.rgb;
if(ton>0.){${STIMMUNG}vec2 v=u-.5;y*=1.-.42*pow(dot(v,v)*1.9,1.6);y=max(y,vec3(0.));}
gl_FragColor=vec4((y+(zu(gl_FragCoord.xy)-.5)/255.)*da,da);}`;

/** `feld`: das Feld eines Orts in der Reihe, dort liegt sein Standbild. */
interface Rufe { ruhig: () => boolean; feld: (id: string) => Element | null | undefined; fertig: (id: string) => void; verloren: () => void }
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
  let { ruhig, feld, fertig, verloren }: Rufe = { ruhig: () => true, feld: () => null, fertig: () => {}, verloren: () => {} };
  const innen = innenleben(), M: any = innen.maler(leinwand, true);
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
  const summe = teil(SUMME), unscharf = teil(UNSCHARF), entwickeln = teil(ENTWICKELN), kippen = teil(KIPPEN), saum = teil(SAUM), grob = teil(GROB), stapel = teil(STAPEL), abzug = teil(ABZUG), tiefe = innen.tiefenprogramm(M, TIEFE);
  // Die feinen Oberflächen kommen erst, wenn ein Motiv sie braucht; fehlen sie, bleibt es beim einfachen Zeichner
  let stoffe: "" | "warten" | "da" | "ohne" = "";
  const wartet = (p: { m: Motiv } | null) => !!p && innen.fein(p.m.motiv) && (stoffe === "" || stoffe === "warten");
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

  const ziel = (b: number, h: number, { art = g.UNSIGNED_BYTE as number, tief = false, hart = false } = {}): Ziel => {
    const t = g.createTexture()!, f = g.createFramebuffer()!;
    g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, b, h, 0, g.RGBA, art, null);
    for (const [n, w] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, (art === g.UNSIGNED_BYTE && !hart) || w !== g.LINEAR ? w : g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    const z = tief ? g.createRenderbuffer() : null;
    if (z) {
      g.bindRenderbuffer(g.RENDERBUFFER, z); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_STENCIL, b, h); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_STENCIL_ATTACHMENT, g.RENDERBUFFER, z);
    }
    return { f, t, z, b, h };
  };
  const weg = (z: Ziel) => { g.deleteTexture(z.t); g.deleteFramebuffer(z.f); if (z.z) g.deleteRenderbuffer(z.z); };
  const bildWeg = (b: Bild | null) => { if (b) [...b.lagen, b.himmel, b.nah, b.grob, b.licht].forEach(weg); };
  const fuellen = (p: { pr: WebGLProgram; un: Record<string, WebGLUniformLocation> }, wohin: Ziel | null, texturen: Record<string, WebGLTexture>, zahlen: Record<string, number | number[]>) => {
    g.bindFramebuffer(g.FRAMEBUFFER, wohin?.f ?? null);
    if (wohin) g.viewport(0, 0, wohin.b, wohin.h);
    g.useProgram(p.pr);
    g.disable(g.DEPTH_TEST); g.disable(g.STENCIL_TEST);
    Object.entries(texturen).forEach(([n, t], k) => { g.activeTexture(g.TEXTURE8 + k); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(p.un[n], 8 + k); });
    for (const [n, z] of Object.entries(zahlen)) if (typeof z === "number") g.uniform1f(p.un[n], z); else g.uniform2f(p.un[n], z[0], z[1]);
    g.bindBuffer(g.ARRAY_BUFFER, ecken);
    for (let k = 1; k < 5; k++) g.disableVertexAttribArray(k);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };

  // ---------------------------------------------------------------- Rechnen (der Zeichner selbst ist ohne Typen)

  let mass = { b: 0, h: 0, q: 1 }, werk: { szene: Ziel; halb: Ziel; summen: Ziel[]; ganz: Ziel; l1: Ziel; l2: Ziel } | null = null;
  let tempo = M.langsam ? 1000 : 0;
  const plaetze = new Map<string, Platz>();
  let reihenfolge: (string | null)[] = [], stelle = 0, rolle = 0, arbeit: (() => boolean) | null = null, halbfertig: Ziel[] = [];
  const abbrechen = () => { arbeit = null; halbfertig.forEach(weg); halbfertig = []; };
  const werkWeg = () => { if (werk) { Object.values(werk).flat().forEach(weg); werk = null; } };

  function messen(): void {
    const b = leinwand.clientWidth, h = leinwand.clientHeight, q = Math.min(2, devicePixelRatio || 1);
    if (!b || !h || (b === mass.b && h === mass.h && q === mass.q)) return;
    mass = { b, h, q };
    leinwand.width = Math.round(b * q); leinwand.height = Math.round(h * q);
    werkWeg();
    for (const p of plaetze.values()) { bildWeg(p.davor); p.davor = null; if (p.jetzt) p.jetzt.schl = ""; }
    abbrechen();
  }

  /** Wartet, bis die Grafikkarte wirklich fertig ist, und sagt, wie spät es dann ist. Bremst, darum nur zum Messen. */
  const uhr = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now(); };

  type Szene = { m: { d: number; haus: number[] }; kam: number; licht: { o: { ri: number; hoch: number }; himmel?: number[] }; bewegen: (k: number) => void; umriss: number[]; sonne: number[] | null; glut: number[] };
  /** Stellt die Kamera und das Licht für die `n`-te von `viele` Aufnahmen auf; `ort` und `sonne` sind ihre Plätze in der Mitte, `scharf` = Entfernung der
   * Schärfe. */
  function aufstellen(szene: Szene, ort: number[], sonne: { ri: number; hoch: number }, scharf: number, n: number, viele: number, [BR, HO, B, H]: number[]): void {
    // Punkte auf einer Sonnenblumenspirale füllen die Blende gleichmäßig
    const r = Math.sqrt((n + 0.5) / viele), a = n * 2.39996, x = Math.cos(a) * r, y = Math.sin(a) * r, k = (szene.kam * Math.PI) / 180, ax = x * BLENDE, ay = y * BLENDE;
    K.ort = [ort[0] + Math.cos(k) * ax, ort[1] + ay, ort[2] + Math.sin(k) * ax];
    K.sx = (2 * K.f * ax) / BR / scharf + ((((n * 0.7549) % 1) - 0.5) * 2) / B;
    K.sy = (2 * K.f * ay) / HO / scharf + ((((n * 0.5698) % 1) - 0.5) * 2) / H;
    szene.licht.o = { ri: sonne.ri + y * SONNE, hoch: sonne.hoch + x * SONNE };
    // Jede Aufnahme bekommt ihr Himmelslicht aus einer anderen Richtung; zusammen ergibt das die Verschattung in Nischen und unter Kanten
    const oben = 0.1 + 0.9 * umgekehrt(n + 1), seite = Math.sqrt(1 - oben * oben);
    szene.licht.himmel = [Math.cos(n * 2.39996) * seite, oben, Math.sin(n * 2.39996) * seite];
    if (n) szene.bewegen(Math.floor(umgekehrt(n) * 8));
    M.lichtNeu();
  }
  const dazu = (n: number) => { g.enable(g.BLEND); if (kannHalb) g.blendFunc(g.ONE, g.ONE); else { g.blendColor(0, 0, 0, 1 / n); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); } };
  const summenart = () => (kannHalb ? halb!.HALF_FLOAT_OES : g.UNSIGNED_BYTE);

  /** Rechnet ein Motiv, je Aufruf eine Aufnahme, damit nichts stockt; am Anfang und auf langsamen Geräten in noch kleineren Schritten. Gibt false zurück,
   * wenn es fertig ist. */
  function rechner(p: Platz): () => boolean {
    const schl = schluessel(p.m), s = Math.max(mass.b / 390, mass.h / 844), BR = mass.b / s + 2 * RAND, HO = mass.h / s + 2 * RAND, OB = 918 - mass.h / s - RAND;
    const q = tempo > LANGSAM ? Math.max(0.7, mass.q / 2) : mass.q, B = Math.round(BR * s * q), H = Math.round(HO * s * q);
    if (werk && werk.szene.b !== B) werkWeg();
    let vorab: Bild | null = null;
    /** Vom Negativ zum Bild: Leuchten um helle Lampen, dann jede Lage fertig machen. */
    const abziehen = (nach: Ziel[], w: NonNullable<typeof werk>) => {
      const k = kannHalb ? 1 / n : 1, [a, b, c, d, e] = w.summen.map((z) => z.t);
      fuellen(stapel, w.ganz, { a, b, c, d, e }, { k });
      fuellen(unscharf, w.l1, { a: w.ganz.t }, { r: [4 / B, 0], ab: 0.72 });
      fuellen(unscharf, w.l2, { a: w.l1.t }, { r: [0, 6 / H], ab: 0 });
      fuellen(summe, nach[4], { a: e }, { k });
      nach.slice(0, 4).forEach((z, i) => fuellen(entwickeln, z, { a: w.summen[i].t, l: w.l2.t, w: w.ganz.t }, { k, voll: i ? 0 : 1, st: strahlen, so: szene.sonne ?? [0, 0], rg: szene.glut.slice(0, 2), bb: [szene.glut[2], 0] }));
    };
    const leer = () => [...[0, 1, 2, 3].map(() => ziel(B, H)), ziel(B >> 1, H >> 1)];
    const fein = stoffe === "da" && innen.fein(p.m.motiv), viele = fein ? FEINE : AUFNAHMEN, geduld = fein ? 2 * GEDULD : GEDULD;
    let strahlen = 0, n = 0, seit = 0, szene: Szene, himmel: Ziel, nah: Ziel, felder: Ziel, scharf = 1, ort: number[], sonne: { ri: number; hoch: number }, w: NonNullable<typeof werk>;
    function* schritte(): Generator<void, void> {
     for (;;) {
      if (n === 0) {
        seit = performance.now() - pause;
        w = werk ??= { szene: ziel(B, H, { tief: true }), halb: ziel(B >> 1, H >> 1, { tief: true }), summen: [0, 0, 0, 0, 1].map((x) => ziel(B >> x, H >> x, { art: summenart() })), ganz: ziel(B, H), l1: ziel(B >> 2, H >> 2), l2: ziel(B >> 2, H >> 2) };
        szene = innen.einrichten(p.m, M, [BR, HO, OB], fein);
        strahlen = fein && szene.sonne && szene.licht.o.hoch < 24 && !["regen", "gewitter", "schnee", "bedeckt", "nebel"].includes(p.m.wetter ?? "") ? 1 : 0;
        ort = K.ort; sonne = szene.licht.o;
        himmelsflaeche.width = B; himmelsflaeche.height = H;
        innen.himmel(himmelsflaeche);
        // Scharf ist die Vorderseite, nicht die Mitte des Hauses
        scharf = szene.m.d - szene.m.haus[3] * 0.75;
        // Himmel und Nähe des Bodens teilen sich eine Fläche: erst die Farben, dann nur der Alphawert
        const t = ziel(B, H);
        g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, himmelsflaeche);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        const roh = ziel(B, H, { tief: true });
        himmel = ziel(B, H, { tief: true }); nah = ziel(B, H, { hart: true }); felder = ziel(Math.ceil(B / 8), Math.ceil(H / 8), { hart: true });
        halbfertig = [himmel, nah, felder];
        const schein = ziel(felder.b, felder.h, { hart: true });
        g.disable(g.BLEND);
        fuellen(summe, himmel, { a: t.t }, { k: 1 });
        innen.tiefeMalen(M, tiefe, szene.kam, himmel, roh, schein, szene.m, GRENZEN);
        fuellen(saum, nah, { a: roh.t }, { g: [B, H], s: (K.f * BLENDE * s * q) / scharf, fs: scharf / szene.m.d });
        fuellen(grob, felder, { a: nah.t, l: schein.t }, { g: [B, H], kl: [felder.b, felder.h] });
        [t, roh, schein].forEach(weg);
        for (const z of w.summen) { g.bindFramebuffer(g.FRAMEBUFFER, z.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); }
        yield;
      }
      aufstellen(szene, ort, sonne, scharf, n, viele, [BR, HO, B, H]);
      n++;
      for (const [i, teil] of ["boden", 0, 1, 2, "licht"].entries()) {
        // Gemessen wird einmal, am Boden der zweiten Aufnahme: In der ersten steckt noch das Einrichten. Er macht gut ein Drittel aus
        const vor = n === 2 && !i && !tempo ? uhr() : 0;
        const film = i < 4 ? w.szene : w.halb;
        M.bild(szene.kam, szene.m, 3, film, teil);
        dazu(n);
        fuellen(summe, w.summen[i], { a: film.t }, { k: 1 });
        g.disable(g.BLEND);
        if (vor) tempo = (uhr() - vor) * 2.5;
        if (i < 4 && (n === 1 || tempo > LANGSAM)) yield;
      }
      const bild = (schl: string, lagen: Ziel[]): Bild => { halbfertig = []; return { schl, lagen: lagen.slice(0, 4), licht: lagen[4], himmel, nah, grob: felder, seit: performance.now(), ton: fein ? 1 : 0, luecke: szene.m.haus[4] ?? 0.4 }; };
      // Beim ersten Mal steht schon die erste Aufnahme da, sie wird danach nur noch weicher
      if (n === 1 && !p.jetzt) {
        p.jetzt = vorab = bild("", leer());
        abziehen([...vorab.lagen, vorab.licht], w);
        fertig(p.m.id);
        yield;
        continue;
      }
      if (n < (tempo ? Math.min(viele, Math.max(2, geduld / tempo)) : viele) && (n < 4 || performance.now() - pause - seit < geduld)) { yield; continue; }
      K.ort = ort; K.sx = K.sy = 0; szene.licht.o = sonne;
      if (vorab) { abziehen([...vorab.lagen, vorab.licht], w); vorab.schl = schl; return; }
      const lagen = leer();
      abziehen(lagen, w);
      bildWeg(p.davor);
      p.davor = p.jetzt; p.jetzt = bild(schl, lagen);
      fertig(p.m.id);
      return;
     }
    }
    const lauf = schritte();
    return () => !lauf.next().done;
  }

  // ---------------------------------------------------------------- Das Foto für „Umsehen“

  interface Foto { schl: string; bild: HTMLCanvasElement }
  let fotos: Foto[] = [], wunsch: { m: Motiv; schl: string; da: ((b: HTMLCanvasElement | null) => void)[] } | null = null, arbeitFuer = "", zuletzt = 0;
  const erfuellen = (b: HTMLCanvasElement | null) => { const w = wunsch; wunsch = null; w?.da.forEach((f) => f(b)); };
  /** Ein breites Bild vom Motiv ohne Himmel, je Aufruf eine Aufnahme. Am Ende kommt es in Streifen von der Grafikkarte, damit nichts stockt. */
  function fotograf(m: Motiv): () => boolean {
    const schl = schluessel(m), lahm = tempo > LANGSAM, B = lahm ? 900 : Math.min(1700, Math.round(FOTO.BR * Math.max(mass.b / 390, mass.h / 844) * mass.q)), H = Math.round((B * FOTO.HO) / FOTO.BR), viele = lahm ? 3 : AUFNAHMEN;
    arbeitFuer = schl;
    function* schritte(): Generator<void, void> {
      werkWeg();
      const fein = stoffe === "da" && innen.fein(m.motiv), szene: Szene = innen.einrichten(m, M, [FOTO.BR, FOTO.HO, FOTO.OB], fein, true), ort = K.ort, sonne = szene.licht.o, scharf = szene.m.d - szene.m.haus[3] * 0.75;
      const film = ziel(B, H, { tief: true }), menge = ziel(B, H, { art: summenart() }), l1 = ziel(B >> 2, H >> 2), l2 = ziel(B >> 2, H >> 2), aus = ziel(B, H);
      halbfertig = [film, menge, l1, l2, aus];
      g.bindFramebuffer(g.FRAMEBUFFER, menge.f); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
      yield;
      for (let n = 0; n < viele; n++) {
        aufstellen(szene, ort, sonne, scharf, n, viele, [FOTO.BR, FOTO.HO, B, H]);
        M.bild(szene.kam, szene.m, 3, film);
        dazu(n + 1);
        fuellen(summe, menge, { a: film.t }, { k: 1 });
        g.disable(g.BLEND);
        yield;
      }
      K.ort = ort; K.sx = K.sy = 0; szene.licht.o = sonne;
      const k = kannHalb ? 1 / viele : 1, [r, gr, bl] = szene.umriss.map((x) => x / 255);
      fuellen(summe, film, { a: menge.t }, { k });
      fuellen(unscharf, l1, { a: film.t }, { r: [4 / B, 0], ab: 0.72 });
      fuellen(unscharf, l2, { a: l1.t }, { r: [0, 6 / H], ab: 0 });
      fuellen(abzug, aus, { a: menge.t, l: l2.t }, { k, ton: fein ? 1 : 0, rg: [r, gr], bd: [bl, RUNDUM[m.motiv] === "meer" ? 0 : 0.88] });
      const bild = document.createElement("canvas"), x = bild.getContext("2d")!, streifen = Math.ceil(H / 8);
      bild.width = B; bild.height = H;
      for (let y = 0; y < H; y += streifen) {
        const h = Math.min(streifen, H - y), p = new Uint8ClampedArray(B * h * 4);
        g.bindFramebuffer(g.FRAMEBUFFER, aus.f); g.readPixels(0, y, B, h, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(p.buffer));
        x.putImageData(new ImageData(p, B, h), 0, y);
        yield;
      }
      halbfertig.forEach(weg); halbfertig = [];
      // Eines für jetzt und eines für die Nacht
      fotos = [{ schl, bild }, ...fotos].slice(0, 2);
      if (wunsch?.schl === schl) erfuellen(bild);
    }
    const lauf = schritte();
    return () => !lauf.next().done;
  }
  /** Steht das Startbild, entsteht das Foto schon im Voraus, damit „Umsehen“ sofort aufgeht. */
  function vorrat(t: number): Motiv | null {
    const p = plaetze.get(reihenfolge[stelle] ?? "");
    return p?.jetzt && tempo <= LANGSAM && t - p.jetzt.seit > 1200 && !fotos.some((f) => f.schl === schluessel(p.m)) ? p.m : null;
  }

  /** Erst der Ort, den man sieht, dann seine Nachbarn; weiter weg liegt nichts im Speicher. */
  function naechste(): Platz | null {
    for (const d of tempo > LANGSAM ? [0] : [0, 1, -1]) { const id = reihenfolge[stelle + d], p = id ? plaetze.get(id) : null; if (p && p.jetzt?.schl !== schluessel(p.m)) return p; }
    return null;
  }

  // ---------------------------------------------------------------- Zeigen

  // Beim Wischen ruht alles: Jeder Ort hat ein Standbild in der Reihe, das der Browser selbst schiebt, und die 3D-Fläche ist so lange weg. Im
  // Standbild steht das Bild so gekippt, wie es zuletzt war; dort fängt die Bewegung danach wieder an.
  interface Stand { c: HTMLCanvasElement; von: Bild; schl: string; x: number; y: number }
  const staende = new Map<string, Stand>(), STAENDE = 6;
  let lauf = 0, spaeter: ReturnType<typeof setTimeout> | undefined, an = false, kx = 0, ky = 0, zx = 0, zy = 0;
  /** `vorn`: der Ort, den die 3D-Fläche gerade zeigt. `ruht`: seit wann gewischt wird, `pause`: wie lange das schon alles zusammen gedauert hat. */
  let vorn: string | null = null, ruht = 0, pause = 0, gleich: ReturnType<typeof setTimeout> | undefined;
  const sanft = (t: number) => 1 - (1 - t) ** 3;
  const herein = (p: Platz, t: number) => (ruhig() || p.davor || tempo > LANGSAM ? 0 : 1 - sanft(Math.min(1, Math.max(0, (t - p.jetzt!.seit) / 2600))));
  function malen(b: Bild, x: number, y: number, da: number): void {
    const s = Math.max(mass.b / 390, mass.h / 844), BR = mass.b / s + 2 * RAND, HO = mass.h / s + 2 * RAND, f = K.f / 29, [c0, c1, c2, c3] = b.lagen.map((z) => z.t);
    fuellen(kippen, null, { c0, c1, c2, c3, h: b.himmel.t, nah: b.nah.t, grob: b.grob.t, licht: b.licht.t }, { o: [(Math.max(-1, Math.min(1, x)) * WEG_X * f) / BR, (y * WEG_Y * f) / HO], g: [b.nah.b, b.nah.h], r0: [RAND / BR, RAND / HO], r1: [1 - RAND / BR, 1 - RAND / HO], da, ton: b.ton, lu: b.luecke });
  }
  const leeren = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, leinwand.width, leinwand.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); };
  function zeigen(t: number): boolean {
    leeren();
    const p = vorn && plaetze.get(vorn), still = ruhig();
    let regt = false;
    if (p && p.jetzt) {
      const rein = herein(p, t), x = still ? 0 : kx - rein * 0.9, y = still ? 0 : ky, da = still ? 1 : Math.min(1, Math.max(0, (t - p.jetzt.seit) / 700));
      regt = da < 1 || rein > 0;
      if (p.davor) malen(p.davor, x, y, 1);
      malen(p.jetzt, x, y, da);
      if (p.davor && t - p.jetzt.seit > 750) { bildWeg(p.davor); p.davor = null; }
    }
    g.disable(g.BLEND);
    return regt;
  }
  const passt = (s: Stand | undefined, b: Bild) => s?.von === b && s.schl === b.schl;
  /** Legt das Bild eines Orts als Standbild in sein Feld in der Reihe. */
  function festhalten(id: string, x: number, y: number): boolean {
    const b = plaetze.get(id)?.jetzt, ort = feld(id);
    if (!b || !ort) return false;
    const c = staende.get(id)?.c ?? document.createElement("canvas");
    if (c.parentNode !== ort) ort.prepend(c);
    leeren(); malen(b, x, y, 1); g.disable(g.BLEND);
    if (c.width !== leinwand.width || c.height !== leinwand.height) { c.width = leinwand.width; c.height = leinwand.height; }
    c.getContext("2d", { alpha: false })!.drawImage(leinwand, 0, 0);
    staende.delete(id); staende.set(id, { c, von: b, schl: b.schl, x, y });
    for (const [k, s] of staende) if (staende.size > STAENDE && !reihenfolge.slice(Math.max(0, stelle - 1), stelle + 2).includes(k)) { s.c.remove(); staende.delete(k); }
    return true;
  }
  /** Zeigt für `id` die 3D-Fläche und für alle anderen ihr Standbild, bei `null` überall das Standbild. */
  function umschalten(id: string | null, weich = false): void {
    vorn = id;
    leinwand.style.opacity = id ? "1" : "0";
    for (const [k, s] of staende) { s.c.style.transition = weich && k === id ? "opacity .5s" : "none"; s.c.style.opacity = k === id ? "0" : "1"; }
  }
  const nachbarn = () => [stelle - 1, stelle + 1].map((k) => reihenfolge[k]).filter((id): id is string => !!id && !!plaetze.get(id)?.jetzt && !passt(staende.get(id), plaetze.get(id)!.jetzt!));
  /** Ein Finger liegt auf der Reihe, oder sie bewegt sich: alles festhalten, bis sie wieder steht. */
  function halten(ms: number): void {
    if (!an || g.isContextLost() || leinwand.closest(".umauf")) return;
    clearTimeout(gleich); gleich = setTimeout(loslassen, ms);
    if (ruht || !mass.b) return;
    ruht = performance.now(); cancelAnimationFrame(lauf); lauf = 0;
    const p = vorn ? plaetze.get(vorn) : null;
    if (vorn && p?.jetzt) {
      if (ruhig()) kx = ky = 0; else kx = Math.max(-1, Math.min(1, kx - herein(p, ruht) * 0.9));
      bildWeg(p.davor); p.davor = null; p.jetzt.seit = -1e9;
      festhalten(vorn, kx, ky);
    }
    for (const id of nachbarn()) festhalten(id, 0, 0);
    umschalten(null);
  }
  function loslassen(): void {
    // Hält der Finger das Bild auf halbem Weg fest, kommt noch eine Bewegung
    if (!ruht || Math.abs(rolle - Math.round(rolle)) > 0.03) return;
    pause += performance.now() - ruht; ruht = 0;
    weiter();
  }
  /** Der Ort, der jetzt in der Mitte steht, bekommt die 3D-Fläche, sobald sein Bild fertig ist. Bis dahin bleibt ein älteres Standbild stehen. */
  function ankommen(): void {
    const id = reihenfolge[stelle] ?? null, b = id ? plaetze.get(id)!.jetzt : null;
    if (vorn && vorn === id) return;
    const s = id ? staende.get(id) : undefined;
    if (!id || !b || (s && s.von !== b && !b.schl)) { if (vorn) umschalten(null); return; }
    if (s) { kx = s.x; ky = s.y; b.seit = -1e9; }
    umschalten(id, !!s && s.von !== b);
  }
  function schritt(t: number): void {
    lauf = 0;
    if (!an || ruht || document.hidden || g.isContextLost()) return;
    // Unter „Umsehen“ sieht man das Bild nicht; dort gehört die Grafik der Rundumansicht
    const unter = !!leinwand.closest(".umauf");
    if (unter && vorn && !wunsch) { clearTimeout(spaeter); spaeter = setTimeout(weiter, 300); return; }
    messen();
    if (!mass.b) return;
    if (wunsch && arbeit && arbeitFuer !== wunsch.schl) abbrechen();
    const p = arbeit || unter || wunsch ? null : naechste(), f = arbeit || p ? null : wunsch?.m ?? (unter ? null : vorrat(t));
    if (wartet(p ?? (f && { m: f }))) holen(); else if (p) { arbeitFuer = ""; arbeit = rechner(p); } else if (f) arbeit = fotograf(f);
    // Das Foto im Voraus darf das Kippen nicht ruckeln lassen: Bewegt sich das Bild, geht es nur hin und wieder weiter
    const kippt = Math.abs(zx - kx) + Math.abs(zy - ky) > 0.004, ruhe = !!arbeit && !!arbeitFuer && !wunsch && kippt && t - zuletzt < 250;
    if (arbeit && (!unter || wunsch) && !ruhe) {
      zuletzt = t;
      if (!arbeit()) arbeit = null;
      // Nichts im Voraus bestellen: Sonst wartet ein Tippen, bis alles abgearbeitet ist
      if (tempo > LANGSAM) uhr();
    }
    ankommen();
    // Standbilder der Nachbarn liegen bereit, bevor jemand wischt; je Schritt eines
    const neu = arbeit ? undefined : nachbarn()[0], gelegt = !!neu && festhalten(neu, 0, 0);
    kx += (zx - kx) * 0.16; ky += (zy - ky) * 0.16;
    const regt = zeigen(t) || gelegt || (!!vorn && Math.abs(zx - kx) + Math.abs(zy - ky) > 0.004);
    const offen = naechste();
    if (!arbeit && !offen) werkWeg();
    if (regt || unter || arbeit || wunsch || (offen && !wartet(offen))) weiter();
    else if (plaetze.get(vorn ?? "")?.jetzt) { clearTimeout(spaeter); if (vorrat(Infinity)) spaeter = setTimeout(weiter, 1300); }
  }
  const weiter = () => { if (!lauf && an && !ruht) lauf = requestAnimationFrame(schritt); };
  const groesse = new ResizeObserver(weiter);
  groesse.observe(leinwand);
  document.addEventListener("visibilitychange", weiter);
  // Nimmt das Handy den Speicher weg, zeigt die Seite das flache Bild; beim nächsten Öffnen beginnt alles neu
  leinwand.addEventListener("webglcontextlost", () => { zeichner = null; erfuellen(null); groesse.disconnect(); document.removeEventListener("visibilitychange", weiter); if (an) verloren(); });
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
    rollen(x: number): void {
      const neu = Number.isNaN(rolle), regt = Math.abs(x - rolle) > 0.001;
      rolle = x;
      if (!neu && regt) halten(120);
    },
    /** Ein Finger liegt auf der Reihe oder geht weg. Das Standbild muss vor der ersten Bewegung da sein, sonst springt es beim Anfahren. */
    finger(liegt: boolean): void { halten(liegt ? 3000 : 120); },
    /** Neigung von -1 bis 1. Winziges Zittern der Hand löst kein neues Bild aus. */
    neigen(x: number, y: number): void { if (Math.abs(x - zx) + Math.abs(y - zy) > 0.012) { zx = x; zy = y; weiter(); } },
    /** Das Foto eines Motivs ohne Himmel für „Umsehen“: sofort, wenn es schon da ist, sonst sobald es fertig ist; `null`, wenn daraus nichts wird. */
    foto(m: Motiv, da: (bild: HTMLCanvasElement | null) => void): void {
      // Ein paar Minuten machen keinen Unterschied, dann gilt das Foto aus dem Vorrat
      const p = plaetze.get(m.id)?.m, w = p && Math.abs(p.zeit - m.zeit) < 12 * 6e4 ? { ...m, zeit: p.zeit } : m, schl = schluessel(w), da2 = fotos.find((f) => f.schl === schl);
      if (da2) return da(da2.bild);
      if (!an || g.isContextLost()) return da(null);
      if (wunsch?.schl === schl) { wunsch.da.push(da); return; }
      erfuellen(null);
      wunsch = { m: w, schl, da: [da] };
      weiter();
    },
    zeigenIn(halter: HTMLElement, rufe: Rufe): void { ({ ruhig, feld, fertig, verloren } = rufe); halter.append(leinwand); an = true; rolle = NaN; umschalten(null); weiter(); },
    /** Die Seite geht zu: anhalten und nur das Bild behalten, das zuletzt zu sehen war. */
    zu(): void {
      an = false; cancelAnimationFrame(lauf); lauf = 0; clearTimeout(gleich); ruht = 0;
      for (const s of staende.values()) s.c.remove();
      staende.clear(); umschalten(null);
      erfuellen(null); abbrechen(); clearTimeout(spaeter); fotos = fotos.slice(0, 1);
      nurNoch(new Set([reihenfolge[stelle] ?? null]));
      werkWeg();
      leinwand.remove();
    },
  };
}
