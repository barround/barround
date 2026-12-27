// @ts-nocheck
// Die Farben aller Dinge einer Szene (Putz, Wiese, Wasser, Glas …) für den Augenblick, der gerade gezeichnet wird. Gilt für die
// gezeichneten Orte und die Rundumansicht. JZ und LU müssen vorher gesetzt sein.
import { reihe } from "../kern/himmel";
import { JZ, WARM, cs, farb, mi } from "./farben";
import { LU, PROFIL } from "./licht";

export const szenenFarben=(c,a,zu,hellTag,nacht)=>{const jz=JZ;
 const wieseZ=JZ.n==="winter"?[128,124,112]:JZ.n==="herbst"?mi([132,150,76],[172,126,66],jz.herbst):mi([150,184,86],[122,158,74],reihe(jz.d,[[120,0],[190,1]]));
 const L=+Math.max(reihe(a,[[-3,1],[7,.22]]),zu?.6:0).toFixed(2),q=(x,y,z)=>cs(mi(c[x],y,z)),F={f:cs(mi(c.f,c.h,.28)),mt:cs(mi(c.mt,c.h,.08)),n:cs(c.n),v:cs(c.v),h:cs(c.h),kante:q("n",c.h,.3),putz:q("n",mi(c.h,[255,240,215],.5),.42),balk:q("v",[70,40,30],.35),hell:q("h",[255,255,255],.45),rot:q("n",[196,58,48],.58),gold:q("n",[240,176,60],.7),blau:q("n",[70,130,200],.6),glas:q("n",c.o,.45),buehne:q("v",[40,20,70],.5),wasser:cs(mi(mi(c.m,c.n,.42),c.h,.12)),wasser2:cs(mi(mi(c.m,c.n,.68),c.h,.05)),stein:q("n",[158,80,60],.46),gruen:q("n",[30,104,80],.62),sand:JZ.schnee?cs(mi(mi(c.v,c.h,.42),[205,218,240],.1+.35*hellTag)):cs(mi(c.v,[236,204,146].map((x,k)=>x*JZ.licht[k]),.42)),stroh:q("n",[214,166,92],.5),w:WARM,L,Lg:L*reihe(LU.std,PROFIL.wirt),zu,nacht,schnee:q("h",[255,255,255],.6),bo:JZ.schnee?cs(mi(mi(c.v,c.h,.42),[205,218,240],.1+.35*hellTag)):farb(cs(c.v),wieseZ,.36),strasse:JZ.schnee?cs(mi(mi(c.v,c.h,.36),[205,218,240],.08+.3*hellTag)):farb(cs(c.v),[134,132,134],.26),wiese:JZ.schnee?cs(mi(c.n,[215,226,245],.12+.42*hellTag)):farb(cs(c.n),wieseZ,.42),reben:JZ.n==="winter"?cs(mi(c.mt,c.v,.35)):farb(cs(c.mt),jz.herbst>0?mi([110,150,70],[226,150,50],jz.herbst):jz.d<115?[150,130,90]:[118,164,76],.55),fern:JZ.schnee?cs(mi(c.mt,[215,226,245],.1+.32*hellTag)):farb(cs(mi(c.mt,c.h,.08)),wieseZ,.34)};
 return F};
