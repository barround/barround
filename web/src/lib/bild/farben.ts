// @ts-nocheck
// Farben der gezeichneten Orte und der Rundumansicht: aus der Sonnenhöhe, dem Wetter und der Jahreszeit. Dicht
// geschrieben und ohne Typen, weil unverändert aus dem gezeichneten Entwurf übernommen.
import { reihe } from "../kern/himmel";

export const zufall=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)}; // feste Streuung, damit beim Neuzeichnen nichts springt
export const hx=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)),mi=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),cs=a=>"#"+a.map(x=>Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,"0")).join("");
/* Sonnenhoehe: oben, Mitte, Horizont, fern, mittel, Motiv, vorn */
export const PAL=[[-15,"#060a18","#0f1830","#28365a","#1b2745","#131c35","#0c1226","#05070f"],[-8,"#131c46","#33397a","#a9647f","#37376c","#242650","#15162f","#090a18"],[-2.5,"#26377c","#95558e","#ff9560","#73507f","#4a355f","#271d3a","#110d1e"],[3,"#3f62a8","#d08d95","#ffc77c","#a07a88","#66506a","#352a3e","#19131f"],[11,"#3f84cb","#92c2e6","#fde3b8","#8fa5ba","#5c7684","#33464d","#19262b"],[35,"#2877cc","#74b6e8","#d3ebf6","#8cb0c6","#588291","#33535a","#182b30"]].map(z=>[z[0],...z.slice(1).map(hx)]);
export const farben=(a,w)=>{let z=PAL[0];if(a>=PAL.at(-1)[0])z=PAL.at(-1);else for(let n=1;n<PAL.length;n++)if(a<=PAL[n][0]){const v=PAL[n-1],b=PAL[n],t=Math.max(0,(a-v[0])/(b[0]-v[0]));z=[a,...v.slice(1).map((x,k)=>mi(x,b[k+1],t))];break}
 const g={bedeckt:.62,regen:.72,gewitter:.8,schnee:.6,nebel:.6}[w]||0,d=w==="gewitter"?.55:w==="regen"?.86:1,[o,m,h,f,mt,n,v]=z.slice(1).map((x,k)=>{const l=x[0]*.3+x[1]*.59+x[2]*.11;return mi(x,[l*.92,l,l*1.1],g*(k<3?1:.7)).map(y=>y*(k<5?d:1))});return {o,m,h,f,mt,n,v}};
/** Südlicher Winter ist mild: Farbton und Mattheit erst ab etwa 48 Grad Breite voll. */
export const mild=(j,b)=>{const k=j.n==="winter"?.25+.6*Math.max(0,Math.min(1,(Math.abs(b)-28)/20)):.8;return {...j,ton:j.ton.map(x=>1+(x-1)*k),matt:j.matt*k}};
export const ZIEL={rot:[214,58,42],gold:[248,184,52],blau:[52,122,212],gruen:[18,126,84],stein:[184,88,60],putz:[246,230,200],balk:[132,84,52],stroh:[228,184,102],hell:[252,248,240],buehne:[66,36,104]};
export const faerben=(F,c,j,k)=>{const l=x=>x.map((y,i)=>y*j.licht[i]),zu=(n,z,a)=>{F[n]=cs(mi(hx(F[n]),l(z),a*k))},gras=j.n==="winter"?[118,148,82]:j.n==="herbst"?mi([128,152,76],[148,142,78],j.herbst):mi([126,170,78],[116,150,72],reihe(j.d,[[120,0],[190,1]]));
  for(const n in ZIEL)zu(n,ZIEL[n],.62);zu("glas",[120,170,206],.3);
  if(j.schnee){for(const n of ["bo","sand","wiese"])zu(n,[238,243,252],.6);zu("strasse",[150,156,170],.45);zu("fern",[226,234,248],.4)}else{zu("bo",gras,.74);zu("wiese",gras,.74);zu("sand",[244,214,158],.72);zu("strasse",[132,130,132],.72);zu("fern",mi(gras,c.h,.3),.6);zu("f",mi(gras,c.h,.55),.5)}zu("wasser",[38,126,168],.42);zu("wasser2",[28,104,150],.42)};
export const toenen=(c,j)=>Object.fromEntries(Object.entries(c).map(([k,x])=>{const s=k==="o"?.45:k==="m"?.75:1,g=x[0]*.3+x[1]*.59+x[2]*.11;return [k,x.map((y,i)=>(y+(g-y)*j.matt*s)*(1+(j.ton[i]-1)*s))]}));
/* JZ (Jahreszeit und Licht) und KRAFT (wie kräftig die Tagfarben sind) gelten für das Bild, das gerade gezeichnet wird. */
export let JZ={dicht:1,bluete:0,herbst:0,licht:[1,1,1]},KRAFT=0;
export const jzSetzen=(j)=>{JZ=j},kraftSetzen=(k)=>{KRAFT=k};
/* farb: eine Farbe in den Ton der Ebene mischen, bei Nacht dunkel */
export const farb=(f,ziel,a)=>{const b=f===JZ.v?a*.6:a;return cs(mi(hx(f),ziel.map((x,k)=>x*JZ.licht[k]),b+(1-b)*.6*KRAFT))};
export const GRUEN=[104,150,74],FRISCH=[166,200,92],HERBST=[[232,170,58],[214,112,44],[176,66,44],[150,140,62]];
export const laubfarbe=n=>{const gr=mi(FRISCH,GRUEN,reihe(JZ.d??200,[[110,0],[165,1]]));return zufall(n+3)<JZ.herbst*1.15?mi(gr,HERBST[n%4],Math.min(1,JZ.herbst*1.1)):gr};
export const WARM="#ffcf7d";
/** Liegt von selbst Schnee, wenn kein echtes Wetter da ist? Im Winter im Norden, im ewigen Eis immer, unter Palmen nie. */
export const liegtSchnee=(jz,lage,motiv="")=>!["strandbar","cocktail"].includes(motiv)&&(jz.n==="winter"&&!jz.suedlich||lage[0]<-66);
