// @ts-nocheck
// Lichter: Jedes Fenster entscheidet für sich nach Uhrzeit, Abend und Ort und bleibt rund 25 Minuten
// dabei. Gleicher Ort, gleiche Zeit = gleiches Bild, damit beim Neuzeichnen nichts springt. Der Abend wechselt mittags,
// nicht um Mitternacht. Nichts flackert: Der kürzeste Wechsel dauert über eine Sekunde (Anfallsgefahr).
import { reihe } from "../kern/himmel";
import { zufall } from "./farben";

export let LU={std:20,min:0,salz:0,hoch:-10};
export const PROFIL={haus:[[0,.35],[1,.16],[3,.06],[5,.12],[6.5,.5],[8.5,.2],[15,.14],[17,.55],[19,.82],[22,.75],[23,.52],[24,.35]],wirt:[[0,1],[.5,1],[1,.85],[2,.4],[3,.1],[9,.1],[11,1],[24,1]],buero:[[0,.2],[4,.07],[6,.2],[8,.5],[17,.62],[20,.42],[24,.2]],fest:[[0,1],[1,.75],[2.5,.15],[4,0],[14,0],[16,1],[24,1]],buehne:[[0,1],[1.5,1],[2.5,0],[12,0],[14,1],[24,1]],leute:[[0,1],[1,.75],[2.5,.25],[4,.04],[9,.06],[12,.45],[16,.6],[20,1],[24,1]]};
/* wer = Name des Orts oder des Motivs; hoch = Sonnenhöhe */
export const lichtSetzen=(t,wer,hoch,versatz=-new Date(t).getTimezoneOffset())=>{const min=t/6e4+versatz,std=(min/60%24+24)%24,name=[...String(wer)].reduce((s,x)=>(s*31+x.codePointAt(0))%9973,7);LU={std,min,hoch,salz:(Math.floor((min-720)/1440)%977)*1.37+name*.211}};
export const lichtAn=(s,art)=>zufall(s*3.1+(Math.floor(LU.min/25+zufall(s*1.37+LU.salz))%9973)*.713+LU.salz)<reihe(LU.std,PROFIL[art]);
export const festAn=s=>LU.hoch<4&&zufall(s*2.3+LU.salz)<reihe(LU.std,PROFIL.fest)*.95;
export const LICHT=["#ffcf7d","#ff8f7a","#8fd3ff","#a8e68c","#ffb3e0"],lichtArt=s=>{const z=zufall(s*1.9+LU.salz);return z<.55?[0]:z<.75?[0,0,2]:[1,0,2,3,4]};
export const STRAHLER=[["#ff6fae","#ffd27a","#7ad7ff","#ffd27a","#b28bff"],["#7ad7ff","#8f9bff","#e6f4ff","#8f9bff","#7ad7ff"],["#ff8a5c","#ffd27a","#ff6f7f","#ffd27a","#ff8a5c"],["#7de8b0","#7ad7ff","#f3ffd0","#7ad7ff","#7de8b0"],["#ff7ad9","#b28bff","#ffffff","#b28bff","#ff7ad9"]];
export const neonAn=k=>zufall(k*3.7+LU.salz)<(LU.std>2.5&&LU.std<11?.45:.9);
/* Lichterketten an den Häusern vom ersten Advent bis Heilige Drei Könige */
export const advent=()=>{const d=new Date(LU.min*6e4),m=d.getUTCMonth(),t=d.getUTCDate();return m===11||m===0&&t<=6||m===10&&t>=27};
