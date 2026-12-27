// @ts-nocheck
// „Umsehen“ und Weltreise: ein Fenster über der Startseite. Am eigenen Ort schaut man vor dem Motiv in den Himmel (hinauf.ts), findet bei Nacht
// Sternbilder und besucht neun Wahrzeichen in 3D. Eigener kleiner 3D-Zeichner ohne Bibliothek (WebGL); er rechnet auch die Bilder der Startseite
// (startbild.ts). Die Datei wird erst bei Bedarf geladen, der Start der App bleibt so schnell wie ohne sie. Dicht geschrieben und ohne Typen, weil
// unverändert aus dem Entwurf übernommen.
import { JZ, HERBST, KRAFT, WARM, cs, farb, farben, faerben, hx, jzSetzen, kraftSetzen, laubfarbe, liegtSchnee, mi, mild, toenen, zufall } from "../bild/farben";
import { LICHT, LU, PROFIL, STRAHLER, advent, festAn, lichtAn, lichtArt, lichtSetzen, neonAn } from "../bild/licht";
import { MOTIVNAME } from "../bild/motive";
import { szenenFarben } from "../bild/szene";
import { ortsBild } from "../bild/zeichnen";
import { lokal, lokalSetzen } from "../daten/app.svelte";
import { fuehlen } from "../daten/geraet.svelte";
import { G, MITTE, jahreszeit, mond, mondAlter, reihe, rund, sonne, sternOrt } from "../kern/himmel";
import { hinaufBauen } from "./hinauf";
import { ANZAHL, BILDER, GRIECHISCH, NAMEN, REISE, istBild } from "./sternbilder";
import "./umsehen.css";

const UMINNEN=`<canvas id="himmel"></canvas><canvas id="szene"></canvas><button type="button" class="rund" id="zurueck" aria-label="Zurück zur Karte"><svg class="zu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button type="button" id="reiseknopf" aria-expanded="false" aria-controls="reise"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.6 12h16.8M12 3.4c5 5 5 12.2 0 17.2M12 3.4c-5 5-5 12.2 0 17.2"/></svg><span id="reisename"></span></button><div id="blick"></div><div id="blende"></div><div class="himmelzeile"><span><span id="richtung"></span><small id="funde"></small><button type="button" id="wetter"></button></span><button type="button" id="nacht"></button></div><section id="legende" aria-labelledby="lname"><button type="button" id="lzu" aria-label="Schließen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><p id="lneu" role="status"></p><h3 id="lname"></h3><div id="lsterne"></div></section><section id="reise" aria-labelledby="rtitel"><button type="button" id="rzu" aria-label="Schließen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><h3 id="rtitel">Weltreise</h3><div id="ziele"></div></section>`;
const umsehBauen=HANDY=>{/* Blickrichtung: von selbst nach Sueden (suedlich des Aequators nach Norden) oder vom Nutzer vorgegeben. ZONE = Zeitzone auf der Weltreise */
let RICHTUNG=null,ZONE=null,WETTER="k";const blickRicht=b=>RICHTUNG??(b<0?0:180);
const uhren={},versatz=(t,z=ZONE)=>{if(!z)return -new Date(t).getTimezoneOffset();const f=uhren[z]??=new Intl.DateTimeFormat("en-US",{timeZone:z,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"}),p=Object.fromEntries(f.formatToParts(t).map(q=>[q.type,+q.value]));return Math.round((Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-t)/6e4)};
/* Z.tag zaehlt vom Tag des Oeffnens an */
let TAG0=[2026,0,1];const augenblick=()=>new Date(TAG0[0],TAG0[1],TAG0[2]+(Z.tag||0),Math.floor(uhrz),Math.round(uhrz%1*60)).getTime();
/* Fester Blick nach Sueden, suedlich des Aequators nach Norden; ueber den Tag nur leicht versetzt */
const kamera=(S,M,p,b=50)=>{const n=blickRicht(b);return rund(n+7*Math.sin((S.ri-n)*G))};
const szeneFarben=(o)=>{const w="",t=augenblick(),l=o[5]?.l||MITTE,S=sonne(t,l),M=mond(t,l),a=S.hoch,p=mondAlter(t),hell=(1-Math.cos(2*Math.PI*p))/2,zu=["bedeckt","regen","schnee","gewitter","nebel"].includes(w),jz=jahreszeit(t,l),c=toenen(farben(a,w),mild(jz,l[0])),kam=kamera(S,M,p,l[0]),nacht=reihe(a,[[-9,1],[-1,.45],[6,0]]),hellTag=reihe(a,[[-8,0],[12,1]]);
 lichtSetzen(t,o[2],a,versatz(t));jzSetzen({...jz,v:cs(c.v),licht:mi(c.h.map(x=>x/255),[1,1,1],.35*hellTag).map(x=>x*(.2+.8*hellTag)),schnee:w==="schnee"||heimWetter()==="schnee"||((ORTE[ort].reise?null:HL)??(liegtSchnee(jz,l,ORTE[ort].reise?"":ort)&&!heimWetter())),sn:cs(mi(mi(c.n,c.h,.3),[232,238,250],.22+.6*hellTag)),kappe:reihe(jz.d,[[0,.44],[80,.42],[150,.26],[210,.14],[265,.16],[310,.34],[365,.44]])});
 const F=szenenFarben(c,a,zu,hellTag,nacht);
 return {S,M,p,a,c,hell,nacht,hellTag,kam,F}};
/* ---------- Zeichner: kleine 3D-Szene ohne Bibliothek. Einheit Meter, x = Osten, y = oben, z = Sueden. ---------- */
const FO=536,HY=500; // Brennweite der Startkarte in Bildpunkten, Horizont im Bild
/* sx, sy = Bild verschieben, ohne die Kamera zu drehen (startbild.ts). Kamera: u = Weg von der Karte (0) in die Rundumansicht (1), nk = Neigung nach oben in Grad, f = Brennweite, ort = Standort [x, Hoehe, z] */
const K={offen:false,u:0,e:0,nk:0,f:FO,ort:[0,3,29],sx:0,sy:0,BR:390,OB:74,HO:844,wunschF:380,wunschNk:30};
let LAGE=MITTE; // Lage des Ortes [Breite, Laenge]
const polar=()=>Math.abs(LAGE[0])>66; // dort wachsen keine Baeume
const richt=a=>[Math.sin(a*G),-Math.cos(a*G)],rechts=a=>[Math.cos(a*G),Math.sin(a*G)];
/* Farbtexte nur einmal umrechnen, das spart am meisten Zeit */
const FARBEN=new Map(),farbe=f=>{if(typeof f!=="string")return f.map(x=>x/255);let c=FARBEN.get(f);if(!c){if(FARBEN.size>9e3)FARBEN.clear();c=hx(f).map(x=>x/255);FARBEN.set(f,c)}return c};
/* Ein Topf sammelt Dreiecke: Ort, Normale, Farbe, Versatz zur Kamera, Art. Arten: 0 Koerper, 1 leuchtet, 2 Schein, 3 Strahl, 4 Wasser, 5 flach, 6 Laub, 7 Boden, 8 Ferne, 9 Glied, 10 Dunst */
let topf=[],lage=[[1,0,0,1,0,0,0,1]],mitte=[0,0,0];
const wo=(x,y,z)=>{const [a,b,c,d,e,f,g,h]=lage.at(-1);return [x*a+z*b+e,y*h+g,x*c+z*d+f]};
const nach=([x,y,z])=>{const [a,b,c,d]=lage.at(-1);return [x*a+z*b,y,x*c+z*d]};
const bei=(x,z,dreh,fn,y=0,hoch=1)=>{const [a,b,c,d,e,f,g,h]=lage.at(-1),s=Math.sin(dreh*G),k=Math.cos(dreh*G);lage.push([a*k+b*-s,a*s+b*k,c*k+d*-s,c*s+d*k,x*a+z*b+e,x*c+z*d+f,g+y*h,h*hoch]);fn();lage.pop()};
const punkt=(p,n,c,o,b,art)=>{topf.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],o,b[0],b[1],b[2],b[3],art)};
const kreuz=(a,b,c)=>{const u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;return n.map(x=>x/l)};
/* Flaeche aus Ecken (nach aussen gerichtet, bezogen auf mitte) */
/* Woraus etwas ist, steht bei Koerpern und Boden im vierten Farbwert: 1 glatt, 2 Ziegel, 3 Bretter quer, 4 Glas, 5 Dachpfannen, 6 Stroh, 8 Wellblech, 9 Bretter senkrecht.
   11 Lack, 12 Haustein, 13 Schnee. Am Boden: 1 Wiese und Erde, 2 Asphalt, 3 Platten, 4 Sand, 5 Kies, 6 Schnee */
let STOFF=1,BELAG=new Map();const aus=(s,fn)=>{const a=STOFF;STOFF=s;fn();STOFF=a};
const fl=(p,f,art=0,o=art===0?STOFF:art===7?JZ.schnee?BELAG.get(f)??6:f===F.sand?4:f===F.strasse?2:BELAG.get(f)??1:1,uv=null)=>{const c=farbe(f);let n=kreuz(p[0],p[1],p[2]);const m=[0,1,2].map(k=>p.reduce((s,q)=>s+q[k],0)/p.length-mitte[k]);if(n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0)n=n.map(x=>-x);n=nach(n);const w=p.map(q=>wo(...q));for(let k=1;k<w.length-1;k++)for(const q of [0,k,k+1])punkt(w[q],n,c,o,uv?[0,0,...uv[q]]:[0,0,0,0],art)};
const kasten=(x,y,z,b,h,t,f,oben)=>{const a=x-b/2,c=x+b/2,d=z-t/2,e=z+t/2,u=y+h;mitte=[x,y+h/2,z];fl([[a,y,e],[c,y,e],[c,u,e],[a,u,e]],f);fl([[a,y,d],[c,y,d],[c,u,d],[a,u,d]],f);fl([[a,y,d],[a,y,e],[a,u,e],[a,u,d]],f);fl([[c,y,d],[c,y,e],[c,u,e],[c,u,d]],f);fl([[a,u,d],[c,u,d],[c,u,e],[a,u,e]],oben||f)};
/* Satteldach, First entlang x; giebel = Farbe der Giebelwand */
const dach=(x,y,z,b,h,t,f,giebel,ue=.5)=>{const a=x-b/2,c=x+b/2,d=z-t/2,e=z+t/2,u=y+h,k=ue*h/(t/2),A=a-ue*.7,C=c+ue*.7,q=.22;mitte=[x,y,z];if(giebel){fl([[a,y,d],[a,y,e],[a,u,z]],giebel);fl([[c,y,d],[c,y,e],[c,u,z]],giebel)}
  for(const [s,g] of [[e+ue,1],[d-ue,-1]]){fl([[A,y-k+q,s],[C,y-k+q,s],[C,u+q,z],[A,u+q,z]],f);fl([[A,y-k,s],[C,y-k,s],[C,y-k+q,s],[A,y-k+q,s]],f);for(const X of [A,C])fl([[X,y-k,s],[X,y-k+q,s],[X,u+q,z],[X,u,z]],f)}};
const rohr=(x,y,z,r1,r2,h,f,n=12,deckel=true)=>{mitte=[x,y+h/2-1e3*(r2<.01?1e-3:0),z];const p=k=>[Math.cos(k/n*6.2832),Math.sin(k/n*6.2832)];for(let k=0;k<n;k++){const [a,b]=p(k),[c,d]=p(k+1);fl(r2<.01?[[x+a*r1,y,z+b*r1],[x+c*r1,y,z+d*r1],[x,y+h,z]]:[[x+a*r1,y,z+b*r1],[x+c*r1,y,z+d*r1],[x+c*r2,y+h,z+d*r2],[x+a*r2,y+h,z+b*r2]],f)}if(deckel&&r2>.01)fl(Array.from({length:n},(_,k)=>[x+p(k)[0]*r2,y+h,z+p(k)[1]*r2]),f)};
const stab=(a,b,r,f,art=0,n=4)=>{const d=b.map((x,k)=>x-a[k]),l=Math.hypot(...d)||1,e=d.map(x=>x/l),h=Math.abs(e[1])>.9?[1,0,0]:[0,1,0],u=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]],ul=Math.hypot(...u),U=u.map(x=>x/ul),V=[e[1]*U[2]-e[2]*U[1],e[2]*U[0]-e[0]*U[2],e[0]*U[1]-e[1]*U[0]];mitte=a.map((x,k)=>(x+b[k])/2);
  const p=(q,k)=>q.map((x,i)=>x+(Math.cos(k/n*6.2832)*U[i]+Math.sin(k/n*6.2832)*V[i])*r);for(let k=0;k<n;k++)fl([p(a,k),p(a,k+1),p(b,k+1),p(b,k)],f,art)};
/* Immer zur Kamera gedreht: Scheiben, Leute, Scheine */
const schild=(x,y,z,pts,f,art=5,o=1)=>{const w=wo(x,y,z),c=farbe(f);for(let k=1;k<pts.length-1;k++)for(const q of [pts[0],pts[k],pts[k+1]])punkt(w,[0,0,0],c,o,[q[0],q[1],q[2]||0,q[3]||0],art)};
const KR=n=>Array.from({length:n},(_,k)=>[Math.cos(k/n*6.2832),Math.sin(k/n*6.2832)]),K14=KR(16),K8=KR(9);
const scheibe=(x,y,z,r,f,art=5,o=1)=>schild(x,y,z,(r>.5?K14:K8).map(([a,b])=>[a*r,b*r]),f,art,o);
let klar=[]; // durchscheinend, kommt zuletzt
const durch=fn=>{const t=topf;topf=klar;fn();topf=t};
/* Lampen fuer das Startbild: jeder Schein ist dort auch ein echtes Licht. st = Staerke; ketten und Fenster melden sich gesammelt an */
let LAMPEN=[],stumm=false,FEINBAU=false;const lampe=(x,y,z,st,f=WARM)=>{st*=1-.8*reihe(U.a,[[0,0],[12,1]]);if(st>.02)LAMPEN.push({p:wo(x,y,z),st,f:farbe(f)})};
const schein=(x,y,z,r,o,f=WARM)=>{if(!stumm)lampe(x,y,z,o*Math.min(r,4),f);schein2(x,y,z,r,o,f)},schein2=(x,y,z,r,o,f)=>durch(()=>schild(x,y,z,[[-r,-r,-1,-1],[r,-r,1,-1],[r,r,1,1],[-r,r,-1,1]],f,2,o));
const lache=(x,z,r,o,f=WARM,y=.04)=>durch(()=>{const c=farbe(f),e=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[wo(x+a*r,y,z+b*r),[0,0,a,b]]);for(const k of [0,1,2,0,2,3])punkt(e[k][0],[0,1,0],c,o,e[k][1],2)});
const strahl=(a,b,w1,w2,f,o)=>durch(()=>{const A=wo(...a),B=wo(...b),c=farbe(f),e=[[A,-w1,0],[A,w1,0],[B,w2,1],[B,-w2,1]];for(const k of [0,1,2,0,2,3])punkt(e[k][0],[0,0,0],c,o,[e[k][1],0,e[k][1]/(e[k][2]?w2:w1),e[k][2]],3)});

/* ---------- Bausteine ---------- */
let F,U; // Farben und Umstaende (Sonne, Mond, Licht)
const an=(s,art="haus")=>lichtAn(s,art),neuF=(z,a,f=F.n)=>farb(f,z,a);
/* Fenster in der Wand z = d, nach +z gerichtet */
const fen=(x,y,b,h,d,e,{rahmen=F.hell,spr=1,quer=1,rand=.1}={})=>{mitte=[0,y,-99];if(rahmen)fl([[x-b/2-rand,y-rand,d+.03],[x+b/2+rand,y-rand,d+.03],[x+b/2+rand,y+h+rand,d+.03],[x-b/2-rand,y+h+rand,d+.03]],rahmen);const L=e?F.L:0,q=mi(hx(F.glas),hx(F.w),L);fl([[x-b/2,y,d+.05],[x+b/2,y,d+.05],[x+b/2,y+h,d+.05],[x-b/2,y+h,d+.05]],q,e&&F.L>.5?1:0,4,[[0,0],[1,0],[1,1],[0,1]]);if(e&&F.L>.5)lampe(x,y+h*.5,d+.7,Math.min(1.5,b*h*.2)*F.L);if(rahmen){const X=b/2+.15,Y=y-rand,q=d+.17;fl([[x-X,Y,d],[x+X,Y,d],[x+X,Y,q],[x-X,Y,q]].map(p=>[p[0],p[1]+.01,p[2]]),rahmen);mitte=[0,y,-99];fl([[x-X,Y-.08,q],[x+X,Y-.08,q],[x+X,Y+.01,q],[x-X,Y+.01,q]],rahmen)}
  const s=.05;for(let k=1;k<=spr;k++){const X=x-b/2+b*k/(spr+1);fl([[X-s,y,d+.07],[X+s,y,d+.07],[X+s,y+h,d+.07],[X-s,y+h,d+.07]],rahmen||F.v)}for(let k=1;k<=quer;k++){const Y=y+h*k/(quer+1);fl([[x-b/2,Y-s,d+.07],[x+b/2,Y-s,d+.07],[x+b/2,Y+s,d+.07],[x-b/2,Y+s,d+.07]],rahmen||F.v)}};
/* Glied: runder Koerper von a nach b, immer zur Kamera gedreht. uv traegt die Woelbung, der vierte Farbwert, wie weit er nach vorn steht (in Metern) */
const KAPPE=[0,60,120,180].map(w=>[Math.cos(w*G),Math.sin(w*G)]);
const glied=(w,a,b,ra,rb,c,vor)=>{let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const e=(m,r,v)=>KAPPE.map(([p,q])=>{const X=-dy*p+v*dx*q,Y=dx*p+v*dy*q;return [m[0]+X*r,m[1]+Y*r,X,Y]}),A=e(a,ra,-1),B=e(b,rb,1),d=(p,q,r)=>{for(const k of [p,q,r])punkt(w,[0,0,0],c,vor,k,9)};d(A[0],A[1],A[2]);d(A[0],A[2],A[3]);d(A[0],A[3],B[3]);d(A[0],B[3],B[0]);d(B[0],B[1],B[2]);d(B[0],B[2],B[3])};
/* f = [Farbe, Staerke]: Licht einer Buehne auf den Leuten.
   Leute: Kleidung nach Jahreszeit, Haltung, Frisur. h unter 1,5 m sitzt. arm: 1 einer hoch, 2 beide. seite: 0 gemischt, 1 von vorn, 2 von hinten. gang = Schritt beim Gehen */
const KLEID=[[62,84,116],[158,58,52],[78,104,84],[206,164,88],[94,74,112],[52,58,70],[176,104,66],[226,218,202],[70,120,128],[118,124,130],[196,146,146],[40,44,52]],HOSE=[[58,74,102],[46,50,60],[120,106,86],[74,78,84],[84,98,126]],HAUT=[[232,190,162],[214,164,130],[176,124,92],[126,84,62]],HAAR=[[44,32,28],[82,54,36],[132,92,54],[196,158,98],[30,28,32],[148,142,138]];
const mensch=(x,z,h=1.75,f=F.v,arm=0,y=0,seite=0,gang=null)=>{const s=Math.abs(Math.round(x*37+z*91+h*50)),n=k=>zufall(s*1.37+k*7.7),w=wo(x,y,z),sitzt=h>=1.25&&h<1.5,H=sitzt?h/.8:h,ab=sitzt?.2:0,kalt=JZ.n==="winter"&&!ORTE[ort]?.warm&&Math.abs(LAGE[0])>28||polar(),heiss=!kalt&&(JZ.n==="sommer"||ORTE[ort]?.warm||Math.abs(LAGE[0])<24),
  fb=(l,k)=>{const q=l[Math.floor(n(k)*l.length)],c=farbe(farb(F.n,q,.62));return Array.isArray(f)?c.map((x,i)=>x+f[1]*f[0][i]*(.25+q[i]/255)):c},ob=fb(KLEID,1),ho=fb(HOSE,2),ha=fb(HAUT,3),hr=fb(HAAR,4),schuh=farbe(farb(F.n,[44,40,42],.6)),rueck=seite===2||!seite&&n(5)<.38,dreh=rueck||gang!==null?0:(n(6)-.5)*.024,b=(.92+.16*n(7))*(gang===null?1:.72),lang=n(8)<.45,kurz=heiss&&n(9)<.6,rock=heiss&&lang&&n(10)<.5,dick=kalt?1.14:1,last=(n(11)-.5)*.03;
  const g=(a,c,ra,rb,col,vor)=>glied(w,[a[0]*H,a[1]*H],[c[0]*H,c[1]*H],ra*H,rb*H,col,vor),v=rueck?-1:1;
  for(const k of [-1,1]){let p=[k*.044*b+last,.475-ab],q,r;if(sitzt){q=[k*.07*b,.29];r=[k*(.062+.02*n(12)),.045];if(!rueck)g(p,q,.052,.047,rock?ob:ho,.3)}else if(gang!==null){const u=Math.sin(gang)*k,c=Math.max(0,Math.cos(gang)*k);q=[u*.05+.012,.27];r=[u*.115-c*.05,.045+c*.035]}else{q=[k*(.05+.008*n(12))*b+last*.5,.265];r=[k*(.052+.022*n(13))*b,.045]}
    if(!sitzt||rueck)g(p,q,.05*dick,.036,rock?ob:ho,.04*k);g(q,r,.036,.026,kurz||rock?ha:ho,sitzt&&!rueck?.32:.03*k);g([r[0],.02],[r[0]+(gang===null?k*.012:.03),.017],.023,.019,schuh,.1)}
  const u=c=>[c[0]+last*(1-(c[1]-.47)*2.2),c[1]-ab];g(u([-.024*b,.485]),u([.024*b,.485]),.06*dick,.06*dick,rock||kalt?ob:ho,.09);if(rock&&!sitzt)g(u([0,.5]),u([0,.37]),.07,.085,ob,.1);
  g(u([0,.72]),u([0,kalt?.47:.55]),.083*b*dick,(kalt?.082:.068)*b*dick,ob,.12);g(u([-.066*b,.775]),u([.066*b,.775]),.04*dick,.04*dick,ob,.11);
  const glas=!arm&&gang===null&&!rueck&&n(14)<.42;for(const k of [-1,1]){const hoch=arm>1||arm&&k>0,a=u([k*.098*b,.775]);let e,m,vor=.08;if(hoch){e=u([k*(.15+.03*n(15+k)),.86+.03*n(17)]);m=u([k*(.1+.08*n(18+k)),1.02+.05*n(19+k)]);vor=.14}else if(gang!==null){const c=-Math.sin(gang)*k;e=u([c*.045,.625]);m=u([c*.1+.03,.5]);vor=.13*k}else if(glas&&k>0){e=u([.135*b,.64]);m=u([.075,.69]);vor=.24}else if(sitzt&&rueck){e=u([k*.125*b,.65]);m=u([k*.09*b,.62]);vor=-.12}else if(n(20)<(seite===2?.12:.2)){e=u([k*.155*b,.635]);m=u([k*.085*b,.52]);vor=.16}else if(sitzt){e=u([k*.13*b,.63]);m=u([k*.075,.52]);vor=.26}else{e=u([k*(.122+.02*n(21+k))*b,.63]);m=u([k*(.118+.03*n(22+k))*b,.49])}
    g(a,e,.034*dick,.027*dick,ob,vor);g(e,m,.025*dick,.019*dick,heiss?ha:ob,vor+.02);g(m,[m[0],m[1]+(hoch?.012:-.012)],.02,.017,kalt?schuh:ha,vor+.03);if(glas&&k>0)g([m[0]-.004,m[1]+.005],[m[0]-.004,m[1]+.05],.017,.019,farbe(farb(F.n,[232,170,60],.75)),vor+.06)}
  g(u([0,.8]),u([dreh*.5,.87]),.027,.026,ha,.1);const K1=u([dreh,.905]),K2=u([dreh*.8,.94]);g(K1,K2,.043,.05,ha,.16);
  if(kalt&&n(23)<.75){const mu=fb(KLEID,24);g(u([dreh*.6-.016,.96]),u([dreh*.6+.016,.96]),.05,.05,mu,.19);g(u([-.03,.838]),u([.03,.838]),.032,.032,mu,.17)}
  else if(rueck){g(u([0,.945]),u([0,lang?.83:.915]),.06,lang?.05:.052,hr,.2)}
  else{g(u([0,.94]),u([0,lang?.83:.925]),.061,lang?.058:.056,hr,.07);g(u([dreh*.6-.022,.975]),u([dreh*.6+.022,.972]),.028,.026,hr,.18)}
  lache(x,z,.34*H/1.75,.85,"#000000",y+.03)};
const da=s=>zufall(s*1.3+LU.salz)<reihe(LU.std,PROFIL.leute)*.96;
const baum=(x,z,h,s)=>{if(!nimm(x,z,.9,"baum"))return;const alt=JZ;if(JZ.suedlich&&!JZ.schnee&&JZ.dicht<.95&&zufall(s+77)<.55)jzSetzen({...JZ,dicht:1,herbst:0,bluete:0,d:200});baum2(x,z,h,s);jzSetzen(alt)};
const baum2=(x,z,h,s)=>{const f=F.n,st=neuF([90,70,56],.35);if(JZ.dicht<.95){const ast=(p,w,n,l,t,i)=>{const e=[p[0]+Math.cos(w)*Math.cos(n)*l,p[1]+Math.sin(n)*l,p[2]+Math.sin(w)*Math.cos(n)*l];stab(p,e,h*[.022,.013,.008,.005][t],st,0,3);if(t<3)for(let k=0;k<3;k++)ast(e,w+k*2.1+zufall(s+i*3+k),n-(k?.55:.1)+zufall(s+i+k*7)*.25,l*(.62+zufall(s+i*5+k)*.16),t+1,i*3+k+1)};ast([x,0,z],s,1.5,h*.36,0,1)}else stab([x,0,z],[x,h*.6,z],h*.025,st,0,6);
  if(JZ.dicht>.05)for(let k=0;k<13;k++){if(zufall(s+k+31)>JZ.dicht*1.05)continue;const w=zufall(s+k)*6.28,q=k<1?0:.16+zufall(s+k*3)*.15,y=.5+zufall(s+k*5)*.4,r=h*(.15+zufall(s+k*2)*.06)*(.6+.4*JZ.dicht);const c=laubfarbe(Math.abs(Math.round(s*3))+k);const lf=farb(f,c,.5+.25*(y-.5));laub(x+Math.cos(w)*q*h,y*h,z+Math.sin(w)*q*h,r*1.12,lf);for(let i=0;i<2;i++){const v=w+(zufall(s+k*7+i)-.5)*2.4;laub(x+Math.cos(v)*q*h*1.5,y*h+(zufall(s+k+i*11)-.45)*r*1.5,z+Math.sin(v)*q*h*1.5,r*.72,lf)}if(JZ.bluete>.3)for(let b=0;b<4;b++)scheibe(x+Math.cos(w)*q*h*1.1,y*h+(zufall(s+k*b)-.5)*r,z+Math.sin(w)*q*h*1.1+(zufall(s+k+b*9)-.5)*r*1.4,h*.018,farb(f,[255,214,226],.95))}};
const tanne=(x,z,h,s=0,f=F.n)=>{if(!DINGE.some(d=>d.r===2.6&&Math.hypot(wo(x,0,z)[0]-d.x,wo(x,0,z)[2]-d.z)<.1)&&!nimm(x,z,1.1,"baum"))return;const g=farb(f,[62,104,76],.42);rohr(x,0,z,h*.028,h*.02,h*.2,farb(f,[90,66,50],.4),6);for(let k=0;k<6;k++){const u=k/6,y=h*(.1+u*.76),r=h*.225*(1-u*.86),a=h*(.25-.09*u),n=11,p=(i,q,v)=>{const w=(i+k*.5)/n*6.2832,e=q*(i%2||q<.1?1:.8);return [x+Math.cos(w)*r*e,y+v+(i%2?-h*.018:0)*(q>.1?1:0),z+Math.sin(w)*r*e]};for(let i=0;i<n;i++){mitte=[x,y-h*.1,z];fl([p(i,1,0),p(i+1,1,0),[x,y+a,z]],JZ.schnee&&zufall(s+i+k*5)<.62?misch(JZ.sn,g,.12):misch(g,F.v,.18*zufall(s+k*3+i)));mitte=[x,y+h,z];fl([p(i,1,0),p(i+1,1,0),[x,y+a*.25,z]],misch(g,F.v,.45))}}};
const birnen=(a,b,tief,n,s,k=1)=>{const p=u=>a.map((x,i)=>x+(b[i]-x)*u-(i===1?tief*4*u*(1-u):0)),e=festAn(s),art=lichtArt(s);if(e)for(const u of [.17,.5,.83]){const m=p(u);lampe(m[0],m[1]-.2,m[2],n*.09*k*F.L,LICHT[art[0]])}stumm=true;for(let i=0;i<8;i++)stab(p(i/8),p((i+1)/8),.025,F.v,0,3);for(let i=0;i<n;i++){const q=p((i+.5)/n),c=LICHT[art[i%art.length]];scheibe(q[0],q[1]-.12,q[2],.09*k,e?c:F.kante,1);if(e)schein(q[0],q[1]-.12,q[2],.75*k,.55*F.L,c)}stumm=false};
const laterne=(x,z,h=4.6)=>{belegt(x,z,.1,"laterne");const e=U.a<1.5;stab([x,0,z],[x,h,z],.07,F.v,0,6);rohr(x,h,z,.16,.3,.55,e?F.w:F.glas,6);rohr(x,h+.55,z,.42,0,.35,F.v,6);if(e){schein(x,h+.3,z,3,.75);lache(x,z,4.5,.45)}};
/* Haeuser mit Farbe: Putz, Ziegel, Fensterlaeden, Tuer, Schornstein; dc nur fuer Strohdaecher */
const PUTZ=[[244,222,176],[236,178,120],[222,140,108],[246,236,212],[186,208,196],[238,204,104],[168,194,218],[226,160,150]],ZIEGEL=[[186,84,56],[168,74,54],[198,104,64],[134,80,70],[102,104,122]],LADEN=[[52,116,96],[60,104,160],[168,66,54],[126,84,58]];
const haus=(x,z,dreh,b,h,t,s,wand,dc,nah=false)=>{if(!nimm(x,z,Math.min(b,t)*.62,"haus"))return;const q=n=>Math.floor(zufall(s*1.7+n)*97),w=farb(F.mt,PUTZ[q(1)%8],.62),d2=JZ.schnee?JZ.sn:dc===F.stroh?dc:farb(F.n,ZIEGEL[q(2)%5],.62),la=farb(F.n,LADEN[q(3)%4],.65);bei(x,z,dreh,()=>{kasten(0,0,0,b,h,t,w);aus(dc===F.stroh?6:JZ.schnee?13:5,()=>dach(0,h,0,b,h*.5,t,d2,null,.45));mitte=[0,h,0];for(const q of [-b/2,b/2])fl([[q,h,-t/2],[q,h,t/2],[q,h*1.5,0]],w);aus(2,()=>kasten(b*.27,h+h*.16,t*.12,.8,h*.46,.8,F.stein));if(JZ.n==="winter"&&nah&&zufall(s+6)<.5||U.a<2&&zufall(s+8)<.2)for(let k=0;k<3;k++)dunst(b*.27+k*.5,h*1.68+k*.9,t*.12,.6+k*.4,.55+k*.35,misch(U.c.h,[255,255,255],.3*U.hellTag),.4-.09*k);
  kasten(0,0,t/2+.03,1.1,2.2,.1,la);for(const [d,tt,sp] of [[0,t/2,b],[180,t/2,b],[90,b/2,t],[270,b/2,t]])bei(0,0,d,()=>{for(let c=0;c<Math.floor(sp/3);c++)for(let r=0;r<Math.floor(h/2.6);r++){const X=-sp/2+1.6+c*3,e=an(s+d+c*13+r*7);if(d===0&&r===0&&Math.abs(X)<1.25)continue;fen(X,1+r*2.6,1.1,1.3,tt,e,{rahmen:nah?F.hell:null,spr:0,quer:0,rand:.09});if(nah&&d%180===0)for(const m of [-1,1])kasten(X+m*.92,1+r*2.6,tt+.04,.46,1.3,.06,la)}});
  if(nah&&dc!==F.stroh&&advent()&&zufall(s+12)<.5){const e=LU.hoch<4,ar=lichtArt(s);for(let k=0;k<11;k++){const X=-b/2+.3+k*(b-.6)/10;scheibe(X,h-.32,t/2+.55,.075,e?LICHT[ar[k%ar.length]]:F.hell,1);if(e&&k%2)schein(X,h-.32,t/2+.55,.6,.45,LICHT[ar[k%ar.length]])}}})};
/* Rundum: Huegel und Ferne in jeder Himmelsrichtung anders, daran sieht man die Drehung */
const ring=(r,y,hub,s,f,n=90,von=0,bis=360)=>{mitte=[0,-1e4,0];const h=k=>{const w=k/n*6.2832;return y+hub*(.5+.28*Math.sin(w*3+s)+.2*Math.sin(w*7+s*2)+.12*Math.sin(w*13+s*3))};for(let k=0;k<n;k++){const a=k/n*360,b=(k+1)/n*360;if(a<von||a>=bis)continue;const [p,q]=richt(a),[u,v]=richt(b),r1=von||bis<360?reihe(a,[[von,0],[von+18,1],[bis-18,1],[bis,0]]):1,r2=von||bis<360?reihe(b,[[von,0],[von+18,1],[bis-18,1],[bis,0]]):1;fl([[p*r,-3,q*r],[u*r,-3,v*r],[u*r,h(k+1)*r2,v*r],[p*r,h(k)*r1,q*r]],f,8)}};
let grund=[],wasser=[],nasses=[];
const boden=(pts,f,art=7)=>{if(art===5)art=7;const t=topf;topf=art===4?wasser:grund;mitte=[0,-1e4,0];fl(pts,f,art);if(FEINBAU&&art!==4){const o=grund.at(-6);if(o>1.5&&o<5.5&&o!==4){topf=nasses;fl(pts,f,art)}}topf=t};
const wiese=(f,r=900)=>{for(let k=0;k<24;k++){const [a,b]=richt(k*15),[c,d]=richt(k*15+15);boden([[0,0,0],[a*r,0,b*r],[c*r,0,d*r]],f)}};
const fleck=(x,z,r,f,s=1)=>boden(KR(20).map(([a,b],k)=>[x+a*r*(1+.12*Math.sin(k*2+s)),0,z+b*r*(1+.12*Math.cos(k*3+s))]),f);
/* Wege und Plaetze merken: Baeume, Haeuser und Laternen fragen vorher nach: nichts mitten auf dem Asphalt */
let WEGE=[],DINGE=[];
const abWeg=(X,Z,w)=>{const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],t=Math.max(0,Math.min(1,((X-w.a[0])*dx+(Z-w.a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(X-w.a[0]-dx*t,Z-w.a[1]-dz*t)-w.br/2};
const aufWeg=(x,z,r=0,geh=true)=>{const [X,,Z]=wo(x,0,z);return WEGE.some(w=>(geh||!w.geh)&&abWeg(X,Z,w)<r)};
const belegt=(x,z,r,art="ding")=>{const [X,,Z]=wo(x,0,z);DINGE.push({x:X,z:Z,r,art})};
/* true = Platz ist frei und ab jetzt vergeben */
const nimm=(x,z,r,art)=>{const [X,,Z]=wo(x,0,z);if(aufWeg(x,z,r)||DINGE.some(d=>Math.hypot(X-d.x,Z-d.z)<r+d.r))return false;DINGE.push({x:X,z:Z,r,art});return true};
const weg=(x1,z1,x2,z2,b,f,geh=false)=>{if(geh!==null){const p=wo(x1,0,z1),q=wo(x2,0,z2);WEGE.push({a:[p[0],p[2]],b:[q[0],q[2]],br:b,geh})}const l=Math.hypot(x2-x1,z2-z1),u=-(z2-z1)/l*b/2,v=(x2-x1)/l*b/2;boden([[x1+u,0,z1+v],[x2+u,0,z2+v],[x2-u,0,z2-v],[x1-u,0,z1-v]],f)};
const tupfen=()=>{const flach=JZ.herbst>.25;const l=JZ.schnee?[]:JZ.n==="fruehling"?[[255,236,150],[255,205,220]]:JZ.n==="sommer"?[[250,210,90],[214,84,70]]:JZ.herbst>.25?HERBST.slice(0,3):[];const n=JZ.n==="herbst"?170:90;if(l.length)for(let k=0;k<n;k++){const w=zufall(k+400)*6.28,r=9+zufall(k+500)*19;if(!flach&&aufWeg(Math.cos(w)*r,Math.sin(w)*r,.3))continue;boden(KR(5).map(([a,b])=>[Math.cos(w)*r+a*.09,0,Math.sin(w)*r+b*.09]),farb(F.v,l[k%l.length],1))}};

/* ---------- Orte. d und auge = Abstand und Augenhoehe vor dem Motiv, bewegt = was sich in jedem Bild aendert ---------- */
let OSTEN=180; // vorn zeigt zum Betrachter der Karte: noerdlich des Aequators nach Norden, suedlich nach Sueden

const ORTE={
pub:{name:"Zur Laterne",wo:"neu",lage:[35,14.5],d:29,auge:3.1,huegel:26,teich:155,rad:58,kern:[0,4,6],fein:true,moment:24.3,haus:[-7.5,6.45,-5.2,7.05,.15],bau(){
  wiese(F.bo);ring(620,18,46,1,F.f);ring(430,7,20,4,F.fern);belegt(0,0,8.4);bei(0,0,OSTEN,dorf);tupfen();
  bei(0,0,OSTEN,()=>{ // vorn = +z
    // Haus
    const zi=F.stein,dk=F.v,dc=JZ.schnee?JZ.sn:neuF([84,80,98],.5),B=11.6,T=9,H=7.1;
    const hs=farb(F.n,[222,206,176],.6);aus(2,()=>{kasten(0,0,0,B,H,T,zi);mitte=[0,H,0];for(const q of [-B/2,B/2])fl([[q,H,-T/2],[q,H,T/2],[q,H+3.9,0]],zi)});aus(JZ.schnee?13:FEINBAU?5:1,()=>dach(0,H,0,B,3.9,T,dc,null,.55));kasten(0,H-.42,0,B+.26,.16,T+.26,hs);kasten(0,H-.26,0,B+.5,.18,T+.5,hs);if(!JZ.schnee&&!FEINBAU)ziegel(H,B,3.9,T,.55,k=>{const z=zufall(k*1.3);return neuF(z<.05?[96,104,86]:z<.4?[98,92,102]:z<.7?[112,94,92]:[86,88,102],.6)});if(advent())for(const s2 of [-1,1])birnen([-6,H-.5,s2*5.15],[6,H-.5,s2*5.15],.22,18,s2+44,1);bei(-1.6,0,0,()=>{schild(0,H+3.95,0,[[-.16,0],[.2,0],[.17,.34],[.02,.46],[-.12,.36]],F.v);schild(0,H+3.95,0,[[-.13,.36],[.08,.36],[.1,.62],[.05,.56],[-.09,.56],[-.14,.62]],F.v)});for(const x of [-4.6,4.6]){aus(2,()=>kasten(x,9.2,-.9,1.1,3.3,1.1,zi,JZ.schnee?JZ.sn:zi));kasten(x,12.2,-.9,1.35,.2,1.35,hs);for(const q of [-.25,.25])rohr(x+q,12.5,-.9,.15,.13,.5,dk,6)}
    // Vorderseite
    const wi=an(400,"wirt"),g=F.gruen;aus(11,()=>{kasten(0,0,T/2+.15,B+.1,3.3,.3,g);kasten(0,3.2,T/2+.3,B+.5,.85,.6,g)});kasten(0,4.05,T/2+.34,B+.7,.09,.74,hs);if(JZ.schnee)kasten(0,4.14,T/2+.34,B+.66,.07,.7,JZ.sn);const v=T/2+.31;
    for(const y of [3.24,3.98]){kasten(0,y,T/2+.62,B+.5,.07,.05,F.gold)}for(const x of [-3.6,3.6])kasten(x,3.6,T/2+.62,3,.1,.05,F.gold);scheibe(0,3.65,T/2+.7,.33,F.gold,0);scheibe(0,3.65,T/2+.74,.25,g,0);
    for(const x of [-3.5,3.5]){fen(x,.95,3.6,1.95,v,wi,{rahmen:F.gold,spr:3,quer:1,rand:.08});kasten(x,.82,T/2+.45,3.9,.12,.3,F.gold);if(wi)for(let k=0;k<4;k++)if(da(205+k+x*9)){const X=x-1.3+k*.85,h=1.1+zufall(k+x)*.25;mitte=[0,0,-99];fl([[-.21,0],[.21,0],[.25,h*.36],[.2,h*.5],[.07,h*.56],[-.07,h*.56],[-.2,h*.5],[-.25,h*.36]].map(([a,b])=>[X+a,.98+b,v+.055]),F.n,5);fl(K8.map(([a,b])=>[X+a*.12,.98+h*.56+.13+b*.155,v+.056]),F.n,5)}}
    for(const q of [-1,1])stab([-6.15,H-.46,q*5.08],[6.15,H-.46,q*5.08],.085,dk,0,8);for(const x of [-5.62,5.62]){stab([x,H-.5,5.04],[x,H-.85,T/2+.1],.05,dk,0,6);stab([x,H-.85,T/2+.1],[x,4.1,T/2+.1],.05,dk,0,6)}
    aus(12,()=>{kasten(0,0,T/2+.75,2.3,.1,.9,hs);kasten(0,.1,T/2+.6,1.9,.08,.6,hs)});for(const x of [-.4,.4]){kasten(x,.28,T/2+.4,.56,.5,.04,farb(dk,[90,60,44],.3));scheibe2(x*.2,1.2,T/2+.44,.045,F.gold)}
    kasten(0,0,T/2+.32,1.7,2.95,.1,dk);fen(-.4,.9,.6,1.8,T/2+.38,wi,{rahmen:null,spr:0,quer:0});fen(.4,.9,.6,1.8,T/2+.38,wi,{rahmen:null,spr:0,quer:0});
    for(let k=0;k<4;k++){const X=-4.2+k*2.8;fen(X,4.75,1.25,1.6,T/2,an(21+k));kasten(X,6.46,T/2+.06,1.75,.24,.14,hs);kasten(X,6.46,T/2+.1,.26,.3,.16,hs)}for(const x of [-5.72,-1.38,1.38,5.72]){kasten(x,0,T/2+.38,.34,3.2,.2,g);kasten(x,0,T/2+.42,.42,.35,.24,g);kasten(x,3.02,T/2+.42,.42,.16,.24,F.gold)}for(const x of [-3.55,3.55])for(const q of [-1.05,0,1.05])kasten(x+q,.2,T/2+.32,.86,.5,.05,farb(g,[0,0,0],.18));
    if(wi&&U.a<4){for(const x of [-3.5,0,3.5]){stab([x,4.1,T/2+.5],[x,4.35,T/2+1],.03,dk);schein(x,4,T/2+1.1,1.9,.55*F.L)}lache(0,T/2+3,7,.55*F.L)}
    for(const x of [-5.6,5.6]){stab([x,3.2,T/2+.6],[x,3.2,T/2+1.5],.04,dk);for(let k=0;k<6;k++)if(!JZ.schnee)laub(x+(zufall(k)-.5)*.5,2.65+zufall(k+4)*.3,T/2+1.4+(zufall(k+8)-.5)*.4,.2,k%2?neuF([90,140,70],.6):k%3?F.rot:F.gold)}
    for(const [x,z] of [[3.4,8.4],[6.2,7.6],[-4.6,8.2]]){rohr(x,0,z,.42,.5,.5,neuF([120,80,52],.5),9,false);rohr(x,.5,z,.5,.42,.5,neuF([120,80,52],.5),9);rohr(x,.47,z,.52,.52,.07,F.gold,9,false)}
    if(da(223))mensch(4.3,8.6);if(da(224))mensch(2.6,8.9,1.68);if(da(225))mensch(-3.7,8.5,1.8);if(da(226))mensch(-5.4,8.7,1.7);
    // Seite rechts: Giebel mit Leuchtschild und Bank
    bei(0,0,90,()=>{const w=B/2;for(const z of [-2.4,2.4])fen(z,4.7,1.2,1.6,w,an(47));fen(0,8.3,1,1.1,w,an(52),{quer:0});const e=neonAn(11)&&U.a<8,r=1.35;mitte=[0,0,-99];fl(KR(26).map(([a,b])=>[a*r,2.35+b*r,w+.05]),dk);const pt=KR(26).map(([a,b])=>[a*1.18,2.35+b*1.18,w+.12]);pt.forEach((q,k)=>stab(q,pt[(k+1)%26],.045,e?"#ffd06b":F.kante,e?1:0,4));
      const kr=e?"#ff9d5a":F.kante;for(const [a,b] of [[[-.45,1.7],[-.45,2.85]],[[.3,1.7],[.3,2.85]],[[-.45,1.7],[.3,1.7]],[[.3,2.6],[.7,2.5]],[[.7,2.5],[.7,2]],[[.7,2],[.3,1.95]]])stab([a[0],a[1],w+.13],[b[0],b[1],w+.13],.05,kr,e?1:0);for(const x of [-.4,-.08,.22])scheibe(x,2.95,w+.15,.24,e?"#fff0d0":F.hell,e?1:5);if(e){schein(0,2.35,w+.4,3.4,.2+.5*U.nacht,"#ffb45a");lache(0,w+2,4,.35*U.nacht,"#ffb45a")}
      kasten(3,.42,w+.7,2.2,.1,.5,F.balk);kasten(3,.6,w+.45,2.2,.5,.08,F.balk);for(const x of [2.1,3.9])kasten(x,0,w+.7,.1,.45,.45,dk);if(da(231))mensch(2.7,w+.8,1.4)});
    // Seite links: Treppe und Efeu
    bei(0,0,270,()=>{const w=B/2;fen(2.6,4.7,1.2,1.6,w,an(47,"haus"));fen(0,8.3,1,1.1,w,an(52),{quer:0});fen(2.6,1.1,1.5,1.5,w,wi);kasten(-2.4,3.55,w+.7,1.9,.14,1.4,F.balk);kasten(-2.4,3.7,w+.06,1.1,2.2,.1,F.balk);for(let k=0;k<12;k++)kasten(-1.3+k*.36,3.3-k*.28,w+.7,.38,.1,1.2,F.balk);stab([-1.3,4.5,w+1.3],[2.9,1.2,w+1.3],.04,dk);stab([-3.3,4.6,w+1.35],[-1.3,4.6,w+1.35],.04,dk);for(const x of [-3.3,-1.4])stab([x,0,w+1.3],[x,4.6,w+1.3],.05,dk);
      if(!JZ.schnee&&JZ.dicht>.2)for(let k=0;k<46;k++){const y=zufall(k+60)*6.4,x=3.9+(zufall(k+61)-.5)*(1.9-y*.16);mitte=[0,0,-99];fl(K8.map(([a,b])=>[x+a*.34,y+b*.34,w+.02+k*.0015]),farb(F.n,laubfarbe(k),.42))}});
    // Rueckseite: Kueche, Terrasse, Lichterkette
    bei(0,0,180,()=>{const w=T/2;kasten(-3.6,0,w+1.4,4.2,2.7,2.8,F.putz);mitte=[-3.6,0,w];fl([[-5.9,2.6,w+3],[-1.3,2.6,w+3],[-1.3,3.7,w],[-5.9,3.7,w]],dc);rohr(-4.6,3,w+1.3,.16,.16,1.9,dk,6);fen(-3.6,1,1.8,1.1,w+2.8,wi,{rahmen:dk});kasten(-.2,0,w+.05,1.1,2.3,.1,F.balk);fen(-.2,1.2,.6,.8,w+.1,wi,{rahmen:null,spr:0,quer:0});for(let k=0;k<4;k++)fen(-4.2+k*2.8,4.75,1.25,1.6,w,an(71+k));fen(3,1,2.2,1.6,w,wi,{spr:2});
      kasten(2.6,0,w+4,8,.16,7.6,F.balk);for(let k=0;k<13;k++)kasten(2.6,.165,w+.5+k*.59,8,.01,.05,dk);const pf=[[-1.2,w+7.6],[2.6,w+7.6],[6.4,w+7.6],[6.4,w+3.6]];for(const [x,z] of pf)stab([x,0,z],[x,3.7,z],.06,dk);for(const [a,b] of [[0,1],[1,2],[2,3]])birnen([pf[a][0],3.7,pf[a][1]],[pf[b][0],3.7,pf[b][1]],.35,7,41+a);birnen([-1.2,3.7,w+7.6],[1.2,4.4,w+.1],.5,10,51);birnen([6.4,3.7,w+3.6],[4.6,4.4,w+.1],.3,6,52);
      for(const [x,z,f,s] of [[.4,w+2.6,F.rot,1],[4.6,w+2.6,F.gold,2],[1.1,w+5.8,F.gold,3],[5,w+5.8,F.rot,4]]){rohr(x,.16,z,.06,.06,.75,dk,5);rohr(x,.9,z,.6,.6,.07,F.balk,10);if(!JZ.schnee&&s!==2){stab([x,.9,z],[x,2.7,z],.04,dk);rohr(x,2.35,z,1.5,0,.6,f,8)}for(const [q,u] of [[-.95,0],[.95,.1],[0,.95]]){kasten(x+q,.16,z+u,.42,.45,.42,dk);if(da(240+s*7+q*3+u))mensch(x+q,z+u,1.42,F.v,0,.2)}if(festAn(60+s))schein(x,1.15,z,.8,.7*F.L)}
      if(wi&&U.a<4)lache(2.6,w+4,6.5,.5*F.L,WARM,.2)});
    for(let k=0;k<15;k++)kasten(-10+k*1.5,0,-15.2,.12,1.1,.1,F.balk);kasten(.5,.75,-15.2,21.5,.12,.06,F.balk);
  },0,1.27); // so hoch wie in der Zeichnung
  if(FEINBAU&&WETTER!=="r"&&!JZ.schnee)bei(0,0,OSTEN,()=>{stumm=true;const abend=U.a<2,warm=JZ.n==="sommer"||JZ.d>125&&JZ.d<285;
    if(abend&&warm){for(let k=0;k<26;k++)schein2(-5.5+zufall(k+3)*11,.35+zufall(k+5)*1.5,17+zufall(k+7)*7,.09,.95,"#d8ff7a");for(const x of [-3.5,0,3.5])for(let k=0;k<9;k++)schein2(x+(zufall(k+x)-.5)*1.5,4.5+zufall(k+x+4)*1.3,6+zufall(k+9)*.9,.035,.9,"#ffe9b8")}
    if(!abend&&warm&&U.a<30)for(let k=0;k<40;k++)schein2(-6+zufall(k+3)*12,.5+zufall(k+5)*5,12+zufall(k+7)*10,.035,.5,"#fff6d8");
    if(JZ.n==="herbst"&&JZ.herbst>.3)for(let k=0;k<26;k++){const x=-6+zufall(k+3)*12,y=.4+zufall(k+5)*6,z=9+zufall(k+7)*11,w=zufall(k)*6.28,c=farb(F.n,HERBST[k%3],.8);mitte=[x,y-9,z];fl([[x-.07,y,z],[x,y+.05*Math.sin(w),z+.06],[x+.07*Math.cos(w),y+.06,z],[x,y-.03,z-.06]],c)}stumm=false});
},bewegt(t){dorfBewegt(t)}},
kueste:{name:"Zum Anker",wo:"12 Abende · vor 5 Tagen",lage:[75,19],d:42,auge:3.4,huegel:3,fein:true,haus:[-9.5,10,-7,9.6],bau(){
  for(let k=0;k<24;k++){const [a,b]=richt(k*15),[c,d]=richt(k*15+15);boden([[0,0,0],[a*1500,0,b*1500],[c*1500,0,d*1500]],F.wasser,4)}
  ring(900,20,74,2,F.f,90,8,150);ring(560,6,26,5,F.fern,90,20,118);ring(1100,6,24,8,F.f,90,170,236);
  if(polar())for(let k=0;k<13;k++){const [x,z]=richt(k*28+zufall(k)*16),r=74+zufall(k+7)*160;scholle(x*r,z*r,2+zufall(k+3)*7,4+zufall(k+5)*9,k)}
  for(let k=0;k<16;k++){const [x,z]=richt(48+zufall(k+90)*40),r=470+zufall(k+95)*60;haus(x*r,z*r,k*30,16,12,13,1200+k*17,F.mt,F.n)}
  const gras=JZ.schnee?JZ.sn:farb(F.n,[122,150,88],.42),fels=neuF([128,122,120],.36),N=FEINBAU?52:26,rd=k=>{const w=k/N*6.2832;return 1+.13*Math.sin(w*2+1)+.09*Math.sin(w*5+2)};
  mitte=[0,-2,0];aus(15,()=>{for(const [r1,y1,r2,y2,f] of [[13.4,-.4,11.8,1.1,fels],[11.8,1.1,10.4,1.75,fels],[10.4,1.75,6,2.3,gras],[6,2.3,0,2.5,gras]])for(let k=0;k<N;k++){const [a,b]=richt(k/N*360),[c,d]=richt((k+1)/N*360),q=rd(k),u=rd(k+1);fl([[a*r1*q,y1,b*r1*q],[c*r1*u,y1,d*r1*u],[c*r2*u,y2,d*r2*u],[a*r2*q,y2,b*r2*q]],f,FEINBAU&&f===gras?7:0)}});
  aus(15,()=>{for(let k=0;k<26;k++){const [x,z]=richt(k*14+zufall(k)*9),r=11.6+zufall(k+5)*3;bei(x*r,z*r,k*40,()=>rohr(0,-.4,0,.7+zufall(k+9)*1.1,.25+zufall(k+2)*.4,.8+zufall(k+7)*1.5,fels,5))}});
  bei(0,0,OSTEN,()=>{
    // Leuchtturm
    bei(-2.2,-.6,0,()=>{const h=13,n=5;aus(12,()=>rohr(0,0,0,2.5,2.4,.7,fels,18));for(let k=0;k<n;k++){const r=y=>2.1-.75*y;rohr(0,.6+h*k/n,0,r(k/n),r((k+1)/n),h/n,k%2?F.hell:F.rot,20,false)}rohr(0,h+.6,0,2,2,.22,F.v,18);for(let k=0;k<12;k++){const [a,b]=richt(k*30),[c,d]=richt(k*30+30);stab([a*1.9,h+.8,b*1.9],[a*1.9,h+1.7,b*1.9],.03,F.v,0,3);stab([a*1.9,h+1.7,b*1.9],[c*1.9,h+1.7,d*1.9],.03,F.v,0,3)}
      rohr(0,h+.8,0,1.05,1.05,1.8,U.a<3?F.w:F.glas,10,false);for(let k=0;k<5;k++){const [a,b]=richt(k*72);stab([a*1.08,h+.8,b*1.08],[a*1.08,h+2.6,b*1.08],.05,F.v,0,4)}rohr(0,h+2.6,0,1.45,0,1.3,F.v,12);stab([0,h+3.8,0],[0,h+5,0],.04,F.v);if(U.a<3)schein(0,h+1.7,0,6,.35+.55*U.nacht);
      for(const [w,y] of [[0,2.6],[120,5.6],[240,8.4]])bei(0,0,w,()=>fen(0,y,.55,.95,2.1-.75*y/h,an(31+y),{rahmen:F.v,spr:0,quer:1}));kasten(0,.2,2.15,1.2,2.2,.3,F.balk)},2.3);
    // Haus des Waerters: vorn Tuer und Bank, hinten Schuppen
    bei(4.9,.9,-18,()=>{const wd=F.putz,dc=JZ.schnee?JZ.sn:F.rot;aus(3,()=>kasten(0,-.3,0,6.4,3.1,4.6,wd));aus(JZ.schnee?1:5,()=>dach(0,2.8,0,6.4,2.4,4.6,dc,null,.4));aus(3,()=>{mitte=[0,2.8,0];for(const q of [-3.2,3.2])fl([[q,2.8,-2.3],[q,2.8,2.3],[q,5.2,0]],wd)});aus(2,()=>kasten(1.9,4,-.5,.7,1.9,.7,F.stein));const v=2.3,e=an(33);kasten(-.1,-.2,v+.04,1,2.2,.08,F.blau);fen(-2,.8,1.1,1.1,v,e);fen(2,.8,1.1,1.1,v,e);bei(0,0,180,()=>{fen(1.6,.8,1.1,1.1,v,an(34));kasten(-1.8,-.3,v+.9,2.4,2,1.8,F.balk)});for(const d of [90,270])bei(0,0,d,()=>{fen(0,.8,1.1,1.1,3.2,an(35));fen(0,3.2,.7,.8,3.2,an(36),{spr:0})});if(e&&U.a<4)lache(0,v+1.6,3,.5*F.L);kasten(2.1,.1,v+.7,1.8,.08,.45,F.balk);if(da(35))mensch(-.9,v+1.3,1.75);if(da(36))mensch(.7,v+1.5,1.65);birnen([-3.2,2.6,v+.1],[-4.6,2.9,v+3.6],.3,7,61);stab([-4.6,-.4,v+3.6],[-4.6,2.9,v+3.6],.05,F.v);birnen([-4.6,2.9,v+3.6],[3.2,2.6,v+.1],.6,12,62)},2.3);
    // Steg nach vorn, Klippe nach hinten
    aus(3,()=>{for(let k=0;k<18;k++)kasten(2.2,.75,10+k*.72,1.7,.1,.6,F.balk)});for(let k=0;k<5;k++)for(const s of [-.9,.9])stab([2.2+s,-1.5,10.6+k*2.8],[2.2+s,1.5,10.6+k*2.8],.1,F.v,0,6);laterneKlein(2.9,22.3,.8);
    if(!JZ.schnee)for(let k=0;k<30;k++){const w=zufall(k+40)*6.28,r=4+zufall(k+41)*5.5;laub(Math.cos(w)*r,2.2,Math.sin(w)*r,.16+zufall(k)*.2,farb(F.n,k%4?[122,150,88]:[214,150,190],.5))}
    if(!polar())for(const [x,z,h] of [[-7.4,2.6,3],[-7,-4.4,3.6],[1.6,-7.4,2.6]])bei(x,z,0,()=>{baum(0,0,h,x*3+40)},1.8);
    if(da(38))mensch(2.4,19,1.75,F.v,0,.85);
  });
},bewegt(t){voegel(t,8,24,17,F.hell,.6);bei(0,0,OSTEN,()=>{
    boot3(4.6,15,80,F.rot,1,t);for(const [w,q,d,f,s] of [[15,68,30,F.blau,2],[78,84,140,F.gruen,3.4],[131,64,250,F.rot,5],[204,90,60,F.blau,7],[262,72,190,F.gruen,9],[318,82,100,F.rot,11]]){const [x,z]=richt(w);boot3(x*q,z*q,d,f,s,t)}
  });if(U.a<3)bei(0,0,OSTEN,()=>bei(-2.2,-.6,0,()=>{for(const s of [0,180]){const [x,z]=richt(t*14+s);strahl([0,14.7,0],[x*95,14.2,z*95],.35,7,"#fff2c8",.12+.5*U.nacht)}},2.3))}},
festival:{name:"Open Air",wo:"neu",lage:[-35,18.5],d:36,auge:4.2,huegel:24,rad:40,fein:true,erde:true,haus:[-11.6,11.6,-4.6,5.9],bau(){
  const auf=1-(1-reihe(LU.std,PROFIL.buehne));
  wiese(F.bo);ring(640,16,44,7,F.f);ring(340,8,18,9,F.fern);tupfen();
  bei(0,0,OSTEN,()=>{const dk=F.v,B=15,T=8,eis=F.n;
    const erde=neuF([120,104,78],.3);if(FEINBAU&&!JZ.schnee)for(let k=0;k<9;k++){const f=farb(F.bo,[138,122,98],.8*(k+1)/9);BELAG.set(f,k<5?1:5);fleck(0,15,25-k*1.25,f,3+k*.35)}else fleck(0,14,15,erde,3);weg(-18,-14,18,-14,9,F.strasse);weg(12,-14,60,-150,5,F.strasse);
    aus(3,()=>kasten(0,0,0,B,1.5,T,F.buehne));for(let k=0;k<11;k++)kasten(-7+k*1.4,.1,T/2+.03,.08,1.3,.05,eis);
    // Bogendach aus Traversen
    const bg=(z,u)=>[Math.cos(u)*-8.2,1.2+Math.sin(u)*8.6,z],n=16;for(let k=0;k<n;k++){const a=k/n*Math.PI,b=(k+1)/n*Math.PI;mitte=[0,2,0];aus(17,()=>fl([bg(-4,a),bg(-4,b),bg(4.4,b),bg(4.4,a)],k%2?F.buehne:farb(F.v,[70,40,120],.55)));for(const z of [-4,4.4]){stab(bg(z,a),bg(z,b),.16,eis);const q=u=>[bg(z,u)[0]*1.09,1.2+Math.sin(u)*9.3,z];stab(q(a),q(b),.08,eis);stab(bg(z,a),q(b),.05,eis,0,3)}}
    for(const s of [-1,1])for(const z of [-4,4.4])stab([s*8.2,0,z],[s*8.2,1.4,z],.18,eis);
    // Rueckwand mit Bildflaeche nach vorn, nach hinten Planen und Streben
    aus(17,()=>kasten(0,1.5,-3.8,14.4,6.2,.25,F.buehne));const f=STRAHLER[Math.floor(zufall(LU.salz+2)*STRAHLER.length)];mitte=[0,0,-99];if(auf>.05){fl([[-4.2,2.6,-3.6],[4.2,2.6,-3.6],[4.2,7,-3.6],[-4.2,7,-3.6]],farb(F.v,hx(f[1]),.5),1);for(const [x,h,c] of [[-2.6,2.4,0],[-.8,3.4,2],[1.2,2.9,4],[2.8,2,0]])fl([[x-.9,2.6,-3.55],[x+.9,2.6,-3.55],[x,2.6+h,-3.55]],f[c],1);schein(0,4.6,0,10,.5*auf)}
    for(const x of [-6,-2,2,6]){stab([x,0,-7],[x,6.5,-4],.09,eis);kasten(x,0,-7,1.2,.6,1.2,F.kante)}for(const x of [-4.4,0,4.4])kasten(x,2,-3.98,3.6,4.6,.06,x?F.blau:F.rot);
    // Lautsprecher, Lampen, Band
    for(const s of [-1,1]){for(let k=0;k<6;k++)kasten(s*(9.6+k*.03),1.8+k*1.05,3.4+Math.abs(k-3)*-.08,1.9,.98,1.5,dk);stab([s*9.6,0,3.4],[s*9.6,9.4,3.4],.13,eis);kasten(s*9.6,0,3.4,2.6,1.6,2.4,dk)}
    for(let k=0;k<5;k++){const u=(.2+k*.15)*Math.PI,p=bg(4.4,u);kasten(p[0],p[1]-.7,4.5,.5,.5,.5,dk);if(auf>.05){scheibe(p[0],p[1]-.5,4.9,.27,f[k],1);schein(p[0],p[1]-.5,4.95,2.2,.75*auf,f[k])}}
    if(auf>.3){mensch(0,1.6,1.8,dk,2,1.5,1);mensch(-3.6,.4,1.8,dk,0,1.5,1);mensch(3.8,.2,1.75,dk,1,1.5,1);kasten(1.6,1.5,-1.6,2.6,.9,1,dk);mensch(1.6,-2.2,1.8,dk,0,1.9,1)}
    // Publikum
    let q=0;for(let r=0;r<11;r++)for(let k=0;k<20;k++){q++;const x=-13+k*1.36+(zufall(q)-.5)*1,z=6.6+r*1.28+(zufall(q+50)-.5)*.7;if(Math.abs(x-9.4)<2.4&&Math.abs(z-17)<2||zufall(q*1.7+LU.salz)>reihe(LU.std,PROFIL.leute)*(.95-r*.035))continue;const a=zufall(q+90);mensch(x,z,1.6+zufall(q+7)*.3,auf>.05?[farbe(f[(q+r)%5]),(.1+.55*U.nacht)*auf*(1-r*.075)]:dk,auf>.3&&a<.3?(a<.12?2:1):0,0,2)}
    if(auf>.05)for(let k=0;k<5;k++){lache((k-2)*5.4,8.6+(k%2)*3,6.5,(.12+.5*U.nacht)*auf,f[k]);if(FEINBAU)lampe((k-2)*5.6,5.4,13.5+(k%2)*4,3.4*auf*U.nacht,f[k])}
    // Technikturm
    bei(9.4,17,0,()=>{for(const x of [-1.6,1.6])for(const z of [-1.2,1.2])stab([x,0,z],[x,3.6,z],.09,eis);kasten(0,1,0,3.4,.12,2.6,eis);rohr(0,3.5,0,2.7,0,1.3,F.putz,4,false);kasten(0,1.1,-.8,2.6,.7,.5,dk);if(auf>.2){mensch(-.6,.3,1.75,dk,0,1.1);schein(0,2,-.5,1.3,.4,"#8fd3ff")}});
    // hinter der Buehne: Lastwagen, Container, Technik
    const lkw=(x,z,w,c)=>bei(x,z,w,()=>{kasten(1.1,1,0,7.2,2.9,2.5,c);kasten(-3.7,.7,0,1.9,2.4,2.4,F.hell);mitte=[0,0,0];fl([[-4.67,1.9,-1],[-4.67,1.9,1],[-4.67,2.8,1],[-4.67,2.8,-1]],F.glas);for(const a of [-3.8,2,3.6])for(const s of [-1.15,1.15])rohrQuer(a,.5,s,.5,.25,dk)});
    lkw(-9,-12.5,8,F.rot);lkw(4,-15.5,184,F.blau);for(const [x,z,c,s] of [[12.4,-9.5,F.gruen,81],[-13,-10,F.putz,82]]){aus(8,()=>kasten(x,0,z,5.6,2.6,2.5,c,JZ.schnee?JZ.sn:c));bei(x,z,180,()=>{const e=an(s,"buehne");kasten(-1.4,0,1.27,1,2.1,.05,dk);fen(1,1,1.6,1,1.25,e,{spr:1,quer:0});if(e&&U.a<4){lache(0,3,3.2,.5*F.L);schein(-1.4,2.4,1.5,1.2,.6*F.L)}})}
    for(const [x,z] of [[-3,-8.6],[-1.6,-9.2],[2.4,-9.4]]){kasten(x,0,z,1.2,1,.8,dk);kasten(x,1,z,1,.5,.7,F.kante)}if(da(301))mensch(-2.4,-10.2);if(da(302))mensch(-5,-10,1.8);if(da(303))mensch(6.6,-11);if(da(304))mensch(10.6,-11.8,1.7);for(let k=0;k<22;k++)if(!aufWeg(-20+k*1.9,-20,1))kasten(-20+k*1.9,0,-20,1.8,1.15,.05,F.kante);laterne(-6.4,-19.2,5);laterne(6,-19.2,5);
    // Buden links und rechts
    for(const [x,z,w,c,s] of [[-20,.5,90,F.rot,91],[-20,-5.5,90,F.gold,92]])bei(x,z,w,()=>{const e=an(s,"fest")&&auf>.1;aus(9,()=>kasten(0,0,-.6,4,2.6,2.2,F.balk));kasten(0,1.05,.55,4,.12,.7,F.balk);mitte=[0,0,-99];fl([[-1.8,1.2,.52],[1.8,1.2,.52],[1.8,2.4,.52],[-1.8,2.4,.52]],e?mi(hx(F.glas),hx(F.w),F.L):F.glas,e&&F.L>.5?1:0);mitte=[0,0,0];fl([[-2.2,2.5,1.7],[2.2,2.5,1.7],[2.2,3.3,-1.8],[-2.2,3.3,-1.8]],c);if(e){lache(0,2.4,3.4,.5*F.L);if(da(s))mensch(-.6,1.9);if(da(s+9))mensch(.7,2.2,1.68)}});
    for(const [x,c,k] of [[-13.5,F.rot,1],[13.5,F.gold,2],[-11,F.gold,3],[11.4,F.blau,4]]){const z=k<3?5:-6;stab([x,0,z],[x,11,z],.08,eis);mitte=[0,0,-99];fl([[x,10.9,z],[x+2.3,10.6,z],[x+2.1,9.5,z],[x,9.6,z]],c)}
    for(const [s,k] of [[-1,71],[1,72]]){stab([s*20,0,9],[s*20,4.4,9],.08,eis);birnen([s*13.5,8,5],[s*20,4.4,9],.8,10,k)}
  });
  // Zeltplatz, Riesenrad, Wald: in jeder Richtung anders
  for(let k=0;k<70;k++){const [x,z]=richt(150+zufall(k+800)*95),r=52+zufall(k+810)*75,c=[F.rot,F.blau,F.gold,F.gruen,F.putz][k%5];if(!nimm(x*r,z*r,2.1,"zelt"))continue;bei(x*r,z*r,zufall(k)*180,()=>{mitte=[0,0,0];const e=an(1300+k);fl([[-1.6,0,1.3],[1.6,0,1.3],[1.6,1.7,0],[-1.6,1.7,0]],c);fl([[-1.6,0,-1.3],[1.6,0,-1.3],[1.6,1.7,0],[-1.6,1.7,0]],c);fl([[1.6,0,-1.3],[1.6,0,1.3],[1.6,1.7,0]],e&&F.L>.6?F.w:F.n,e&&F.L>.6?1:0);fl([[-1.6,0,-1.3],[-1.6,0,1.3],[-1.6,1.7,0]],F.n)})}
  const [rx,rz]=richt(318);bei(rx*95,rz*95,25,()=>{const e=auf>.1,m=13,r=11;for(const s of [-1,1]){stab([-5,0,s*1.6],[0,m,s*.8],.25,F.n);stab([5,0,s*1.6],[0,m,s*.8],.25,F.n)}for(let k=0;k<16;k++){const [a,b]=KR(16)[k],[c,d]=KR(16)[(k+1)%16];stab([0,m,0],[a*r,m+b*r,0],.05,F.n,0,3);stab([a*r,m+b*r,0],[c*r,m+d*r,0],.14,F.n,0,4);const q=[F.rot,F.gold,F.blau][k%3];kasten(a*r,m+b*r-1.1,0,1.3,1,1.2,q);if(e&&U.a<4){scheibe(a*r,m+b*r,.3,.3,LICHT[k%5],1);schein(a*r,m+b*r,.4,1.8,.6*F.L,LICHT[k%5])}}});
  for(let k=0;k<40;k++){const [x,z]=richt(18+zufall(k+830)*105),r=50+zufall(k+840)*70;(k%3?tanne:baum)(x*r,z*r,8+zufall(k+850)*7,k*3,F.mt)}for(let k=0;k<9;k++){const [x,z]=richt(255+zufall(k+860)*45),r=60+zufall(k+870)*40;baum(x*r,z*r,8,k*5)}
},bewegt(t){voegel(t,7,58,34,F.v);ballon(-70,46+Math.sin(t*.1)*1.5,96,F.gold,F.rot);const auf=reihe(LU.std,PROFIL.buehne);if(auf<.03)return;const f=STRAHLER[Math.floor(zufall(LU.salz+2)*STRAHLER.length)];bei(0,0,OSTEN,()=>{for(let k=0;k<5;k++){const u=(.2+k*.15)*Math.PI,x=Math.cos(u)*-8.2,y=1.2+Math.sin(u)*8.6,w=Math.sin(t*(.32+k*.05)+k*1.7)*.42+(k-2)*.16,v=Math.cos(t*(.25+k*.04)+k)*.3+.1,l=34;strahl([x,y,4.4],[x+Math.sin(w)*l,y+Math.cos(w)*Math.cos(v)*l,4.4+Math.sin(v)*l],.2,3.4,f[k],(.1+.5*U.nacht)*auf)}})}}
};
const laterneKlein=(x,z,y)=>{stab([x,y,z],[x,y+2.2,z],.05,F.v);const e=U.a<1.5;scheibe(x,y+2.35,z,.2,e?F.w:F.glas,e?1:5);if(e){schein(x,y+2.35,z,2.2,.7)}};
const rohrQuer=(x,y,z,r,b,f)=>{mitte=[x,y,0];for(const s of [-1,1])fl(K14.map(([a,c])=>[x+a*r,y+c*r,z+s*b/2]),f);for(let k=0;k<16;k++){const [a,c]=K14[k],[d,e]=K14[(k+1)%16];fl([[x+a*r,y+c*r,z-b/2],[x+d*r,y+e*r,z-b/2],[x+d*r,y+e*r,z+b/2],[x+a*r,y+c*r,z+b/2]],f)}};

const boot3=(x,z,w,f,s,t)=>bei(x,z,w+Math.sin(t*.4+s)*4,()=>{const k=Math.sin(t*.9+s)*.12;mitte=[0,0,0];const u=[[-2.6,.9+k,0],[-1.6,.8+k,.95],[1.8,.75+k,.95],[2.7,.8+k,0],[1.8,.75+k,-.95],[-1.6,.8+k,-.95]],q=[[-1.9,-.3,0],[-1.3,-.3,.5],[1.4,-.3,.5],[1.9,-.3,0],[1.4,-.3,-.5],[-1.3,-.3,-.5]];for(let i=0;i<6;i++)fl([q[i],q[(i+1)%6],u[(i+1)%6],u[i]],f);fl(u,F.balk);if(s>1){stab([.2,.8+k,0],[.2,7.6+k,0],.06,F.v);mitte=[0,0,-9];fl([[.05,1.5+k,0],[-2.4,1.5+k,.3],[.05,7.2+k,0]],F.hell);fl([[.35,1.4+k,0],[2.3,1.2+k,-.2],[.35,6.4+k,0]],F.putz)}});
/* ---------- Zwei weitere Orte: Strandbar am Aequator, Huette im ewigen Eis ---------- */
const palme3=(x,z,h,s,neigt=.16)=>bei(x,z,s*57,()=>{const st=neuF([112,88,66],.4),p=u=>[h*neigt*u*u,h*u,0];aus(16,()=>{for(let k=0;k<7;k++)stab(p(k/7),p((k+1)/7),h*(.03-.0014*k),st,0,FEINBAU?10:6)});const [X,Y]=p(1);for(let k=0;k<4;k++)scheibe(X+Math.cos(k*2)*.25,Y-.25,Math.sin(k*2)*.25,.2,neuF([96,70,44],.5));
  for(let k=0;k<11;k++){const w=k/11*6.28+zufall(s+k)*.3,L=h*(.36+zufall(s+k*3)*.08),c=farb(F.n,[84,136,74],.4+zufall(k+s)*.22),q=u=>{const r=L*u*(1-.12*u),y=Y+L*(.34*Math.sin(u*2.1)-.62*u*u),b=L*.115*Math.sin(3.14*Math.min(1,u*.86+.14));return [[X+Math.cos(w)*r-Math.sin(w)*b,y-b*.5,Math.sin(w)*r+Math.cos(w)*b],[X+Math.cos(w)*r,y,Math.sin(w)*r],[X+Math.cos(w)*r+Math.sin(w)*b,y-b*.5,Math.sin(w)*r-Math.cos(w)*b]]};mitte=[X,-99,0];for(let i=0;i<4;i++)stab(q(i/4)[1],q((i+1)/4)[1],.035,c,0,3);for(let i=0;i<13;i++)for(const v of [0,2]){const u=.05+i*.073,a=q(u),d=q(Math.min(1,u+.075)),e=q(Math.min(1,u+.17)),g=1+.35*zufall(k*13+i+v);fl([a[1],d[1],e[1].map((m,o)=>m+(e[v][o]-e[1][o])*1.75*g-(o===1?L*.05*g:0))],i%2?c:misch(c,F.v,.1))}}});
const berg=(x,z,h,r,s)=>gipfel(x,z,h,r,s*2.7,{hang:F.f,schnee:JZ.schnee?-1:.6,steil:1.15});
const pinguin=(x,z,s)=>{const h=.95+zufall(s)*.25;schild(x,.02,z,[[-.2,0],[.2,0],[.25,h*.45],[.16,h*.78],[-.16,h*.78],[-.25,h*.45]],F.v);scheibe(x,h*.86,z,.15,F.v);schild(x,.02,z,[[-.12,.06,0,0],[.12,.06,0,0],[.15,h*.42,0,0],[.09,h*.7,0,0],[-.09,h*.7,0,0],[-.15,h*.42,0,0]],F.hell)};
const scholle=(x,z,h,r,s)=>gipfel(x,z,h,r*1.2,s*1.9,{fels:F.hell,schnee:.12,steil:.62,n:16,m:5,y:-.6});
Object.assign(ORTE,{
strandbar:{name:"Palmenbar",wo:"5 Abende · vor 3 Wochen",lage:[0,9.5],d:29,auge:3.2,huegel:3,warm:true,fein:true,haus:[-6.4,6.4,-6.4,6.4],bau(){
  wiese(F.sand);
  bei(0,0,OSTEN,()=>{ // vorn = +z, dahinter das Meer
    const nassS=misch(F.sand,F.v,.2),schaum=misch(F.hell,F.sand,.15);BELAG.set(nassS,4).set(schaum,4);for(const [v,f,art] of FEINBAU?[[2.6,misch(F.sand,F.v,.07),7],[1.5,nassS,7],[0,schaum,7],[-.5,F.wasser,4]]:[[0,F.hell,5],[-.9,F.wasser,4]])for(let k=0;k<60;k++){const x=u=>Math.sinh((u-30)/6)*9.5,z=u=>-13.5+v+Math.sin(x(u)*.12)*1.3+Math.sin(x(u)*.31+1)*.5-Math.abs(x(u))*.05;boden([[x(k),0,z(k)],[x(k+1),0,z(k+1)],[x(k+1)*1.0001,0,-1500],[x(k),0,-1500]],f,art)}
    // Bar: runder Tresen unter einem Strohdach
    const dk=F.v,e=an(400,"wirt"),n=FEINBAU?48:16,ho=F.balk;aus(9,()=>drehen(0,0,0,[[4.1,0],[4.1,1.15]],(k,i)=>FEINBAU?farb(ho,[186,132,82],.24):i%2?misch(ho,F.v,.3*zufall(i*3)):farb(ho,[186,132,82],.12+.3*zufall(i*7)),64));aus(11,()=>rohr(0,1.15,0,4.5,4.5,.13,F.stroh,n));rohr(0,1.281,0,3.2,3.2,.004,dk,n);for(const w of [45,135,225,315]){const [x,z]=richt(w);stab([x*4.2,0,z*4.2],[x*4.2,3.6,z*4.2],.13,ho,0,6)}
    kasten(0,0,0,2.6,3.1,.9,ho);for(const s of [0,180])bei(0,0,s,()=>{mitte=[0,0,-9];fl([[-1.2,1.35,.47],[1.2,1.35,.47],[1.2,3,.47],[-1.2,3,.47]],e?mi(hx(F.glas),hx(F.w),F.L):F.glas,e&&F.L>.5?1:0);for(const y of [1.8,2.4]){kasten(0,y,.6,2.4,.05,.24,dk);for(let k=0;k<9;k++)rohr(-1.05+k*.26,y+.05,.62,.06,.05,.24+zufall(k+y*9+s)*.12,[F.rot,F.gruen,F.gold,F.blau][(k*7+s)%4],5)}});
    for(const [y,r1,r2,h] of [[3.05,6,5.8,.35],[3.4,5.8,4.1,1.15],[4.55,4.1,2.2,1.25],[5.8,2.2,.5,1.25]]){const sf=JZ.schnee?JZ.sn:farb(F.n,[206,164,96],y>4?.6:.52);aus(JZ.schnee?1:6,()=>drehen(0,y,0,[[r1,0],[r2,h]],(q,i)=>JZ.schnee?sf:misch(sf,F.v,.16*zufall(i+y*9)),40));if(!JZ.schnee&&y!==3.4)for(let k=0;k<110;k++){const w=(k+zufall(k+y))*3.273*G,c=Math.cos(w),d=Math.sin(w),l=.16+.3*zufall(k*3+y),b=.13;mitte=[0,y,0];fl([[c*r1*1.005-d*b,y+.06,d*r1*1.005+c*b],[c*r1*1.005+d*b,y+.06,d*r1*1.005-c*b],[c*(r1+.05),y-l,d*(r1+.05)]],misch(sf,F.v,.3*zufall(k+7)))}}
    for(let k=0;k<8;k++){const a=richt(k*45),b=richt(k*45+45);birnen([a[0]*5.9,3.05,a[1]*5.9],[b[0]*5.9,3.05,b[1]*5.9],.22,6,41+k%2)}if(e&&U.a<4){lache(0,0,10,.5*F.L);schein(0,2.4,0,4,.35*F.L);if(FEINBAU)for(let k=0;k<4;k++){const [x,z]=richt(135+k*30);lampe(x*7.2,2.7,z*7.2,1.5*F.L)}}
    for(let k=0;k<12;k++){const [x,z]=richt(k*30+15);rohr(x*5.4,0,z*5.4,.05,.05,.75,dk,5);rohr(x*5.4,.75,z*5.4,.24,.24,.08,ho,8);if(da(260+k))mensch(x*5.45,z*5.45,1.35,dk,k%5===0?1:0,.35,z>0?2:1)}if(da(280))mensch(.4,2,1.75,dk,0,.3);if(da(281))mensch(-1,-2,1.7,dk,0,.3);
    // Strand
    for(const [x,z,c,s] of [[-9.5,5.5,F.gold,1],[8.5,8,F.rot,2],[-8,-7.5,F.blau,3],[10.5,-6,F.gold,4],[-17,-6.5,F.rot,5],[-16,2,F.blau,6],[18,-6,F.gruen,7],[19,3,F.gold,8],[-24,-5,F.gold,9],[26,-4,F.rot,10]]){stab([x,0,z],[x,2.9,z],.05,dk);aus(17,()=>rohr(x,2.35,z,1.7,0,.75,c,10));for(const d of [-1.3,1.3])bei(x+d,z+1,s*20-30,()=>{const l=d<0?F.rot:F.blau;mitte=[0,-9,0];fl([[-.35,.35,1],[.35,.35,1],[.35,.4,-.1],[-.35,.4,-.1]],l);fl([[-.35,.4,-.1],[.35,.4,-.1],[.35,1.15,-.8],[-.35,1.15,-.8]],l);for(const q of [-.3,.3]){stab([q,0,.9],[q,.4,-.1],.03,dk,0,3);stab([q,0,-.6],[q,.7,-.4],.03,dk,0,3)}})}
    for(const [x,c] of [[6.8,F.rot],[7.6,F.blau],[8.4,F.gold]])bei(x,2.4,8,()=>{mitte=[0,0,-9];fl([[-.05,0,0],[.2,.4,0],[.28,1.6,0],[.02,2.9,-.1],[-.26,1.6,0],[-.2,.4,0]],c)});
    bei(-6.5,11,0,()=>{for(let k=0;k<6;k++){const [x,z]=richt(k*60);stab([x*.7,0,z*.7],[x*.05,.6,z*.05],.07,ho,0,4)}if(auf0(.4)){for(let k=0;k<5;k++)scheibe((k-2)*.14,.35+zufall(k)*.5,0,.2,"#ffb04a",1);schein(0,.7,0,4,.85);lache(0,0,7,.6)}for(let k=0;k<7;k++){const [x,z]=richt(k*51);if(da(290+k))mensch(x*2.1,z*2.1,1.25)}});
    stab([13,0,4],[13,2.6,4],.06,dk);stab([13,0,13],[13,2.6,13],.06,dk);for(let k=0;k<4;k++)stab([13,1.6+k*.3,4],[13,1.6+k*.3,13],.018,F.hell,0,3);
    for(const [x,z,h,s] of [[-10,-3,9.5,1.2],[11.5,1.5,10.5,2.9],[-13,9,8.4,4.4],[12,-9.5,8,.3],[-3.5,-10.5,8.8,5.1]])palme3(x,z,h,s);
    for(let k=0;k<34;k++){const w=zufall(k+40)*180-90,r=34+zufall(k+50)*55,[x,z]=richt(180+w);palme3(x*r,z*r,8+zufall(k)*5,k,.1)}for(let k=0;k<60;k++){const w=zufall(k+140)*190-95,r=40+zufall(k+150)*60,[x,z]=richt(180+w);for(let i=0;i<4;i++)laub(x*r+(zufall(k+i)-.5)*4,.9+zufall(k*3+i)*1.6,z*r+(zufall(k*5+i)-.5)*4,1.2+zufall(k+i*7)*1.1,farb(F.mt,[84,136,74],.45))}
    for(const [w,r,s] of [[150,70,11],[215,64,12],[120,80,13]]){const [x,z]=richt(w);haus(x*r,z*r,s*40,8,3.6,6,1400+s*31,F.mt,F.stroh)}
    mitte=[0,-1e4,0];for(const [x,z,b,h] of [[-260,-520,150,46],[330,-640,220,38]])for(let k=0;k<12;k++){const y=u=>h*Math.sin(3.14*u/12)*(1+.25*Math.sin(u*2.3));fl([[x-b+b*k/6,-2,z],[x-b+b*(k+1)/6,-2,z],[x-b+b*(k+1)/6,y(k+1),z],[x-b+b*k/6,y(k),z]],F.f,5)}
  },0,1.28);
},bewegt(t){bei(0,0,OSTEN,()=>{for(const [x,z,d,f,s] of [[-34,-52,20,F.rot,2],[46,-84,150,F.blau,5],[8,-120,60,F.gruen,8]])boot3(x,z,d,f,s,t);for(const [x,z,k,c] of [[-15,-9,1,F.rot],[17,-8,2,F.blau]])if(U.a>0&&da(760+k)){const X=x+Math.sin(t*.5+k)*3,Y=15+Math.sin(t*.8+k*2)*1.4;mitte=[X,Y,-99];fl([[X,Y+1.5,z],[X+.9,Y,z],[X,Y-1.6,z],[X-.9,Y,z]],c);stab([X,Y-1.6,z],[x,1.3,z+4],.012,F.hell,0,3);mensch(x,z+4,1.7,F.v,1)}});voegel(t,6,30,20,F.hell,.6)}},
bergsee:{name:"Basislager",wo:"neu",lage:[-75,12],d:29,auge:3.1,huegel:20,fein:true,haus:[-4.7,4.7,-4.4,5.3],bau(){
  wiese(F.bo);ring(700,10,70,3,F.f);
  bei(0,0,OSTEN,()=>{const dk=F.v,fe=neuF([132,128,122],.45),ho=farb(F.n,[150,96,60],.42),dc=JZ.schnee?JZ.sn:F.v;
    // zugefrorener See vorn, Steg
    const see=g=>KR(56).map(([a,b],k)=>[a*13*g*(1+.1*Math.sin(k*.85)),0,17+b*9.5*g*(1+.12*Math.cos(k*1.15))]),eis=JZ.schnee||polar(),es=farb(F.v,[120,170,206],.55);
    if(eis){BELAG.set(es,8);boden(see(1),es);if(!FEINBAU)boden(KR(20).map(([a,b],k)=>[-2+a*7,0,17+b*4.6]),farb(F.v,[150,198,226],.55))}
    else{const ki=farb(F.bo,[176,164,140],.7);BELAG.set(ki,5);boden(see(1.06),ki);boden(see(1),F.wasser,4);aus(15,()=>{for(let k=0;k<30;k++){const [a,b]=KR(30)[k],g=1.02+.05*zufall(k+7),q=k/30*56,x=a*13*g*(1+.1*Math.sin(q*.85)),z=17+b*9.5*g*(1+.12*Math.cos(q*1.15));if(zufall(k+3)<.55&&Math.abs(x-4.6)>1.6)rohr(x,-.12,z,.22+.35*zufall(k),.1,.22+.3*zufall(k+5),fe,6)}})}belegt(0,17,11.5);belegt(-8,17,7);belegt(8,17,7);
    aus(3,()=>{for(let k=0;k<9;k++)kasten(4.6,.28,5.2+k*.75,1.5,.1,.64,F.balk)});for(let k=0;k<3;k++)for(const s of [-.7,.7])stab([4.6+s,0,5.6+k*2.7],[4.6+s,.9,5.6+k*2.7],.08,dk,0,5);
    // Huette
    const B=8,T=6.4,H=3.3,v=T/2,e=an(33,"wirt");aus(12,()=>kasten(0,-.2,0,B+.8,.5,T+.8,F.kante));bei(0,0,90,()=>{aus(3,()=>kasten(0,.3,0,T,H,B,ho));aus(JZ.schnee?13:5,()=>dach(0,H+.3,0,T,3.4,B,dc,null,.7));aus(3,()=>{mitte=[0,H,0];for(const q of [-T/2,T/2])fl([[q,H+.3,-B/2],[q,H+.3,B/2],[q,H+3.7,0]],ho)})});if(!FEINBAU)for(let k=0;k<8;k++)for(const s of [v+.02,-v-.02])kasten(0,.55+k*.4,s,B,.04,.03,dk);
    rohr(2.2,5.2,-1.2,.3,.28,2.6,dk,8);for(let k=0;k<4;k++)dunst(2.2+k*.5,8.3+k*.9,-1.2-k*.2,.6+k*.35,.55+k*.3,misch(U.c.h,[255,255,255],.3*U.hellTag),.55-.08*k);
    // Giebel vorn: Tuer, Fenster, Geweih
    kasten(0,.3,v+.04,1.1,2.2,.08,dk);fen(0,1.5,.55,.7,v+.09,e,{rahmen:null,spr:0,quer:0});for(const x of [-2.6,2.6])fen(x,1.2,1.5,1.4,v,e,{rahmen:F.hell});fen(0,4.1,1.1,1.1,v,an(35),{rahmen:F.hell});kasten(0,0,v+.9,2.4,.28,1.4,F.balk);if(e&&U.a<4){lache(0,v+3,6,.5*F.L);schein(0,2.9,v+.4,1.6,.7*F.L)}
    bei(0,0,90,()=>{fen(0,1.2,1.5,1.4,B/2,e);for(let k=0;k<3;k++)for(let r=0;r<4;r++)scheibe(-2.4+r*.5+k%2*.2,.35+k*.42,B/2+.4,.22,F.balk,0);for(const s of [-.2,.2])bei(2+s*2,B/2+.12,0,()=>stab([0,0,.5],[0,2.4,0],.06,s<0?F.rot:F.gold,0,4))});bei(0,0,270,()=>{fen(1.2,1.2,1.5,1.4,B/2,an(36));kasten(-1.6,0,B/2+.9,1.9,1.9,1.6,F.kante,dc)});
    bei(0,0,180,()=>{fen(-1.8,1.2,1.5,1.4,v,e);kasten(1.6,.3,v+.04,1,2.1,.08,dk);stab([3.4,0,v+2],[3.4,9.4,v+2],.07,dk,0,5);for(const [x,z] of [[1.6,.6],[5.2,.4],[3.4,4.8]])stab([3.4,8.8,v+2],[x,0,v+z],.02,dk,0,3);rohr(3.4,7,v+2,.5,.5,.12,dk,8);if(U.a<2)schein(3.4,9.5,v+2,1.6,.8,"#ff8a7a")});
    // Station: Container auf Stelzen, Zelt, Schlitten, Faesser, Fahnen
    bei(-12,-5,24,()=>{for(const x of [-3,3])for(const z of [-1,1])stab([x,0,z],[x,1.3,z],.12,dk);aus(8,()=>kasten(0,1.2,0,7.4,2.7,2.7,F.rot,dc));for(const s of [0,180])bei(0,0,s,()=>{for(let k=0;k<3;k++)fen(-2.2+k*2.2,2.2,1,.9,1.35,an(81+k+s,"haus"),{rahmen:F.hell,spr:0,quer:0})});if(U.a<3)lache(0,3,4,.35*F.L)});
    bei(11.5,-4.5,0,()=>{mitte=[0,0,0];aus(17,()=>{for(let k=0;k<12;k++){const [a,b]=richt(k*30),[c,d]=richt(k*30+30);for(const [r1,y1,r2,y2] of [[2.6,0,2.3,1.3],[2.3,1.3,1.4,2.3],[1.4,2.3,0,2.7]])fl([[a*r1,y1,b*r1],[c*r1,y1,d*r1],[c*r2,y2,d*r2],[a*r2,y2,b*r2]],k%2?F.gold:F.putz)}});if(an(91)&&U.a<4){schein(0,1.2,0,3.4,.5*F.L);lache(0,0,4.5,.4*F.L)}});
    aus(18,()=>{for(let k=0;k<5;k++)rohr(-7.6+k%3*.75,0,3+Math.floor(k/3)*.8,.33,.33,.95,k%2?F.blau:F.gold,FEINBAU?18:9)});bei(8,4,-35,()=>{kasten(0,.35,0,.8,.45,2.6,F.blau);kasten(0,.8,-.5,.6,.25,1.2,dk);for(const s of [-.45,.45])stab([s,.1,-1.3],[s,.16,1.6],.06,dk,0,4);stab([0,.8,.9],[0,1.3,.6],.05,dk);kasten(0,1.3,.6,.9,.06,.06,dk)});
    for(const [x,z,c] of [[-5.6,8.4,F.rot],[7.4,8.6,F.blau]]){stab([x,0,z],[x,6,z],.06,dk);mitte=[0,0,-9];aus(17,()=>fl([[x,5.9,z],[x+1.9,5.7,z],[x+1.8,4.7,z],[x,4.8,z]],c))}laterne(-3.8,6.8,3.8);if(da(311))mensch(-1.8,6.4,1.78);if(da(312))mensch(1.6,6.1,1.7);if(da(313))mensch(-9.4,-1,1.75);if(da(314))mensch(3,-6.5,1.75);
    if(eis&&polar())for(let k=0;k<17;k++){const w=zufall(k+20)*6.28,r=1.2+zufall(k+30)*3.2;pinguin(-9.5+Math.cos(w)*r,15+Math.sin(w)*r*.8,k)}if(polar())for(let k=0;k<4;k++)pinguin(6.4+k*.8,13.6+zufall(k)*1.2,k+40);
    if(!polar())for(let k=0;k<46;k++){const [x,z]=richt(240+zufall(k+500)*240),r=k<12?13+zufall(k+510)*7:22+zufall(k+510)*46;tanne(x*r,z*r,(k<12?5:7)+zufall(k+520)*5,k)}
    aus(JZ.schnee?13:15,()=>{for(let k=0;k<26;k++){const w=zufall(k+60)*360,r=17+zufall(k+70)*22,[x,z]=richt(w);if(!eis&&Math.hypot(x*r/14,(z*r-17)/10.5)<1)continue;rohr(x*r,-.2,z*r,.5+zufall(k)*1.3,.2,.5+zufall(k+4)*1.2,JZ.schnee?JZ.sn:fe,6)}});
    berg(-10,-170,74,78,1);berg(95,-190,52,62,2);berg(-130,-150,46,56,3);
  });
  for(const [w,r,h,b,s] of [[68,230,50,70,4],[108,260,66,84,5],[262,240,58,78,7],[300,270,44,70,8],[140,200,34,54,6],[222,210,38,60,9]]){const [x,z]=richt(w);berg(x*r,z*r,h,b,s)}
},bewegt(t){if(JZ.schnee||polar())return;bei(0,0,OSTEN,()=>bei(2.9,11,0,()=>boot3(0,0,97,F.rot,1,t),0,.6))}}});
const auf0=g=>LU.hoch<3&&reihe(LU.std,PROFIL.leute)>g;
/* ---------- Bild: Himmel auf einer Zeichenflaeche, davor die Szene ---------- */
/* ---------- Zeichner: Schatten, weiche Rundungen, Oberflaechen, Spiegelung im Wasser: weniger Kloetzchen ---------- */
/* Rauschen, das sich nahtlos wiederholt: R grob, G fein, B und A Gefaelle fuer die Wellen */
const RAU=256,rauschen=(()=>{const w=(n,s)=>{const g=Float32Array.from({length:n*n},(_,k)=>zufall(k*1.37+s));return (x,y)=>{x*=n/RAU;y*=n/RAU;const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),q=(p,r)=>g[(p%n+n)%n+((r%n+n)%n)*n];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}};const L=[[4,.4],[8,.27],[16,.17],[32,.1],[64,.06]].map(([n,g],k)=>[w(n,k*97+5),g]),f=new Float32Array(RAU*RAU);for(let y=0;y<RAU;y++)for(let x=0;x<RAU;x++)f[y*RAU+x]=L.reduce((s,[q,g])=>s+q(x,y)*g,0);let a=9,b=-9;for(const x of f){a=Math.min(a,x);b=Math.max(b,x)}return f.map(x=>(x-a)/(b-a))})();
const rauBild=()=>{const d=new Uint8Array(RAU*RAU*4),h=(x,y)=>rauschen[(y&255)*RAU+(x&255)];for(let y=0;y<RAU;y++)for(let x=0;x<RAU;x++){const k=(y*RAU+x)*4,z=v=>Math.max(0,Math.min(255,v*255));d[k]=z(h(x,y));d[k+1]=z(.62*zufall(k*.7+3)+.38*h(x*7,y*7));d[k+2]=z(.5+(h(x+2,y)-h(x-2,y))*5);d[k+3]=z(.5+(h(x,y+2)-h(x,y-2))*5)}return d};
/* Weiche Rundungen: an gemeinsamen Ecken werden Flaechen verschmolzen, die weniger als rund 54 Grad auseinanderliegen */
const glatt=t=>{const n=t.length/15,m=new Map();for(let k=0;k<n;k++){const i=k*15;if(t[i+14]!==0)continue;const s=Math.round(t[i]*50)*73856093^Math.round(t[i+1]*50)*19349663^Math.round(t[i+2]*50)*83492791,l=m.get(s);l?l.push(i):m.set(s,[i])}const neu=[];for(const l of m.values()){if(l.length<2)continue;for(const i of l){let x=0,y=0,z=0;for(const j of l){const d=t[i+3]*t[j+3]+t[i+4]*t[j+4]+t[i+5]*t[j+5];if(d>.59){x+=t[j+3];y+=t[j+4];z+=t[j+5]}}const q=Math.hypot(x,y,z)||1;neu.push(i,x/q,y/q,z/q)}}for(let k=0;k<neu.length;k+=4){const i=neu[k];t[i+3]=neu[k+1];t[i+4]=neu[k+2];t[i+5]=neu[k+3]}return t};
const VS=`attribute vec3 p,n;attribute vec4 c,b;attribute float t;uniform vec3 au;uniform vec2 ri,re,ra;uniform vec4 ka;uniform mat4 lm,om;uniform float nb,sp,ov;uniform vec3 li,hd;
varying vec4 fc;varying vec2 uv;varying float ar,ti;varying vec3 wp,nn,ls,os;
#ifdef EBENEN
varying vec3 pm;uniform float eb;
#endif
void main(){
#ifdef EBENEN
pm=p;
#endif
vec3 q=p+vec3(re.x*b.x,b.y,re.y*b.x);vec3 v=n,h=n*ov+vec3(0.,ov*.33,0.);if(t>5.5&&t<6.5||t>8.5&&t<9.5){v=li*7.;h+=hd*ov*4.;}ls=(lm*vec4(q+v*nb,1.)).xyz*.5+.5;os=(om*vec4(q+h,1.)).xyz*.5+.5;wp=q;nn=n;fc=c;uv=b.zw;ar=t;q.y*=sp;
vec3 d=q-au;float vv=d.x*ri.x+d.z*ri.y,vx=d.x*re.x+d.z*re.y,vz=vv*ka.x+d.y*ka.y,vy=d.y*ka.x-vv*ka.y;ti=vv;gl_Position=vec4(ka.z*vx+ra.y*vz,ra.x*vz+ka.w*vy,(vz-1.)*1.0008-1.-(t>8.5&&t<9.5?2.*c.a/max(vz,1.):0.),vz);
#ifdef EBENEN
// Der Schein liegt auch vor seiner eigenen Lampe, sonst bliebe ihr Umriss beim Kippen darin stehen
if(eb<-2.5)gl_Position.z-=.6;
#endif
}`;
const KOPF=`precision highp float;varying vec4 fc;varying vec2 uv;varying float ar,ti;varying vec3 wp,nn;uniform sampler2D nt;
float laubRand(){float s=fc.a;return .66+(texture2D(nt,uv*.17+s*7.3).r-.5)*.95+(texture2D(nt,uv*.75+s*3.1).g-.5)*.55-dot(uv,uv);}`;
/* Das Startbild trennt die Szene in Ebenen: 0 hinter und neben dem Haus, 1 das Haus, 2 davor; -1 heisst alles, -2 was fest zum Boden gehoert (Berge und alles ueber 90 m hinter dem Ort, Bordsteine, Licht auf dem Boden), -3 nur Lichtschein, Strahlen und Dunst. haus = Kasten links, rechts, hinten,
   vorn, in Metern um die Mitte des Orts; als fuenfte Zahl, wie weit hinter einer Kante das Haus beim Kippen noch die Luecke fuellen darf (sonst .4). Bilder, die sich zur Kamera drehen, gehoeren ganz dorthin, wo ihre Mitte ist (pm). Die Ebenen ueberlappen etwas, damit an den Schnitten kein Spalt aufgeht */
const EBENEN=`
#ifdef EBENEN
varying vec3 pm;uniform float eb;uniform vec4 hk;uniform vec2 hr;
bool fort(){if(eb<-.5&&eb>-1.5)return false;bool li=ar>1.5&&ar<3.5||ar>9.5;if(li&&ar<2.5&&nn.y>.5&&wp.y<.2)li=false;if(eb<-2.5)return !li;if(li)return true;bool fern=ar>7.5&&ar<8.5;if(ar<.5&&fc.a>11.5&&fc.a<12.5&&wp.y<.12||ar>1.5&&ar<2.5&&nn.y>.5&&wp.y<.2)fern=true;vec2 l=vec2(pm.x*hr.y-pm.z*hr.x,pm.x*hr.x+pm.z*hr.y);if(l.y<0.&&dot(l,l)>(eb<-1.5?7700.:8100.))fern=true;if(eb<-1.5)return !fern;if(fern)return true;bool h=l.x>hk.x&&l.x<hk.y;if(eb>1.5)return l.y<hk.w;if(eb>.5)return !(l.x>hk.x-.15&&l.x<hk.y+.15&&l.y>hk.z&&l.y<hk.w+.2);return l.y>(h?hk.z:hk.w)+.2;}
#endif
`;
const FS=KOPF+EBENEN+`varying vec3 ls,os;uniform sampler2D sm,am;uniform vec3 au,li,ho,wm,gl,kl,hi,bo;uniform vec2 re;uniform float ze,sf,ob,at,zr,sp,wy,sa;
float zuf(vec2 i){return fract(sin(dot(mod(i,97.),vec2(12.9898,78.233)))*4375.85);}
float tief(sampler2D s,vec2 u){return dot(texture2D(s,u),vec4(1.,1./255.,1./65025.,1./16581375.));}
float rand(vec3 l){vec2 a=abs(l.xy-.5);return smoothstep(.5,.45,max(a.x,a.y));}
float hell(vec2 o){return step(ls.z-ob,tief(sm,ls.xy+o*sf));}
float schatten(){float r=rand(ls);if(r<=0.||ls.z>.985||ls.z<0.)return 1.;float s=hell(vec2(.3,.1))+hell(vec2(-.6,.5))+hell(vec2(.5,-.8))+hell(vec2(-.4,-.7))+hell(vec2(1.,.6))+hell(vec2(-1.1,-.1))+hell(vec2(.2,1.2));return mix(1.,s/7.,r);}
float zu(vec2 o){float d=(os.z-tief(am,os.xy+o*at))*zr;return d>.12?1./(1.+d*.09):0.;}
#ifdef FEIN
uniform sampler2D tf,th,tr;uniform float na;uniform vec3 bs,bh;uniform vec3 hd;uniform vec4 lp[16];uniform vec3 lc[16];
vec2 kachel(vec2 q,float n){return (vec2(mod(n,4.),floor(n/4.))+clamp(fract(q),.0015,.9985))/4.;}
float frei(){float r=rand(os);if(r<=0.||os.z>.985)return 1.;float s=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):i==1?vec2(.9,.3):i==2?vec2(-.3,.9):i==3?vec2(-.9,-.3):vec2(.3,-.9);s+=step(os.z-.0009,tief(am,os.xy+o*at));}return mix(1.,s/5.,r);}
#endif
float enge(){float r=rand(os);if(r<=0.||os.z>.985)return 0.;return r*(zu(vec2(.35,.2))+zu(vec2(-.45,.35))+zu(vec2(.2,-.6))+zu(vec2(-.8,-.5))+zu(vec2(.9,-.2))+zu(vec2(-.1,1.)))/6.;}
void main(){
#ifdef EBENEN
if(fort())discard;
#endif
vec3 V=normalize(au-vec3(wp.x,wp.y*sp,wp.z));float al=1.;
if(sp<0.){if(wp.y<0.)discard;vec2 e=au.xz-V.xz/max(V.y,.004)*au.y;float w=texture2D(nt,vec2(e.x*.03,e.y*.012)+ze*vec2(.004,.002)).r;al=(.16+.6*pow(1.-V.y,4.))*smoothstep(.1,.62,w);
#ifdef FEIN
if(na>.5){float pf=smoothstep(.42,.6,texture2D(nt,e*.05).r+.25*texture2D(nt,e*.21).r-.12);al=(.24+.7*pow(1.-V.y,2.))*(na>1.5?.9*smoothstep(.35,.85,pf):.45+.55*pf);}
#endif
}
if(wy>.5&&sp>0.&&wp.y<-.03&&ar<.5)discard;
if(ar>1.5&&ar<2.5){float a=max(0.,1.-length(uv));a=a*a*fc.a*al;
#ifdef FEIN
if(fc.r+fc.g>.1)a*=nn.y>.5?.12:.7;
#endif
gl_FragColor=vec4(fc.rgb*a,a*.35);return;}
if(ar>2.5&&ar<3.5){float a=fc.a*(1.-uv.y)*(1.-uv.y)*(1.-uv.x*uv.x)*al;gl_FragColor=vec4(fc.rgb*a,a*.2);return;}
float dv=max(dot(-V,li),0.);vec3 dunst=ho+gl*.3*pow(dv,7.);float ne=(1.-exp(-max(0.,ti-55.)/420.))*mix(1.,.62,smoothstep(8.,110.,wp.y));
if(ar>9.5){float r=1.-length(uv);if(r<=0.)discard;float m=texture2D(nt,uv*.13+wp.xz*.0021+vec2(ze*.0012,0.)).r+.35*(texture2D(nt,uv*.5+wp.xz*.004).r-.5);float a=smoothstep(.0,.75,r*1.25+m-.62)*fc.a*al;vec3 k=fc.rgb*(.86+.22*smoothstep(-.6,.7,uv.y+m-.5));k=mix(k,dunst,ne*.6);gl_FragColor=vec4(k*a,a);return;}
vec3 k=fc.rgb;
if(ar>3.5&&ar<4.5){float z=max(ti,1.);vec2 w=wp.xz;vec4 a=texture2D(nt,w*.021+ze*vec2(.0022,.0014)),b=texture2D(nt,w*.083+ze*vec2(-.004,.0052));vec3 N=normalize(vec3((a.b-.5)+(b.b-.5)*.7,1.5+z*.014,(a.a-.5)+(b.a-.5)*.7));vec3 R=reflect(-V,N);R.y=abs(R.y);float F=.05+.95*pow(1.-max(dot(V,N),0.),5.);vec3 him=mix(ho,wm,smoothstep(0.,.5,R.y));k=mix(k*(.72+.3*a.r),him,clamp(F+.08,0.,.94));float g=max(dot(R,li),0.);k+=gl*(pow(g,260.)*2.6+pow(g,26.)*.3);k=mix(k,dunst,ne*.72);gl_FragColor=vec4(k,1.);return;}
if(ar<.5||ar>5.5&&ar<7.5||ar>8.5&&ar<9.5){vec3 N=normalize(nn);float st=floor(fc.a+.5),nf=1.-smoothstep(26.,95.,ti);bool glas=false;float fd=1./(1.+max(ti,0.)*.018),mat=1.;
if(ar>5.5&&ar<6.5){float r=laubRand();if(r<0.)discard;float rr=min(1.,dot(uv,uv));vec2 vh=normalize(V.xz);N=normalize(vec3(re.x*uv.x+vh.x*sqrt(1.-rr),uv.y+.25,re.y*uv.x+vh.y*sqrt(1.-rr)));mat=(.58+.84*texture2D(nt,uv*.4+fc.a*5.).g)*(.66+.42*smoothstep(-.95,.75,uv.y))*(.84+.32*fract(fc.a*7.));k*=mix(vec3(1.),vec3(1.08,1.02,.82),fract(fc.a*13.));}
else if(ar>8.5){float rr=min(1.,dot(uv,uv));vec2 vh=normalize(V.xz);float nz=sqrt(1.-rr);N=normalize(vec3(re.x*uv.x+vh.x*nz,uv.y,re.y*uv.x+vh.y*nz));mat=(.98+.28*nz)*(1.+(texture2D(nt,vec2(wp.x+wp.z,wp.y*.6)*.9).r-.5)*.4*nf);}
else if(ar>6.5){vec4 a=texture2D(nt,wp.xz*.0105),b=texture2D(nt,wp.xz*.083);float c=.5*texture2D(nt,vec2(wp.x*.29+wp.z*.11,wp.z*.27-wp.x*.13)).g+.5*texture2D(nt,vec2(wp.x*.173-wp.z*.09,wp.z*.181+wp.x*.07)).g;mat=1.+(a.r-.5)*.42+(b.r-.5)*.34+(c-.5)*.8*fd;k*=mix(vec3(1.05,1.,.9),vec3(.95,1.01,1.05),a.r);
if(st>1.5&&st<2.5)mat=1.+(a.r-.5)*.22+(b.r-.5)*.16+(texture2D(nt,wp.xz*1.9).g-.5)*.7*fd;
else if(st>2.5&&st<3.5){vec2 z=wp.xz/vec2(.9,.6);z.x+=.5*mod(floor(z.y),2.);vec2 f=fract(z);float w=min(min(f.x,1.-f.x)*1.5,min(f.y,1.-f.y));mat=(1.+(a.r-.5)*.2+(c-.5)*.4*fd)*mix(1.,.86+.24*zuf(floor(z)),nf)*mix(1.,.62+.38*smoothstep(.015,.06,w),nf);}
else if(st>3.5&&st<4.5){float r=sin(wp.z*9.+wp.x*2.+(b.r-.5)*14.);mat=1.+(a.r-.5)*.24+(b.r-.5)*.2+r*.045*fd+(c-.5)*.5*fd;}
else mat*=1.+(texture2D(nt,wp.xz*vec2(1.7,.6)).g-.5)*.5*fd;}
else{vec3 A=abs(N);vec2 q=A.y>.72?wp.xz:A.x>A.z?wp.zy:wp.xy;mat=1.+(texture2D(nt,q*.045).r-.5)*.26+(texture2D(nt,q*vec2(.42,.05)).r-.5)*.12*step(A.y,.72)+(texture2D(nt,q*.8).g-.5)*.26*fd;
if(A.y<.72)mat*=mix(.8,1.,smoothstep(-.1,1.1,wp.y));
if(st>1.5&&st<10.5){vec2 w=A.y>.93?wp.xz:vec2(dot(wp.xz,normalize(vec2(-N.z,N.x)+vec2(1e-5))),wp.y);
if(st<2.5){vec2 z=w/vec2(.36,.125);z.x+=.5*mod(floor(z.y),2.);vec2 i=floor(z),f=fract(z);float h=zuf(i),m=1.-smoothstep(.02,.07,min(f.x,1.-f.x))*smoothstep(.05,.17,min(f.y,1.-f.y));vec3 mo=vec3(dot(k,vec3(.4,.4,.2)))*1.35+.04;k*=mix(vec3(1.),mix(vec3(.72,.7,.74),vec3(1.24,1.12,1.02),h),nf);k=mix(k,mo,m*.62*nf);}
else if(st<3.5||st>8.5){if(st>8.5)w=w.yx;float z=w.y/.2,i=floor(z),f=fract(z),h=zuf(vec2(i,3.));k*=mix(1.,(.78+.36*h)*(.72+.28*smoothstep(.0,.13,min(f,1.-f)))*(1.+(texture2D(nt,vec2(w.x*.05+h,w.y*1.1)).g-.5)*.55),nf);}
else if(st<4.5){glas=true;}
else if(st<5.5){vec2 z=vec2(w.x/.36,w.y/max(.25,sqrt(1.-N.y*N.y))/.4);z.x+=.5*mod(floor(z.y),2.);vec2 i=floor(z),f=fract(z);k*=mix(vec3(1.),mix(vec3(.78,.76,.8),vec3(1.2,1.1,1.02),zuf(i))*(.58+.46*smoothstep(1.,.62,f.y))*(.7+.3*smoothstep(0.,.1,min(f.x,1.-f.x))),nf);}
else if(st<6.5){float a=texture2D(nt,vec2(wp.x*.95+wp.z*.6,wp.y*.1)).g,b=texture2D(nt,vec2(wp.z*.95-wp.x*.6,wp.y*.1)).g;k*=mix(1.,.5+1.*mix(a,b,A.x/(A.x+A.z+.001)),nf);}
else{float r=sin(w.x*20.);k*=1.+.1*r*nf;}}}

#ifdef FEIN
float s=schatten(),glatt=0.;vec3 N0=normalize(nn),A=abs(N0);bool koerper=ar<.5,flach=ar>6.5&&ar<7.5;
if(koerper&&st>13.5&&st<14.5){
vec3 A2=A/(A.x+A.y+A.z);vec2 qa=wp.zy/30.,qb=wp.xz/30.,qc=wp.xy/30.;float h=A2.x*texture2D(th,kachel(qa,12.)).r+A2.y*texture2D(th,kachel(qb,12.)).r+A2.z*texture2D(th,kachel(qc,12.)).r,h2=A2.x*texture2D(th,kachel(qa*4.1,12.)).r+A2.y*texture2D(th,kachel(qb*4.1,12.)).r+A2.z*texture2D(th,kachel(qc*4.1,12.)).r;
vec4 r1=texture2D(nt,vec2(wp.x+wp.y*.6,wp.z-wp.y*.5)*.0042),r2=texture2D(nt,vec2(wp.x-wp.y*.4,wp.z+wp.y*.7)*.017);
N=normalize(N0+vec3(r1.b-.5+(r2.b-.5)*.8,(h-.5)*.5,r1.a-.5+(r2.a-.5)*.8)*1.5);
float ho2=uv.x+(r1.r-.5)*.5+(r2.r-.5)*.2+(h-.5)*.16,sn=smoothstep(uv.y-.05,uv.y+.06,ho2+(N.y-.5)*.24),gr=(1.-smoothstep(.2,.44,ho2))*smoothstep(.22,.5,N.y+(h2-.5)*.3);
k=fc.rgb*(.5+.75*h)*(.7+.6*h2);k=mix(k,bh*(.62+.7*r2.g)*(.8+.4*h2),gr);k=mix(k,bs*(.93+.14*h2),sn);N=normalize(mix(N,N0,sn*.62));mat=1.;glatt=0.;}
else if(koerper&&(st<3.5||st>4.5&&st<6.5||st>7.5&&st<12.5||st>14.5)||flach&&st<5.5){vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,1.);vec2 w=wp.xz;float n=0.,gr=2.5,re2=.5;
if(koerper&&A.y<.93){T=normalize(vec3(-N0.z+1e-5,0.,N0.x));B=normalize(vec3(0.,1.,0.)-N0*N0.y);w=vec2(dot(wp,T),dot(wp,B));}
if(flach){n=st<1.5?7.:st<2.5?6.:st<3.5?5.:st<4.5?9.:8.;gr=st<1.5?2.3:st<2.5?2.6:st<3.5?1.8:st<4.5?4.:2.2;re2=st<1.5?1.5:st<2.5?.8:1.1;}
else if(st>17.5){n=15.;gr=2.4;re2=.5;}else if(st>16.5){n=14.;gr=1.9;re2=2.2;}else if(st>15.5){n=13.;gr=1.3;re2=1.5;}else if(st>14.5){n=12.;gr=4.2;re2=2.6;}else if(st>11.5){n=10.;gr=1.8;re2=1.;}else if(st>10.5){n=11.;gr=1.5;re2=.35;}
else if(st>7.5&&st<8.5){n=15.;gr=2.4;re2=.5;}else if(st>8.5){n=2.;gr=1.6;re2=1.;w=w.yx;vec3 X=T;T=B;B=X;}
else if(st>5.5){n=4.;gr=1.5;re2=1.4;}else if(st>4.5){n=3.;gr=2.;re2=1.7;}else if(st>2.5){n=2.;gr=1.6;re2=1.;}else if(st>1.5){n=1.;gr=2.;re2=1.5;}
vec2 q=w/gr;float e=.0032,f2=1.-smoothstep(45.,120.,ti);vec2 u0=kachel(q,n);vec3 cf=texture2D(tf,u0).rgb;float h=texture2D(th,u0).r;vec2 dh=vec2(texture2D(th,kachel(q+vec2(e,0.),n)).r-h,texture2D(th,kachel(q+vec2(0.,e),n)).r-h);
if(flach&&(st<1.5||st>4.5)){vec2 q2=mat2(.8,.6,-.6,.8)*q*.43;cf=mix(cf,texture2D(tf,kachel(q2,n)).rgb,.45);}
glatt=1.-texture2D(tr,u0).r;vec3 gf=flach&&st<1.5?mix(vec3(dot(fc.rgb,vec3(.3,.59,.11))),fc.rgb,.74)*vec3(1.06,.97,.96):flach&&st>3.5&&st<4.5?fc.rgb*vec3(1.05,.97,.94):fc.rgb;k=gf*mix(vec3(1.),cf*(flach&&st<1.5?1.75:2.3),f2)*mix(1.,.8+.36*h,f2);mat=1.+(texture2D(nt,w*.045).r-.5)*.3+(texture2D(nt,w*.011).r-.5)*(flach?.34:.12);if(koerper&&A.y<.72)mat*=mix(.86,1.,smoothstep(-.1,.8,wp.y));
N=normalize(N0-(T*dh.x+B*dh.y)*re2*f2);
if(koerper&&st>7.5&&st<8.5){float r=w.x*20.;k*=1.+.1*sin(r)*f2;N=normalize(N+T*cos(r)*.45*(1.-smoothstep(12.,60.,ti)));}}
else if(flach&&st>7.5){float r=texture2D(nt,wp.xz*.05).r,q=texture2D(th,kachel(wp.xz*.13,12.)).r,sn=smoothstep(.5,.68,r+(q-.5)*.35);k=mix(k*(.86+.3*q),bs,sn*.8);glatt=.93*(1.-sn);mat=1.;N=normalize(N0+vec3(r-.5,0.,q-.5)*.06);}
else if(ar>5.5&&ar<6.5){float h=texture2D(th,kachel(uv*.42+fc.a*3.7,7.)).r,g=texture2D(th,kachel(uv*.42+fc.a*3.7+vec2(.004,.004),7.)).r;mat*=.62+.75*h;N=normalize(N+vec3(h-g)*3.);}
if(na>.5&&N0.y>.3&&(koerper||flach&&st>1.5)){float pf=flach&&st>3.5&&st<4.5?0.:flach?smoothstep(.42,.6,texture2D(nt,wp.xz*.05).r+.25*texture2D(nt,wp.xz*.21).r-.12):.3;k*=.72-.14*pf;glatt=mix(max(glatt,.55),.97,pf);N=normalize(mix(N,N0,pf));}
float d=clamp(dot(N,li)*.94+.06,0.,1.)*s;vec3 licht=hi*2.*max(dot(N,hd),0.)*frei()+mix(bo,hi,.45)*(.12+.44*(1.-N.y))+kl*d;float durch=dot(N,li);
if(ar>5.5&&ar<6.5)licht+=kl*s*vec3(.95,1.05,.3)*(.3*max(-durch,0.)+1.1*pow(max(dot(-V,li),0.),3.));
else if(ar>8.5)licht+=kl*s*vec3(.34,.13,.08)*smoothstep(-.45,.1,durch)*smoothstep(.6,.1,durch);
else if(flach&&st>5.5&&st<7.||koerper&&st>12.5&&st<13.5)licht+=(kl*(.5+.5*s)*.12+hi*.07)*vec3(.55,.8,1.3);
vec3 lam=vec3(0.),alb=mix(k,vec3(dot(k,vec3(.3,.59,.11))),flach?.5:.12)*mix(1.,clamp(.3/max(dot(k,vec3(.3,.59,.11)),.02),1.,7.),flach?.75:.6);float ex=exp2(2.+6.5*glatt),kr=glatt*glatt;vec3 sp2=kl*s*pow(max(dot(N,normalize(li+V)),0.),ex);
for(int i=0;i<16;i++){vec3 l=lp[i].xyz-wp;float r2=dot(l,l),a=lp[i].w/(1.6+.3*r2)*max(0.,1.-r2/900.);l/=sqrt(r2)+.001;lam+=lc[i]*a*(clamp(dot(N,l)*.8+.2,0.,1.)+(ar>5.5&&ar<6.5||ar>8.5?.2:0.));sp2+=lc[i]*min(a*3.,1.6)*pow(max(dot(N,normalize(l+V)),0.),ex);}
lam=lam/(1.+.45*max(lam.r,max(lam.g,lam.b)));k=k*mat*licht+alb*mat*lam;if(kr>.02){vec3 R=reflect(-V,N);float fr=.04+.96*pow(1.-max(dot(N,V),0.),5.);k+=sp2*kr*(.25+fr);k=mix(k,mix(ho,wm,smoothstep(0.,.5,abs(R.y))),fr*kr*.8*step(sp,1.5)*(flach&&na>.5?.6:1.));}
#else
float s=schatten(),e=enge(),d=clamp(dot(N,li)*.86+.14,0.,1.)*s;vec3 am2=mix(bo,hi,.5+.5*N.y)*(1.-.52*e);k=k*mat*(am2+kl*d);
#endif

if(glas){float h=zuf(floor(wp.xz*.7)+floor(wp.y*.6));vec3 R=reflect(-V,normalize(N+vec3(h-.5,(h-.5)*.3,.5-h)*.1));float F=.05+.95*pow(1.-max(dot(V,N),0.),4.),b=.02+.16*texture2D(nt,vec2(R.x-R.z,.3)*.45).r;vec3 him=mix(ho,wm,smoothstep(0.,.45,R.y));him=mix(bo*fc.rgb*.5,him,smoothstep(b-.03,b+.03,R.y));k=mix(k*.5,him,clamp(.3+F,0.,.9));k+=gl*pow(max(dot(R,li),0.),160.)*1.6;k*=.62+.38*smoothstep(0.,.1,1.-uv.y);k*=.8+.2*smoothstep(0.,.08,uv.x);}}
else if(ar<1.5&&fc.a>3.5){vec2 c=uv*2.-1.;float v=smoothstep(.66,.74,abs(c.x)+.05*sin(uv.y*3.));k*=(1.16-.34*dot(c*vec2(.55,.8),c*vec2(.55,.8)))*mix(1.,.72+.1*sin(uv.x*90.),v)*(1.-.28*step(uv.y,.12+.16*step(.5,zuf(floor(vec2(uv.x*5.,wp.x))))));}
else if(ar>7.5&&ar<8.5)k*=1.+(texture2D(nt,vec2(atan(wp.x,wp.z)*2.2,wp.y*.013)).r-.5)*.22;
if(ar<.5||ar>4.5&&ar<7.5||ar>8.5){float l=dot(k,vec3(.3,.59,.11));k=max(vec3(0.),mix(vec3(l),k,sa));k=mix(k,k*k*(3.-2.*min(k,vec3(1.))),.18);vec3 o=max(vec3(0.),k-.68);k=min(k,vec3(.68))+.32*(1.-exp(-o/.32));}
if(ar>.5&&ar<1.5)ne*=.45;k=mix(k,dunst,ne*.86);gl_FragColor=vec4(k,al);}`;
const SV=`attribute vec3 p,n;attribute vec4 c,b;attribute float t;uniform mat4 lm;uniform vec2 lr;varying vec4 fc;varying vec2 uv;varying float ar,ti;varying vec3 wp,nn;void main(){vec3 q=p+vec3(lr.x*b.x,b.y,lr.y*b.x);wp=q;nn=n;fc=c;uv=b.zw;ar=t;ti=0.;gl_Position=lm*vec4(q,1.);}`;
const SF=KOPF+`void main(){if(ar>7.5&&(ar<8.5||ar>9.5)||ar>.5&&ar<4.5&&ar>1.5)discard;if(ar>5.5&&ar<6.5&&laubRand()<0.)discard;vec4 e=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
/* Orthogonale Sicht aus Richtung L auf einen Kreis mit Radius R */
const quer=(L,C,R,Zr)=>{const r=Math.abs(L[1])>.99?[1,0,0]:(()=>{const l=Math.hypot(L[0],L[2]);return [L[2]/l,0,-L[0]/l]})(),u=[L[1]*r[2]-L[2]*r[1],L[2]*r[0]-L[0]*r[2],L[0]*r[1]-L[1]*r[0]],d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];return {m:[r[0]/R,u[0]/R,-L[0]/Zr,0,r[1]/R,u[1]/R,-L[1]/Zr,0,r[2]/R,u[2]/R,-L[2]/Zr,0,-d(r,C)/R,-d(u,C)/R,d(L,C)/Zr,1],r}};
/* Himmelslicht aus einer Richtung, gefaerbt wie unser gerechneter Himmel dort: am Horizont anders als oben, zur Sonne hin waermer */
const himmelslicht=(hd,li,fs)=>{const c=[U.c.h,U.c.m,U.c.o].map(x=>x.map(y=>y/255)),y=hd[1],a=Math.min(1,y/.4),b=Math.max(0,(y-.4)/.6),hin=Math.max(0,hd[0]*li[0]+hd[1]*li[1]+hd[2]*li[2])**4;return U.ton.hi.map((h,k)=>{const f=(c[0][k]+(c[1][k]-c[0][k])*a)*(1-b)+c[2][k]*b,m=c[0][k]*.2+c[1][k]*.5+c[2][k]*.3;return h*(.35+.65*(f+.35*fs[k]*hin+.03)/(m+.03))})};
const maler=(leinwand,ebenen=false)=>{const g=leinwand.getContext("webgl",{alpha:true,antialias:true,stencil:true,premultipliedAlpha:true,preserveDrawingBuffer:true});if(!g)return null;
  // Ohne Grafikkarte zeichnet der Prozessor; das steht im Namen und muss nicht erst gemessen werden
  const karte=g.getExtension("WEBGL_debug_renderer_info"),langsam=!!karte&&/swiftshader|llvmpipe|software|basic render/i.test(g.getParameter(karte.UNMASKED_RENDERER_WEBGL));
  const prog=(v,f)=>{const teil=(a,q)=>{const s=g.createShader(a);g.shaderSource(s,q);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s},pr=g.createProgram();g.attachShader(pr,teil(g.VERTEX_SHADER,v));g.attachShader(pr,teil(g.FRAGMENT_SHADER,f));["p","n","c","b","t"].forEach((x,k)=>g.bindAttribLocation(pr,k,x));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw Error(g.getProgramInfoLog(pr));const un={};for(let k=0;k<g.getProgramParameter(pr,g.ACTIVE_UNIFORMS);k++){const n=g.getActiveUniform(pr,k).name;un[n]=g.getUniformLocation(pr,n)}return {pr,un}};
  const VOR=ebenen?"#define EBENEN\n":"",P=prog(VOR+VS,VOR+FS),S2=prog(SV,SF),pu={};let un=P.un,P2=null;for(const k of ["grund","wasser","fest","klar","bfest","bklar","nass"])pu[k]={b:g.createBuffer(),n:0};
  const bild=(n,w,d,art)=>{const t=g.createTexture();g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,w,0,g.RGBA,g.UNSIGNED_BYTE,d);const f=d?g.LINEAR:g.NEAREST,r=d?g.REPEAT:g.CLAMP_TO_EDGE;if(d)g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,d?g.LINEAR_MIPMAP_LINEAR:f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,f);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,r);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,r);return t};
  bild(0,RAU,rauBild());const GR=Math.min(langsam?1024:2048,g.getParameter(g.MAX_TEXTURE_SIZE)),ziel=(n,w)=>{const t=bild(n,w,null),f=g.createFramebuffer(),z=g.createRenderbuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);g.bindRenderbuffer(g.RENDERBUFFER,z);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,w,w);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,z);return {f,w}},SK=ziel(1,GR),OK=ziel(2,GR/2);g.bindFramebuffer(g.FRAMEBUFFER,null);
  let alt=true;const lade=(k,l,art)=>{g.bindBuffer(g.ARRAY_BUFFER,pu[k].b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(l),art||g.STATIC_DRAW);pu[k].n=l.length/15;if(k==="fest")alt=true},zeig=k=>{if(!pu[k].n)return;g.bindBuffer(g.ARRAY_BUFFER,pu[k].b);[[3,0],[3,3],[4,6],[4,10],[1,14]].forEach(([n,o],i)=>{g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,60,o*4)});g.drawArrays(g.TRIANGLES,0,pu[k].n)};
  return {g,langsam,prog,lade,pu,zeig,lichtNeu(){alt=true},
  /* Oberflaechen fuer das Startbild einmal hochladen und den feinen Zeichner bauen */
  verfeinern(bilder){bilder.forEach((b,k)=>{g.activeTexture(g.TEXTURE5+k);g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,b);for(const [n,w] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,n,w)});P2=prog(VOR+VS,VOR+"#define FEIN\n"+FS)},
  get feinBereit(){return !!P2},
  ebene(un,o,k){const h=o.haus||[0,0,0,0];g.uniform1f(un.eb,k);g.uniform4f(un.hk,h[0],h[1],h[2],h[3]);g.uniform2f(un.hr,Math.sin(OSTEN*G),Math.cos(OSTEN*G))},
  /* teil: "boden" zeichnet nur Boden und Wasser, 0 bis 2 nur diese Ebene, ohne Angabe alles */
  bild(kam,o,zeit,ziel2=null,teil=null){const fein=!!(o.fein&&P2&&ziel2),PR=fein?P2:P,hd=fein&&U.licht.himmel||[0,1,0],nass=fein&&WETTER==="r"&&pu.nass.n>0;un=PR.un;const l=U.licht,q=l.o,h=Math.max(q.hoch,4),[sx,sz]=richt(q.ri),li=[sx*Math.cos(h*G),Math.sin(h*G),sz*Math.cos(h*G)],R=o.rad||44,Zr=R*2.4,C=o.kern||[0,4,0],lq=quer(li,C,R,Zr),[dx,dz]=richt(kam),R2=fein?25:R,oq=quer(hd,fein?[-dx*5,5,-dz*5]:C,R2,fein?R2*2.6:Zr),[rx,rz]=rechts(kam);
    if(alt){alt=false;g.useProgram(S2.pr);g.uniform1i(S2.un.nt,0);g.disable(g.BLEND);g.disable(g.STENCIL_TEST);g.enable(g.DEPTH_TEST);g.depthMask(true);g.clearColor(1,1,1,1);for(const [z,k] of [[SK,lq],[OK,oq]]){g.bindFramebuffer(g.FRAMEBUFFER,z.f);g.viewport(0,0,z.w,z.w);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniformMatrix4fv(S2.un.lm,false,k.m);g.uniform2f(S2.un.lr,k.r[0],k.r[2]);zeig("fest")}}
    g.bindFramebuffer(g.FRAMEBUFFER,ziel2&&ziel2.f);g.useProgram(PR.pr);g.viewport(0,0,ziel2?ziel2.b:leinwand.width,ziel2?ziel2.h:leinwand.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT|g.STENCIL_BUFFER_BIT);const v3=(n,v)=>g.uniform3f(un[n],...v),T=U.ton,x=y=>y.map(z=>z/255);
    g.uniform1i(un.nt,0);g.uniform1i(un.sm,1);g.uniform1i(un.am,2);g.uniformMatrix4fv(un.lm,false,lq.m);g.uniformMatrix4fv(un.om,false,oq.m);g.uniform1f(un.nb,R*.0022);g.uniform1f(un.ob,.0011);g.uniform1f(un.sf,1.7/GR+.02/R);g.uniform1f(un.at,fein?.0022:Math.max(.8/R,2.4/GR));g.uniform1f(un.ov,fein?.07:R*.0066);v3("hd",hd);if(fein){v3("bs",farbe(JZ.sn||F.schnee));v3("bh",farbe(F.f));g.uniform1i(un.tf,5);g.uniform1i(un.th,6);g.uniform1i(un.tr,7);g.uniform1f(un.na,nass?o.erde?2:1:0);const e=LAMPEN.map(l=>({...l,w:l.st/(12+Math.hypot(l.p[0]-K.ort[0],l.p[2]-K.ort[2]))})).filter(l=>(l.p[0]-K.ort[0])*dx+(l.p[2]-K.ort[2])*dz>-6).sort((a,b)=>b.w-a.w).slice(0,16),p=new Float32Array(64),c=new Float32Array(48);e.forEach((l,k)=>{p.set([...l.p,l.st*2.6],k*4);c.set(l.f.map(x=>x*x*1.1),k*3)});g.uniform4fv(un["lp[0]"],p);g.uniform3fv(un["lc[0]"],c)}g.uniform1f(un.zr,Zr*2);v3("au",K.ort);v3("li",li);v3("ho",x(U.c.h));v3("wm",x(U.c.m));v3("gl",l.f);v3("kl",T.kl);v3("hi",fein?himmelslicht(hd,li,l.f):T.hi);v3("bo",T.bo);g.uniform1f(un.ze,zeit);
    g.uniform4f(un.ka,Math.cos(K.nk*G),Math.sin(K.nk*G),2*K.f/K.BR,2*K.f/K.HO);g.uniform2f(un.ra,1-2*(HY-K.OB)/K.HO+K.sy,K.sx);g.uniform2f(un.ri,dx,dz);g.uniform2f(un.re,rx,rz);g.uniform1f(un.sp,1);g.uniform1f(un.wy,pu.wasser.n?1:0);g.uniform1f(un.sa,U.ton.sa);if(un.eb)this.ebene(un,o,typeof teil==="number"?teil:-1);
    const spiegeln=()=>{g.uniform1f(un.sp,-1);g.enable(g.DEPTH_TEST);g.depthMask(true);g.colorMask(false,false,false,false);zeig("fest");zeig("bfest");g.colorMask(true,true,true,true);g.depthFunc(g.LEQUAL);g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);zeig("fest");zeig("bfest");g.depthFunc(g.LESS);g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false);zeig("klar");zeig("bklar");g.depthMask(true);g.disable(g.STENCIL_TEST);g.disable(g.BLEND);g.uniform1f(un.sp,1);g.clear(g.DEPTH_BUFFER_BIT)};
    g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.disable(g.STENCIL_TEST);if(typeof teil!=="number"&&teil!=="licht"){zeig("grund");
    if(pu.wasser.n&&o.teich!=null&&Math.abs(winkel(rund(blickRicht(LAGE[0])+o.teich),blick))>78){g.enable(g.DEPTH_TEST);g.depthMask(false);zeig("wasser");g.depthMask(true)}else if(pu.wasser.n){g.enable(g.STENCIL_TEST);g.stencilFunc(g.ALWAYS,1,255);g.stencilOp(g.KEEP,g.KEEP,g.REPLACE);zeig("wasser");g.stencilFunc(g.EQUAL,1,255);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);spiegeln()}
    if(nass){g.enable(g.STENCIL_TEST);g.clear(g.STENCIL_BUFFER_BIT);g.stencilFunc(g.ALWAYS,1,255);g.stencilOp(g.KEEP,g.KEEP,g.REPLACE);g.colorMask(false,false,false,false);zeig("nass");g.colorMask(true,true,true,true);g.stencilFunc(g.EQUAL,1,255);g.stencilOp(g.KEEP,g.KEEP,g.KEEP);spiegeln()}}
    // Licht in der Luft: Das Feste davor verdeckt es, wird aber selbst nicht gemalt
    if(teil==="licht"){g.enable(g.DEPTH_TEST);g.depthMask(true);g.colorMask(false,false,false,false);zeig("fest");zeig("bfest");g.colorMask(true,true,true,true);this.ebene(un,o,-3);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);zeig("klar");zeig("bklar");g.depthMask(true);g.disable(g.BLEND);return}
    if(teil==="boden"){this.ebene(un,o,-2);g.enable(g.DEPTH_TEST);zeig("fest");g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);zeig("klar");zeig("bklar");g.depthMask(true);g.disable(g.BLEND);return}
    g.enable(g.DEPTH_TEST);g.depthMask(true);zeig("fest");zeig("bfest");g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);zeig("klar");zeig("bklar");g.depthMask(true);g.disable(g.BLEND)}}};
/* Licht: Sonne warm und kraeftig, tief stehend orange, Mond kuehl; dazu Himmelslicht von oben und Bodenlicht von unten */
const tonSetzen=()=>{const {a,S,M,hell,c}=U,wo2={w:.5,r:.25,n:.35,d:.75}[WETTER]??1,s=reihe(a,[[-4,0],[0,.5],[8,.9],[22,1]])*wo2,w=reihe(a,[[1,1],[20,0]]),mo=s>0||!(M.hoch>0)?0:.42*hell*reihe(M.hoch,[[0,0],[8,1]])*wo2,mx=(p,q,k)=>p.map((x,i)=>x+(q[i]-x)*k),m=Math.max(...c.o,1),him=c.o.map(x=>.55+.6*x/m);U.ton={kl:s>0?mx([.62,.57,.46],[1.05,.55,.24],w).map(x=>x*s):[.6,.78,1.15].map(x=>x*mo),hi:mx(mx([1.02,1.04,1.1],[.74,.79,.9],s),him,.22),bo:mx([.74,.75,.8],[.6,.55,.47],s),sa:reihe(a,[[-8,1.08],[0,1.16],[10,1.17]])}};
/* ---------- Bausteine fuer weiche Formen ---------- */
const laub=(x,y,z,r,f,b=1,h=1)=>schild(x,y,z,[[-r*b,-r*h,-1,-1],[r*b,-r*h,1,-1],[r*b,r*h,1,1],[-r*b,r*h,-1,1]],f,6,zufall(x*3.1+y*7.7+z*1.3));
const dunst=(x,y,z,b,h,f,o)=>durch(()=>schild(x,y,z,[[-b,-h,-1,-1],[b,-h,1,-1],[b,h,1,1],[-b,h,-1,1]],f,10,o));
/* Drehkoerper aus einem Profil [Radius, Hoehe] und Ellipsoid */
const drehen=(x,y,z,profil,f,n=20,hell=null)=>{for(let k=0;k<profil.length-1;k++){const [r,a]=profil[k],[s,b]=profil[k+1];mitte=[x,y+(a+b)/2-(r-s)*.6,z];for(let i=0;i<n;i++){const p=(q,j,h)=>[x+Math.cos(j/n*6.2832)*q,y+h,z+Math.sin(j/n*6.2832)*q],F2=typeof f==="function"?f(k,i):f;fl(s<.004?[p(r,i,a),p(r,i+1,a),p(0,i,b)]:r<.004?[p(0,i,a),p(s,i+1,b),p(s,i,b)]:[p(r,i,a),p(r,i+1,a),p(s,i+1,b),p(s,i,b)],F2)}}};
const kugel=(x,y,z,a,b,c,f,n=12,m=7)=>{const p=(i,j)=>{const u=j/m*Math.PI,v=i/n*6.2832;return [x+Math.sin(u)*Math.cos(v)*a,y-Math.cos(u)*b,z+Math.sin(u)*Math.sin(v)*c]};mitte=[x,y,z];for(let j=0;j<m;j++)for(let i=0;i<n;i++)fl(j===0?[p(i,0),p(i,1),p(i+1,1)]:j===m-1?[p(i,j),p(i+1,j),p(i,m)]:[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],f)};
/* Profil feiner unterteilen; Schneegrenze als weiche Welle rund um den Berg */
const fein=(P,k)=>P.slice(0,-1).flatMap((a,i)=>Array.from({length:k},(_,j)=>a.map((x,q)=>x+(P[i+1][q]-x)*j/k))).concat([P.at(-1)]),grenze=(i,n)=>{const w=i/n*6.2832;return .4*Math.sin(w*4+1)+.3*Math.sin(w*9+2)+.3*Math.sin(w*17)};
/* Gipfel mit Graten; schnee = Hoehe (0 bis 1), ab der Schnee liegt, 2 = keiner */
const gipfel=(x,z,h,r,s,{fels=F.fern,hang=null,schnee=JZ.schnee?0:.62,steil=1.25,n=34,m=11,y=-2}={})=>bei(x,z,0,()=>{const gr=Array.from({length:n},(_,k)=>{const w=k/n*6.2832;return .2*Math.sin(w*3+s)+.15*Math.sin(w*5+s*2.3)+.26*(Math.abs(Math.sin(w*3.5+s*1.7))-.6)+.1*(zufall(k+s*13)-.5)}),p=(i,k)=>{k%=n;const t=i/m,w=k/n*6.2832,q=r*(1-t)**steil*(1+gr[k]*(.35+t))*(1+.12*(zufall(i*31+k*7+s)-.5));return [Math.cos(w)*q,y+h*(t+(i&&i<m?.05*(zufall(i*17+k*3+s)-.5)+gr[k]*.1*t:0)),Math.sin(w)*q]};
  for(let i=0;i<m;i++)for(let k=0;k<n;k++){const t=(i+.5)/m,sn=t>schnee+(zufall(k*5+i+s)-.5)*.22+gr[k]*.3,c=sn?misch(JZ.sn||F.schnee,F.v,.16*(1-U.hellTag)):misch(hang&&t<.52+gr[k]*.5?hang:fels,F.v,.12*zufall(k+i*9+s));mitte=[0,h*.1,0];const a=p(i,k),b=p(i,k+1),d=p(i+1,k+1),e=p(i+1,k);if(FEINBAU&&hang){const f=misch(fels,F.v,.06),u=[i/m,schnee],o=[(i+1)/m,schnee];if(i===m-1)fl([a,b,e],f,0,14,[u,u,o]);else{fl([a,b,d],f,0,14,[u,u,o]);fl([a,d,e],f,0,14,[u,o,o])}continue}if(i===m-1)fl([a,b,e],c);else{fl([a,b,d],c);fl([a,d,e],c)}}},0);
/* Grasbueschel rund um den Standort */
const halme=(n,cx,cz,r0,r1,f,h=.4,hy=()=>0,wo3=()=>true)=>{for(let k=0;k<n;k++){const w=zufall(k+660)*6.2832,q=r0+(r1-r0)*zufall(k+670)**.8,x=cx+Math.cos(w)*q,z=cz+Math.sin(w)*q;if(!wo3(x,z))continue;const y=hy(x,z);for(let i=0;i<4;i++){const v=zufall(k*4+i)*6.28,H=h*(.5+zufall(k+i*9)*.8),a=.02+.012*zufall(k+i);mitte=[x,-9,z];const c=misch(f,i%2?F.v:F.hell,.05+.12*zufall(k*3+i)),p=[x+Math.cos(v)*.07,y,z+Math.sin(v)*.07];fl([[p[0]-a,y-.03,p[2]],[p[0]+a,y-.03,p[2]],[p[0]+Math.cos(v)*H*.45,y+H,p[2]+Math.sin(v)*H*.45]],c)}}};
const FB=k=>cs(misch(F.fern,F.n,k??.5));
/* Gelaende als Netz: hoehe(x,z), farbe(x,z,y,steil) */
const gelaende=(x0,x1,nx,z0,z1,nz,hoehe,ff)=>{const H=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;H.push([x,hoehe(x,z),z])}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=H[j*(nx+1)+i],b=H[j*(nx+1)+i+1],c=H[(j+1)*(nx+1)+i+1],d=H[(j+1)*(nx+1)+i],q=[(a[0]+c[0])/2,(a[1]+b[1]+c[1]+d[1])/4,(a[2]+c[2])/2],st=(Math.max(a[1],b[1],c[1],d[1])-Math.min(a[1],b[1],c[1],d[1]))/Math.abs(x1-x0)*nx;mitte=[q[0],-1e4,q[2]];const f=ff(q[0],q[2],q[1],st);fl([a,b,c],f);fl([a,c,d],f)}};
const rau2=(x,z)=>{const i=v=>((Math.round(v)%RAU)+RAU)%RAU;return rauschen[i(z)*RAU+i(x)]};
/* Wolken als weiche Bilder, je Tageszeit eingefaerbt */
const WB=[],wolkenBild=(k,ob,un)=>{const W=256,H=128;if(!WB[k]){const m=document.createElement("canvas"),l=document.createElement("canvas");for(const c of [m,l]){c.width=W;c.height=H}const a=m.getContext("2d").createImageData(W,H),b=l.getContext("2d").createImageData(W,H),d=(x,y)=>{const u=(x/W-.5)*2,v=(y/H-.62)*2,q=rau2(x*.42+k*61,y*.62+k*37)*.72+rau2(x*1.5+k*23,y*1.9+k*11)*.28;return Math.max(0,Math.min(1,(q-.24-Math.abs(u)**2.6*.75-(v>0?v*v*1.9:v*v*.8)*.72)*3.4))};for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4,q=d(x,y);a.data[i+3]=q*255;b.data[i+3]=q*255*Math.max(0,Math.min(1,.42+(q-d(x+3,y-9))*1.1+(.55-y/H)*.75))}m.getContext("2d").putImageData(a,0,0);l.getContext("2d").putImageData(b,0,0);WB[k]={m,l,t:""}}const w=WB[k],s=ob+un;if(w.t!==s){w.t=s;const c=w.c??=document.createElement("canvas"),f=document.createElement("canvas");c.width=f.width=W;c.height=f.height=H;const x=c.getContext("2d"),y=f.getContext("2d");x.fillStyle=un;x.fillRect(0,0,W,H);x.globalCompositeOperation="destination-in";x.drawImage(w.m,0,0);y.fillStyle=ob;y.fillRect(0,0,W,H);y.globalCompositeOperation="destination-in";y.drawImage(w.l,0,0);x.globalCompositeOperation="source-atop";x.drawImage(f,0,0)}return w.c};
/* Wo eine Richtung am Himmel im Bild steht: w = seitlich vom Blick, h = Hoehe, beides in Grad */
for(const m of Object.keys(MOTIVNAME))ORTE[m]??={d:29,auge:3,bau(){}};
const winkel=(a,b)=>((a-b+540)%360+360)%360-180;
const blickS=(w,h)=>[Math.cos(h*G)*Math.sin(w*G),Math.sin(h*G),Math.cos(h*G)*Math.cos(w*G)],auge=(w,h)=>augeS(blickS(w,h)),augeS=([x,y,v])=>{const c=Math.cos(K.nk*G),n=Math.sin(K.nk*G),z=v*c+y*n;return z<.12?null:[195+K.f*x/z,HY-K.f*(y*c-v*n)/z]};
/* Die Kamera bleibt vor dem Motiv stehen und kippt den Blick hinauf */
const kameraSetzen=o=>{if(o.stand){K.e=1;K.ort=o.stand;K.nk=K.wunschNk;K.f=K.wunschF;return}const u=Math.max(0,(K.u-.14)/.86),e=K.e=u*u*(3-2*u),[x,z]=richt(U.kam);K.ort=[-x*o.d,o.auge,-z*o.d];K.nk=K.wunschNk*e;K.f=FO+(K.wunschF-FO)*e};
/* Ein Bild am Himmel festmachen: b und h in Grad, mitte = wo im Bild der Ankerpunkt liegt. Es kippt und verzerrt sich wie der Himmel selbst,
   sonst drehen sich Wolken beim Umschauen mit. Canvas kann nur gerade verzerren, darum gilt die Rechnung an
   einem Punkt zwischen Wolkenmitte und Blickachse: nur an der Mitte gerechnet wurden Wolken neben dem Bild riesig und lagen wie Nebel ueber allem.
   Weit neben dem Blick blenden sie weich aus. */
const tuchAn=(x,w,ho,b,h,mitte,bild)=>{const s=blickS(w,ho),bl=[0,Math.sin(K.nk*G),Math.cos(K.nk*G)],mal=(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2],z=mal(s,bl),sicht=Math.min(1,(z-.3)/.16);if(sicht<=0)return;
  const r=[Math.cos(w*G),0,-Math.sin(w*G)],o=[-Math.sin(ho*G)*Math.sin(w*G),Math.cos(ho*G),-Math.sin(ho*G)*Math.cos(w*G)],nah=(t,a)=>.5*Math.max(-a,Math.min(a,mal(t,bl)/z/G)),u=nah(r,b/2),v=nah(o,h/2),m=s.map((y,k)=>y+(r[k]*u+o[k]*v)*G),p=augeS(m);if(!p)return;
  const e=.01,q=t=>{const a=augeS(m.map((y,k)=>y+t[k]*e));return a&&[(a[0]-p[0])/e*G,(a[1]-p[1])/e*G]},R=q(r),O=q(o);if(!R||!O)return;const X=p[0]-R[0]*u-O[0]*v,Y=p[1]-R[1]*u-O[1]*v,
  weit=(Math.hypot(...R)*b+Math.hypot(...O)*h)*.6;if(Math.abs(X-195)>K.BR/2+weit||Y<K.OB-weit||Y>K.OB+K.HO+weit)return;x.save();x.globalAlpha*=sicht;x.transform(R[0]*b,R[1]*b,-O[0]*h,-O[1]*h,X,Y);x.drawImage(bild,-.5,-mitte,1,1);x.restore()};
const hoeheY=h=>HY-K.f*Math.tan(Math.max(-80,Math.min(80,h-K.nk))*G);
const WOLKEN=Array.from({length:22},(_,k)=>[k*16.4+zufall(k+60)*9,330+zufall(k+70)*120,90+zufall(k+80)*170,3+zufall(k+85)*3]);
const himmel=(leinwand,kam,o)=>{const x=leinwand.getContext("2d"),s=leinwand.height/K.HO,rx=(K.BR-390)/2,{S,M,p,c,a,hell}=U;x.setTransform(s,0,0,s,rx*s,-K.OB*s);const q0=o.reise?0:K.e,zw=(p,q)=>p+(q-p)*q0,y1=hoeheY(zw(38.5,66)),y0=hoeheY(0),v=x.createLinearGradient(0,y1,0,y0),stufe=(h,f)=>v.addColorStop(Math.max(0,Math.min(1,(hoeheY(h)-y1)/(y0-y1))),cs(f));v.addColorStop(0,cs(mi(c.o,[8,10,30],.12*q0)));if(q0){stufe(zw(28,46),mi(c.o,c.m,zw(.5,.12)));stufe(zw(23,31),mi(c.o,c.m,zw(.74,.48)))}stufe(zw(17.6,16),c.m);v.addColorStop(1,cs(c.h));x.fillStyle=v;x.fillRect(-rx-9,K.OB-9,K.BR+18,K.HO+18);
  const so=sternDunkel();if(so>.02)sterneMalen(x,kam,so);
  const hof=(X,Y,r,f,o2)=>{const q=x.createRadialGradient(X,Y,0,X,Y,r),z=hx(f).join();q.addColorStop(0,`rgba(${z},${o2})`);q.addColorStop(.3,`rgba(${z},${o2*.4})`);q.addColorStop(1,`rgba(${z},0)`);x.fillStyle=q;x.fillRect(X-r,Y-r,2*r,2*r)};
  const [X,Y]=auge(winkel(S.ri,kam),S.hoch)||[-9999,9999];const truebe={r:.22,n:.3,w:.6}[WETTER]??1;if(a>-9&&X>-900){hof(X,Math.min(Y,y0),320,a<8?"#ffb35c":"#fff0c4",.95*Math.sqrt(truebe)*reihe(a,[[-9,0],[-4,.75],[2,1],[12,.6],[30,.45]]))}if(a>-4){x.globalAlpha=truebe;x.fillStyle=a<7?"#ffe0a0":"#fff6da";x.beginPath();x.arc(X,Y,27,0,7);x.fill();x.globalAlpha=1}
  if(M.hoch>-4&&p>.03&&p<.97){const [m,n]=auge(winkel(M.ri,kam),M.hoch)||[-9999,9999],r=24;hof(m,n,130,"#cfdcff",.42*hell*truebe*(a>0?.3:1));x.save();x.translate(m,n);x.rotate(.3);if(p>.5!==LAGE[0]<0)x.scale(-1,1);x.globalAlpha=truebe*(a>0?.4:1);const e=Math.abs(Math.cos(2*Math.PI*p))*r,si=p<.25||p>.75;x.beginPath();x.arc(0,0,r,-Math.PI/2,Math.PI/2);x.ellipse(0,0,e,r,0,Math.PI/2,-Math.PI/2,si);x.closePath();x.fillStyle=M.hoch<12?"#ffdc9a":"#fff6df";x.fill();x.clip();x.fillStyle="rgba(138,106,60,.16)";for(const [i,j,q] of [[-8,-7,6],[7,-10,3.5],[4,6,7],[-10,9,3]]){x.beginPath();x.arc(i,j,q,0,7);x.fill()}x.restore()}
  const fb=cs(mi(c.m,c.h,.7));x.globalAlpha=.4;WOLKEN.forEach(([w,y,b,h],k)=>{tuchAn(x,winkel(w,kam),Math.atan((HY-y)/FO)/G,b*2.7/FO/G,h*9/FO/G,.6,wolkenBild(5+k%2,fb,fb))});x.globalAlpha=1;polarlicht(x,kam);wetterMalen(x,kam);if(WETTER==="n"&&!o.reise){const q=x.createLinearGradient(0,hoeheY(62),0,y0),z=nebelFarbe().map(Math.round).join();q.addColorStop(0,`rgba(${z},.25)`);q.addColorStop(.7,`rgba(${z},.8)`);q.addColorStop(1,`rgba(${z},1)`);x.fillStyle=q;x.fillRect(-rx-9,K.OB-9,K.BR+18,K.HO+18)}};
/* Nebel am eigenen Ort: Schwaden rundum, nah genug, dass sie die Ferne verschlucken */
const nebelFarbe=()=>misch(U.c.h,[232,237,245],.12+.5*U.hellTag),nebeln=()=>{const f=nebelFarbe();for(let k=0;k<44;k++){const w=k*.143*Math.PI+zufall(k+3)*.3,r=24+zufall(k+13)*34;dunst(Math.cos(w)*r,1.5+zufall(k+23)*7,Math.sin(w)*r,17+zufall(k+33)*14,5+zufall(k+43)*5,f,.6)}};
/* Wetter am Himmel: Haufenwolken ziehen langsam, dazwischen bleiben immer Luecken zu den Sternen */
let ZT=0;const HAUFEN=Array.from({length:34},(_,k)=>[k*10.6+zufall(k+160)*10,8+zufall(k+170)**1.5*62,20+zufall(k+180)*24]);
const wetterMalen=(x,kam)=>{const n={h:9,t:5,w:24,r:34,n:12}[WETTER];if(!n)return;const {c,hellTag}=U,gr=WETTER==="r"?.5:WETTER==="w"?.22:.04,ob=cs(mi(mi(c.h,[255,252,246],.22+.66*hellTag),[96,106,124],gr)),un=cs(mi(mi(c.h,c.m,.6),[70,80,100],gr*.7));for(let k=0;k<n;k++){const [w,h,b]=HAUFEN[(k*(n<12?7:1))%34],B=b*(n>20?1.35:1.05);x.globalAlpha=n>20?.93:.86;tuchAn(x,winkel(w+ZT*.1,kam),h,B,B*.5,.56,wolkenBild(k%5,ob,un))}x.globalAlpha=1};
/* Umstaende fuer einen Zeitpunkt: Farben, Licht, Blickrichtung */
/* Am Tag echte Farben statt der gedaempften Abendtoene der gezeichneten Karten: mehr gesaettigt. Abends gleitet KRAFT auf 0, das Abendlicht bleibt. */
const kraftBei=a=>reihe(a,[[-1,0],[6,.6],[16,1]])*({w:.75,r:.6,d:.85,n:.6}[WETTER]??1);
const tagFarben=()=>{kraftSetzen(kraftBei(U.a));faerben(F,U.c,JZ,KRAFT)};
const umstaende=(o,schl)=>{kraftSetzen(0);const u=szeneFarben([schl,0,o.name,"",0,{l:LAGE}]);F=u.F;{const g=x=>{const m=(x[0]+x[1]+x[2])/3;return [m*.93,m*.98,m*1.05]},trueb={w:.35,r:.72,d:.3,n:.45}[WETTER]||0,sand=x=>{const m=Math.max(...x)/255;return [226*m,196*m,150*m]};if(trueb){u.c={...u.c};for(const k of ["o","m","h"])u.c[k]=mi(u.c[k],WETTER==="d"?sand(u.c[k]):g(u.c[k]),k==="o"&&WETTER==="d"?trueb*.3:trueb)}}U={...u,licht:null};const t=u.S.hoch>-6||!(u.M.hoch>0&&u.p>.03&&u.p<.97),k=t?reihe(u.a,[[-7,0],[0,.55],[12,.5],[40,.35]]):.32*u.hell*reihe(u.M.hoch,[[0,0],[6,1]]);tagFarben();U.licht={o:t?u.S:u.M,f:(t?hx(u.a<8?"#ffc27a":"#fff0c4"):hx("#cfdcff")).map(x=>x/255*k)};tonSetzen();return U};
/* ---------- Das Dorf rund ums Starthaus: lebhafter, kraeftigere Farben, nichts auf dem Asphalt ----------
   Alles steht im Rahmen des Hauses: +z ist vorn, die Strasse laeuft vor der Tuer entlang x. */
const platz=(x0,x1,z0,z1,f)=>boden([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]],f);
const busch=(x,z,r,f,s=0)=>{for(let k=0;k<4;k++)laub(x+(zufall(s+k)-.5)*r,r*(.5+.35*zufall(s+k*3)),z+(zufall(s+k*5)-.5)*r,r*(.62+.3*zufall(s+k*7)),f)};
const hecke=(x1,z1,x2,z2,h,s,f)=>{const l=Math.hypot(x2-x1,z2-z1),n=Math.ceil(l/(h*.75));for(let k=0;k<=n;k++){const u=k/n,x=x1+(x2-x1)*u,z=z1+(z2-z1)*u;if(!aufWeg(x,z,h*.3))laub(x,h*(.42+.1*zufall(s+k)),z,h*(.62+.14*zufall(s+k*3)),f)}};
const zaun=(x1,z1,x2,z2,f,h=1.05)=>{const l=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.round(l/2.2)),p=k=>[x1+(x2-x1)*k/n,z1+(z2-z1)*k/n];for(let k=0;k<n;k++){const a=p(k),b=p(k+1);if(aufWeg((a[0]+b[0])/2,(a[1]+b[1])/2,.8))continue;stab([a[0],0,a[1]],[a[0],h,a[1]],.06,f,0,4);stab([b[0],0,b[1]],[b[0],h,b[1]],.06,f,0,4);for(const y of [.45,.85])stab([a[0],h*y,a[1]],[b[0],h*y,b[1]],.045,f,0,4)}};
const auto=(x,z,dreh,c,licht=false)=>bei(x,z,dreh,()=>{const dk=F.v;kasten(0,.38,0,4.1,.62,1.72,c);mitte=[0,1.2,0];const a=[[-1.35,1,.78],[1.15,1,.78],[.72,1.55,.64],[-1,1.55,.64]],b=a.map(([p,q,r])=>[p,q,-r]);fl(a,F.glas);fl(b,F.glas);fl([a[3],a[2],b[2],b[3]],c);fl([a[1],b[1],b[2],a[2]],F.glas);fl([a[0],b[0],b[3],a[3]],F.glas);for(const p of [-1.25,1.25])for(const s of [-.8,.8])rohrQuer(p,.36,s,.36,.2,dk);if(licht&&U.a<4){for(const s of [-.6,.6]){scheibe(2.08,.72,s,.13,"#fff0c8",1);schein(2.15,.72,s,1.1,.6,"#fff0c8");scheibe(-2.08,.75,s,.1,"#ff5a44",1)}lache(5,0,3.4,.4,"#fff0c8")}});
const schaf=(x,z,w,s)=>bei(x,z,w,()=>{const f=farb(F.n,[238,230,212],.75),d=farb(F.v,[70,58,52],.6);kugel(0,.72,0,.62,.4,.38,f,9,6);kugel(.62,.95,0,.2,.17,.14,d,7,4);for(const [a,b] of [[-.32,.17],[-.32,-.17],[.32,.17],[.32,-.17]])stab([a,0,b],[a,.5,b],.045,d,0,4)});
const ente=(x,z,w,f)=>bei(x,z,w,()=>{kugel(0,.1,0,.3,.15,.17,f,8,5);kugel(.26,.32,0,.1,.1,.09,farb(F.n,[40,110,84],.8),7,4);stab([.33,.31,0],[.46,.29,0],.03,F.gold,0,4)});
/* Felder als Flickenteppich: Nachbarn teilen sich die Ecken, Farbe nach Jahreszeit */
const felder=(x0,z0,nx,nz,g,ausser)=>{const j=(i,k)=>[x0+i*g+(zufall(i*7+k*13+x0)-.5)*g*.42,z0+k*g*1.15+(zufall(i*5+k*17+z0)-.5)*g*.42],n=JZ.n,wi=JZ.schnee,
  P=n==="fruehling"?[[126,172,78],[146,182,82],[230,206,82],[120,88,64],[114,158,78]]:n==="sommer"?[[218,186,104],[130,160,76],[202,176,100],[108,144,72],[150,170,84]]:n==="herbst"?[[206,164,84],[138,98,66],[150,158,72],[122,150,70],[186,142,74]]:[[112,160,70],[134,168,78],[138,100,72],[122,152,76],[150,130,84]];
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const a=j(i,k),b=j(i+1,k),c=j(i+1,k+1),d=j(i,k+1),mx=(a[0]+c[0])/2,mz=(a[1]+c[1])/2;if(ausser(mx,mz))continue;const r=Math.floor(zufall(i*3+k*11+x0*.7+z0)*5),f=wi?misch(F.bo,P[r],.12):farb(F.bo,P[r],.7);boden([a,b,c,d].map(([p,q])=>[p,0,q]),f);
    if(r===3||r===0)for(let u=1;u<9;u++){const m=(p,q,t)=>[p[0]+(q[0]-p[0])*t,0,p[1]+(q[1]-p[1])*t],t=u/9;boden([m(a,b,t-.02),m(a,b,t+.02),m(d,c,t+.02),m(d,c,t-.02)],misch(f,F.v,.22))}
    if(Math.hypot(mx,mz)<175&&zufall(i+k*9+x0)<.62){const [p,q]=zufall(i*9+k)<.5?[a,b]:[a,d];hecke(p[0],p[1],q[0],q[1],2.1,i*31+k,wi?misch(F.n,JZ.sn,.4):farb(F.n,[82,122,62],.55))}}};
const kirche=(x,z,w)=>bei(x,z,w,()=>{belegt(0,0,13);const wd=farb(F.mt,[238,224,196],.75),dc=JZ.schnee?JZ.sn:farb(F.n,[178,84,58],.7),e=an(990);kasten(0,0,0,6.4,19,6.4,wd);kasten(0,18.6,0,7,.5,7,misch(wd,F.v,.2));mitte=[0,20,0];const ec=[[-3.4,-3.4],[3.4,-3.4],[3.4,3.4],[-3.4,3.4]];for(let k=0;k<4;k++){const a=ec[k],b=ec[(k+1)%4];fl([[a[0],19.1,a[1]],[b[0],19.1,b[1]],[0,31,0]],farb(F.n,[84,150,132],.7))}stab([0,31,0],[0,33,0],.07,F.gold);stab([-.5,32.3,0],[.5,32.3,0],.06,F.gold);
  kasten(12,0,0,18,7.4,9.4,wd);dach(12,7.4,0,18,5.2,9.4,dc,wd,.5);for(const d of [0,90,180,270])bei(0,0,d,()=>{scheibe2(0,15.4,3.24,1.25,F.hell);scheibe2(0,15.4,3.27,1.08,F.v);stab([0,15.4,3.32],[0,16.2,3.32],.05,F.gold);stab([0,15.4,3.32],[.55,15.1,3.32],.05,F.gold);fen(0,9.6,1,2.6,3.2,e,{rahmen:F.hell,spr:0,quer:2})});for(const d of [0,180])bei(12,0,d,()=>{for(let k=0;k<5;k++)fen(-7+k*3.5,1.7,1.3,3.8,4.7,e,{rahmen:F.hell,spr:1,quer:3})});kasten(0,0,3.24,2,3.4,.12,F.balk)});
/* flache Scheibe in der Wand */
const scheibe2=(x,y,z,r,f)=>{mitte=[x,y,-99];fl(K14.map(([a,b])=>[x+a*r,y+b*r,z]),f)};
const weihnachtsbaum=(x,z,h)=>{if(!advent())return;belegt(x,z,2.6);const alt=JZ;if(!JZ.schnee)jzSetzen({...JZ});tanne(x,z,h,5,F.n);jzSetzen(alt);const e=LU.hoch<6,c=[F.rot,F.gold,F.blau,F.hell];for(let k=0;k<46;k++){const u=k/46,y=h*(.13+u*.75),r=h*.215*(1-u*.9),w=k*2.4;if(k%2)kugel(x+Math.cos(w)*r,y,z+Math.sin(w)*r,.15,.15,.15,c[k%4],7,5);else{scheibe(x+Math.cos(w)*r*1.04,y+.1,z+Math.sin(w)*r*1.04,.085,e?"#ffe2a0":F.hell,1);if(e)schein(x+Math.cos(w)*r*1.04,y+.1,z+Math.sin(w)*r*1.04,.75,.5)}}
  for(let k=0;k<5;k++){const a=k*72*G,p=[[0,.62],[-.17,.12],[.17,.12]].map(([m,n])=>[m*Math.cos(a)+n*Math.sin(a),n*Math.cos(a)-m*Math.sin(a)]);schild(x,h*1.02,z,p,F.gold,e?1:5)}if(e){schein(x,h*1.02,z,2.6,.8);lache(x,z,6,.45)}};
/* Dachziegel: Reihen, unten leicht abstehend, jeder Ziegel etwas anders */
const ziegel=(y,b,h,t,ue,far,zeilen=11,sp=26)=>{const A=b/2+ue*.7,k=ue*h/(t/2),L=t/2+ue;for(const s of [-1,1])for(let r=0;r<zeilen;r++)for(let i=0;i<sp;i++){const u=r/zeilen,v=(r+1.08)/zeilen,p=(q,hh,x)=>[x,y-k+(h+k)*q+hh,s*L*(1-q)],x0=-A+2*A*(i+(r%2)*.5-.25)/sp,x1=Math.min(A,x0+2*A/sp*.97);mitte=[0,-99,0];fl([p(u,.42,Math.max(-A,x0)),p(u,.42,x1),p(Math.min(1,v),.27,x1),p(Math.min(1,v),.27,Math.max(-A,x0))],far(r*sp+i+(s>0?500:0)))}};
/* Voegel am Tag: kreisen und schlagen mit den Fluegeln */
const voegel=(t,n,r,y,f,g=.55)=>{if(U.a<2||WETTER==="r")return;for(let k=0;k<n;k++){const w=t*.09+k*.17+(k%3)*.05,R=r*(1+.16*Math.sin(k*2.3)),x=r*1.25+Math.cos(w)*R*.8,z=-r*1.1+Math.sin(w)*R*.8,h=y+Math.sin(t*.4+k)*1.6+k%4,s=Math.sin(t*5+k*1.9)*.5,a=-Math.sin(w),b=Math.cos(w);mitte=[x,h+9,z];for(const q of [-1,1]){const c=Math.cos(w)*q,d=Math.sin(w)*q,k1=g*.95,k2=g*2;fl([[x+a*g*.24,h,z+b*g*.24],[x-a*g*.2,h,z-b*g*.2],[x+c*k1-a*g*.12,h+s*g*.9+.1,z+d*k1-b*g*.12],[x+c*k1+a*g*.2,h+s*g*.9+.1,z+d*k1+b*g*.2]],f,5);fl([[x+c*k1+a*g*.2,h+s*g*.9+.1,z+d*k1+b*g*.2],[x+c*k1-a*g*.12,h+s*g*.9+.1,z+d*k1-b*g*.12],[x+c*k2-a*g*.3,h+s*g*1.1,z+d*k2-b*g*.3]],f,5)}}};
const ballon=(x,y,z,f1,f2)=>{if(U.a<3||!"kh".includes(WETTER))return;const P=[[.5,0],[1.6,1.3],[2.9,3.2],[3.5,5.2],[3.1,7],[1.9,8.3],[0,8.8]];drehen(x,y,z,P,(k,i)=>i%4<2?f1:f2,16);kasten(x,y-2.6,z,1.1,.9,1.1,F.balk);for(const a of [-.5,.5])for(const b of [-.5,.5])stab([x+a,y-1.7,z+b],[x+a*.9,y+.1,z+b*.9],.03,F.v,0,3)};
const dorf=()=>{
  const as=F.strasse,geh=JZ.schnee?misch(F.bo,F.v,.12):farb(F.bo,[202,190,168],.75),kies=JZ.schnee?F.bo:farb(F.bo,[212,190,146],.7),pfl=JZ.schnee?misch(F.bo,F.v,.1):farb(F.bo,[186,142,116],.7),linie=farb(F.n,[244,240,226],.8),gr=farb(F.n,[94,140,66],.55),holz=farb(F.n,[150,108,72],.6),weiss=F.hell;
  if(!JZ.schnee)BELAG=new Map([[geh,3],[pfl,3],[kies,5]]);
  /* erst die Felder, darauf Wege und Plaetze */
  const mitteFrei=(x,z)=>z>-24&&z<62&&Math.abs(x)<128||z<=-24&&z>-62&&x>-72&&x<38||z<0&&x>66&&x<190&&z>-135;
  felder(-420,-420,18,9,44,mitteFrei);felder(-420,-8,18,2,34,mitteFrei);felder(-420,62,18,7,44,mitteFrei);
  if(!JZ.schnee)platz(66,190,-135,-26,farb(F.bo,[92,122,62],.6));
  weg(-440,13,440,13,6,as);for(const z of [9.3,16.7])weg(-124,z,124,z,1.4,geh,true);for(let k=-40;k<40;k++)weg(k*6,13,k*6+2.6,13,.16,linie,null);for(const z of [10.15,15.85])weg(-124,z,124,z,.12,linie,null);
  weg(-17,8.6,-17,-30,3.6,kies);weg(-17,-30,-40,-120,3.6,kies);weg(-40,-120,-76,-420,3.6,kies);fleck(-17,-30,1.8,kies);fleck(-40,-120,1.8,kies);
  weg(13.6,-4,13.6,8.6,8.2,as);for(let k=0;k<4;k++)weg(9.9+k*2.5,-4,9.9+k*2.5,1.6,.1,linie,null);
  platz(-8.4,8.4,4.4,8.6,pfl);platz(-10,9.2,-15,-4.4,kies);
  if(!JZ.schnee)aus(12,()=>{for(const z of [10.05,15.95])for(let k=-9;k<9;k++)kasten(k*5+2.5,0,z,4.97,.09,.16,misch(geh,F.v,.12))});
  /* Anger mit Teich, Baum und Baenken */
  weg(0,17.4,0,29,2,kies);weg(0,29,-9,42,2,kies);weg(-9,42,-44.5,45,2,kies);fleck(0,29,1.05,kies);fleck(-9,42,1.05,kies);fleck(-44.5,44.4,1.3,kies);
  const teich=KR(26).map(([a,b],k)=>[13+a*9.4*(1+.1*Math.sin(k*1.4)),0,37+b*6.6*(1+.12*Math.cos(k*1.9))]);boden(teich.map(([x,y,z])=>[13+(x-13)*1.1,0,37+(z-37)*1.13]),JZ.schnee?F.bo:farb(F.bo,[176,158,112],.6));boden(teich,F.wasser,4);belegt(13,37,9.5);
  for(let k=0;k<30;k++){const [a,b]=KR(30)[k];if(zufall(k)<.4)continue;for(let i=0;i<3;i++){const x=13+a*10+(i-1)*.24,z=37+b*7.2;stab([x,0,z],[x+.1*(i-1),1+.6*zufall(k+i),z],.03,gr,0,3)}}
  for(const [x,z,w,s] of [[-1.8,20.5,90,1],[1.9,33,250,2]]){bei(x,z,w,()=>{kasten(0,.42,0,1.9,.09,.5,holz);kasten(0,.62,-.26,1.9,.45,.07,holz);for(const q of [-.8,.8])kasten(q,0,0,.09,.42,.45,F.v)});if(s>1&&da(720+s))mensch(x,z,1.35,F.v,0,.12)}
  weihnachtsbaum(-10.5,26,9);laterne(5.9,9.45,3.7);
  bei(-18,38,20,()=>{for(const x of [-2.2,2.2])for(const z of [-1,1])stab([x,0,z],[x,2.9,0],.07,F.rot,0,6);stab([-2.2,2.9,0],[2.2,2.9,0],.07,F.rot,0,6);for(const x of [-1,.9]){for(const q of [-.25,.25])stab([x+q,2.9,0],[x+q,.6,.2],.02,F.v,0,3);kasten(x,.55,.2,.6,.06,.3,F.blau)}});belegt(-18,38,3);
  /* Haeuserreihen beiderseits, mit Vorgarten, Zaun und Hecke */
  let s=2000;const reihe2=(x,z,dreh)=>{s+=37;const b=9+zufall(s)*2.6,h=5.2+zufall(s+1)*2.2;haus(x,z,dreh,b,h,8,s,null,null,true);bei(x,z,dreh,()=>{const fz=farb(F.n,[[244,238,222],[150,104,68],[126,150,120]][s%3],.65);for(const q of [-1,1])zaun(q*1.2,7.2,q*(b/2+1.6),7.2,fz,.95);for(const q of [-1,1])hecke(q*(b/2+1.7),6.6,q*(b/2+1.7),-9,1.5,s+q,gr);platz(-.7,.7,4,7.6,kies);
      for(let k=0;k<9;k++){const u=(k-4)*.95;if(Math.abs(u)<1)continue;const bl=JZ.schnee?gr:JZ.n==="winter"&&k%2?gr:farb(F.n,[[226,72,64],[248,196,66],[226,112,168],[120,96,206],[250,246,236]][(k+s)%5],.8);laub(u,.4,4.7,.34+.14*zufall(k+s),bl)}
      if(zufall(s+5)<.6)baum((zufall(s+6)<.5?-1:1)*(b/2-.8),-7.6,4.4+zufall(s+7)*2.2,s);if(zufall(s+8)<.5)auto(b/2+.2,5.8,90,[F.rot,F.blau,F.gold,F.hell,F.gruen][s%5])})};
  for(const x of [26,43,60,77,95,113])reihe2(x,0,0);for(const x of [-30,-47,-64,-82,-100,-117])reihe2(x,0,0);for(const x of [34,51,68,86,104])reihe2(x,26,180);for(const x of [-35,-54,-72,-90,-108])reihe2(x,26,180);
  weg(-44.5,17.4,-44.5,44,2.4,kies);weg(-44.5,44,-62,58,2.4,kies);kirche(-74,60,0);
  for(let k=-5;k<6;k++)laterne(k*22+10.4,k%2?9.75:16.25,4.4);
  /* hinter dem Haus: Obstwiese, Schafweide, Wald */
  for(let i=0;i<5;i++)for(let k=0;k<4;k++)baum(4+i*7+(zufall(i+k*5)-.5)*1.4,-27-k*7.6,4.4+zufall(i*3+k)*1.4,i*17+k*5+61);
  for(const [a,b,c,d] of [[-66,-24,-24,-24],[-24,-24,-31,-58],[-31,-58,-66,-58],[-66,-58,-66,-24]])zaun(a,b,c,d,holz);for(let k=0;k<11;k++)schaf(-60+zufall(k+4)*29,-54+zufall(k+14)*26,zufall(k)*360,k);
  for(let k=0;k<62;k++){const x=70+zufall(k+730)*112,z=-32-zufall(k+740)*98;(k%4?tanne:baum)(x,z,9+zufall(k+750)*8,k,F.n)}
  for(const [x,z,h,k] of [[-11.4,-18,9.5,3],[3.6,-19.4,8.6,17],[-24,22,7.4,29],[24,24,8.4,41],[-24,56,8,47],[28,50,7,53],[4,54,8.6,59],[-60,48,8,71],[-88,48,8.6,77],[-52,64,7,83]])baum(x,z,h,k);
  for(const [x,z] of [[-96,-150],[-112,-166],[-90,-172],[22,-192],[38,-202],[8,-206],[124,130],[138,142],[-12,172],[6,184],[-26,188],[-150,120],[64,206],[210,40],[-214,60],[-190,-60]])haus(x,z,zufall(x)*180,9+zufall(z)*4,5+zufall(x+z)*2.6,7.5,900+Math.abs(x*3+z),null,null,true);
  for(let k=0;k<70;k++){const x=(zufall(k+900)-.5)*420,z=(zufall(k+910)-.5)*420;if(z>-66&&z<64&&Math.abs(x)<130)continue;baum(x,z,6+zufall(k+920)*4,k*7)}
  /* Windmuehle, Fluegel drehen sich in bewegt */
  bei(MUEHLE[0],MUEHLE[1],MUEHLE[2],()=>{belegt(0,0,7);rohr(0,0,0,4,2.7,13,farb(F.mt,[240,230,208],.75),18,false);rohr(0,13,0,2.9,.3,3,farb(F.n,[150,84,62],.7),18);kasten(0,0,3.9,1.3,2.4,.5,F.balk);for(const y of [4.6,8.6])fen(0,y,.8,1.1,3.85-y*.1,an(990+y),{rahmen:F.hell});stab([0,13.7,0],[0,13.7,3.8],.18,F.v)});
  /* vor der Tuer: Blumenkuebel, Fahrraeder, Autos auf dem Parkplatz */
  for(const x of [-7.6,-6.6,6.6,7.6]){rohr(x,0,6,.34,.42,.55,farb(F.n,[190,100,66],.75),9);for(let k=0;k<5;k++)laub(x+(zufall(k+x)-.5)*.5,.78+zufall(k)*.2,6+(zufall(k+3)-.5)*.5,.24,k%2?gr:farb(F.n,[[232,76,92],[250,204,72],[196,92,190]][(k+Math.round(x+9))%3],.85))}
  for(const [x,c] of [[8.65,F.blau],[11.15,F.rot],[16.1,F.gold]])auto(x+.1,-1.2,90,c);
  for(const [x,c] of [[-7.4,F.rot],[-6.5,F.blau]])bei(x,3.2,80,()=>{for(const q of [-.55,.55])for(let k=0;k<10;k++){const [a,b]=KR(10)[k],[d,e]=KR(10)[(k+1)%10];stab([q+a*.33,.34+b*.33,0],[q+d*.33,.34+e*.33,0],.022,F.v,0,3)}for(const [a,b] of [[[-.55,.34],[-.15,.8]],[[-.15,.8],[.4,.8]],[[.4,.8],[0,.34]],[[0,.34],[-.15,.8]],[[.4,.95],[.55,.34]],[[-.55,.34],[0,.34]]])stab([a[0],a[1],0],[b[0],b[1],0],.028,c,0,4)})
};
const MUEHLE=[46,-128,20];
/* Autos fahren rechts, Leute gehen auf dem Gehweg, Fluegel drehen ruhig */
const dorfBewegt=t=>bei(0,0,OSTEN,()=>{const lauf=(v,o)=>((t*v+o)%440+440)%440-220,nachts=LU.std<5.5?.25:1;
  if(nachts===1||da(740)){auto(lauf(9,60),14.5,0,F.rot,true);if(nachts===1){auto(-lauf(8,250),11.5,180,F.blau,true);auto(-lauf(8,20),11.5,180,misch(F.gold,F.v,.3),true)}}
  for(let k=0;k<6;k++)if(da(750+k)){const s=k%2?1:-1;bei(s*(((t*1.2+k*37)%190+190)%190-95),k%3?9.2:16.8,0,()=>mensch(k*.013,0,1.6+k%3*.09,F.v,0,0,1,s*t*3.4+k))}
  if(!JZ.schnee&&WETTER!=="r"||U.a>0)for(let k=0;k<4;k++){const w=t*.07+k*1.6;ente(13+Math.cos(w)*(4+k),37+Math.sin(w)*(2.4+k*.5),-w/G-90,k%2?F.hell:farb(F.n,[150,108,74],.7))}
  bei(...MUEHLE,()=>{const w=t*.35;for(let k=0;k<4;k++){const a=w+k*Math.PI/2,c=Math.cos(a),s=Math.sin(a),p=(r,q)=>[c*r-s*q,13.7+s*r+c*q,3.9];stab(p(0,0),p(9.4,0),.11,F.balk,0,4);mitte=[0,13.7,-99];fl([p(1.8,.1),p(9.2,.1),p(9.2,1.7),p(1.8,1.7)],F.hell);for(let i=0;i<5;i++)stab(p(2.6+i*1.5,0),p(2.6+i*1.5,1.7),.05,F.balk,0,3)}});
  voegel(t,9,46,30,F.v);const b=Math.sin(t*.012)*26;ballon(-120+b,58+Math.sin(t*.11)*1.6,-150,F.rot,F.gold);ballon(150,44+Math.sin(t*.09+2)*1.4,150-b,F.blau,F.hell)});
/* ---------- Weltreise: Katalog bekannter Wahrzeichen. Ein neuer Ort ist ein neuer Eintrag hier.
   lage = echte Koordinaten, zone = Zeitzone, blick = echte Blickrichtung, stand = fester Standort [x, Hoehe, z],
   klima = uebliches Wetter Januar bis Dezember: k klar, h heiter, w wolkig, r Regen, d Dunst, t Tafeltuch ---------- */
const misch=(a,b,k)=>{const z=x=>typeof x==="string"?hx(x):x;return mi(z(a),z(b),k)};
const STEIN=()=>neuF([128,122,118],.36);
const vorn=(b,d,h)=>{const [x,z]=richt(b);return [-x*d,h,-z*d]};
/* Koerper aus Schichten [Hoehe, halbe Breite, vorn, hinten] */
const schichten=(l,f)=>{const e=([y,w,v,h])=>[[-.6*w,v],[.6*w,v],[w,v*.55+h*.1],[w,h*.6],[.6*w,h],[-.6*w,h],[-w,h*.6],[-w,v*.55+h*.1]].map(([x,z])=>[x,y,z]);for(let k=0;k<l.length-1;k++){const a=e(l[k]),b=e(l[k+1]);mitte=[0,(l[k][0]+l[k+1][0])/2,(l[k][2]+l[k][3])/2];for(let i=0;i<8;i++){const j=(i+1)%8;fl([a[i],a[j],b[j],b[i]],f)}}mitte=[0,0,0];fl(e(l.at(-1)),f)};
const moai=(x,z,H,s,hut)=>bei(x,z,(zufall(s)-.5)*7,()=>{const f=farb(F.n,[150,132,112],.36+zufall(s+3)*.12),b=.92+zufall(s+5)*.2,q=l=>l.map(([y,w,v,h])=>[y*H,w*H*b,v*H,h*H]);
  schichten(q([[0,.25,.17,-.17],[.3,.28,.2,-.16],[.42,.27,.15,-.16],[.49,.16,.09,-.14],[.53,.16,.2,-.14],[.6,.175,.2,-.14],[.7,.175,.15,-.14],[.82,.165,.1,-.14],[.845,.175,.2,-.14],[.9,.17,.17,-.14],[1,.14,.12,-.13]]),f);
  schichten(q([[.66,.05,.25,.1],[.7,.055,.26,.1],[.85,.03,.2,.1]]),f);for(const k of [-1,1])kasten(k*.185*H*b,.6*H,-.02*H,.03*H,.25*H,.07*H,f);kasten(0,.625*H,.17*H,.17*H*b,.016*H,.05*H,F.v);if(hut)rohr(0,H,0,.17*H,.16*H,.17*H,farb(F.n,[150,70,56],.5),9)},1.6);
const pyramide=(x,z,b,h,f,{y=0,kappe=null,n=14}={})=>bei(x,z,0,()=>{for(let k=0;k<n;k++){const r=u=>b/2*(1-u),a=r(k/n),c=r((k+1)/n),q=kappe&&k/n>.74?kappe:misch(hx(f),hx(F.v),.05*(k%2)+.05*zufall(k+b));mitte=[0,0,0];for(const d of [0,90,180,270])bei(0,0,d,()=>{mitte=[0,0,0];const p=[[-a,h*k/n,a],[a,h*k/n,a],[c,h*(k+1)/n,c],[-c,h*(k+1)/n,c]];fl(k===n-1?p.slice(0,3):p,q)})}},y);
const kamel=(x,z,g,reiter,s)=>bei(x,z,g<0?172:6+s*5,()=>{const f=farb(F.n,[176,128,80],.5),q=(a,b,c,d,e,h)=>kugel(a,b,c,d,e,h,f,12,7);q(0,1.5,0,.95,.44,.36);q(-.02,1.98,0,.38,.42,.22);q(.62,1.5,0,.42,.42,.3);for(const [a,c,k] of [[-.68,.2,.06],[-.62,-.2,-.05],[.62,.19,-.06],[.68,-.19,.08]]){stab([a,1.4,c],[a+k,.72,c],.1,f,0,7);stab([a+k,.72,c],[a+k*.4,0,c],.06,f,0,6)}stab([.9,1.5,0],[1.32,1.42,0],.15,f,0,7);stab([1.32,1.42,0],[1.5,2.2,0],.11,f,0,7);q(1.72,2.27,0,.3,.13,.12);stab([-.95,1.7,0],[-1.02,1,0],.03,f,0,4);if(reiter){const c=s?F.hell:F.rot;kugel(0,2.12,0,.5,.12,.4,F.rot,10,5);kugel(-.02,2.72,0,.2,.42,.24,c,10,7);kugel(0,3.24,0,.12,.15,.13,farb(F.n,[176,126,92],.5),9,6);kugel(-.02,3.34,0,.16,.1,.16,F.hell,9,5);for(const k of [-1,1]){stab([0,2.35,k*.16],[.3,1.75,k*.36],.09,c,0,6);stab([0,2.95,k*.2],[.42,2.5,k*.12],.06,c,0,6)}}});
const kieferPunkt=(x,z,h,s)=>{for(let k=0;k<6;k++)laub(x+(zufall(s+k)-.5)*h*.7,h*(.45+zufall(s+k*3)*.4),z+(zufall(s+k*5)-.5)*h*.7,h*.36,farb(F.n,[62,100,74],.34+.08*zufall(k+s)))};
/* Lichtpunkte einer fernen Stadt */
const stadt=(n,ort,s,b=2.6,h=5,vor=(x,z)=>[x,z+b*.8+.3])=>{for(let k=0;k<n;k++){const [x,y,z]=ort(zufall(k*1.7+s),zufall(k*2.3+s+9)),H=h*(.35+zufall(k+s*2)*.9);kasten(x,y,z,b*(.7+zufall(k+s)*.8),H,b,misch(hx(F.putz),hx(F.fern),.55));if(U.a<3)for(let i=0;i<2;i++)if(an(s*7+k*3+i)){const [X,Z]=vor(x+(zufall(k+i*7)-.5)*b,z);scheibe(X,y+H*(.3+zufall(k+i*3)*.7),Z,.42,F.w,1)}}};
Object.assign(ORTE,{
osterinsel:{reise:"Chile, Pazifik",name:"Osterinsel",rad:52,kern:[-5,4,3],lage:[-27.1,-109.3],zone:"Pacific/Easter",blick:122,nk:21,stand:vorn(122,25,2.3),klima:"hhhrrwwwhhhh",huegel:9,bau(){
  {const gr=farb(F.bo,[122,134,86],.3);wiese(gr);halme(1500,K.ort[0]*0+ORTE.osterinsel.stand[0],ORTE.osterinsel.stand[2],3,24,gr,.26,()=>0,(x,z)=>Math.hypot(x,z)>5)}
  bei(0,0,-122,()=>{const l=[];for(let k=0;k<=60;k++)l.push(Math.sinh((k-30)/6)*11);const z=x=>-19-Math.abs(x)*.07+Math.sin(x*.13)*1.6+Math.sin(x*.41+1)*.6;
    for(const [v,f,art] of [[0,STEIN(),5],[-2.2,F.hell,5],[-3,F.wasser,4]])for(let k=0;k<60;k++)boden([[l[k],0,z(l[k])+v],[l[k+1],0,z(l[k+1])+v],[l[k+1],0,-1600],[l[k],0,-1600]],f,art);
    for(let k=0;k<70;k++){const x=(zufall(k+3)-.5)*150;rohr(x,-.3,z(x)+zufall(k+8)*2-1,.5+zufall(k)*1.1,.2,.5+zufall(k+5)*1,STEIN(),6)}
    kasten(0,0,-.4,52,1.6,4.6,STEIN(),farb(STEIN(),[170,150,120],.2));for(let k=0;k<60;k++)kasten(-25.6+k*.87,.05,1.95,.8,.62+zufall(k)*.75,.3,misch(hx(STEIN()),hx(F.v),.12+zufall(k+4)*.22));for(let k=0;k<44;k++)rohr(-26+k*1.22,0,3.2+zufall(k+30)*2.4,.35+zufall(k)*.3,.18,.3+zufall(k+2)*.3,STEIN(),5);
    const h=[5.6,6.3,5.9,6.9,6.2,7.4,6.6,5.8,7.1,6.4,7.8,6.1,6.7,5.7,6.2];h.forEach((H,k)=>moai(-23.1+k*3.3,-.5,H,k*7+2,k===13));
    if(da(301))mensch(-3.6,9.5,1.75);if(da(302))mensch(-2.7,9.9,1.66)});
  /* Links die Halbinsel Poike, hinten der Krater Rano Raraku */
  const f=misch(hx(F.fern),hx(F.bo),.35);for(const [w,r,h,b] of [[62,240,30,120],[48,300,34,130],[300,190,34,64],[312,205,38,60],[268,330,22,120]]){const [x,z]=richt(w);bei(x*r,z*r,w,()=>{mitte=[0,0,0];rohr(0,-2,0,b,b*.55,h*.7,f,11,false);rohr(0,h*.7-2,0,b*.55,b*.26,h*.3,f,11)})}
  for(let k=0;k<5;k++)bei(-34-k*4,-10+k*5,k*50,()=>{const g=farb(F.n,[120,78,52],.4);schild(0,0,0,[[-.9,.8],[.8,.8],[.9,1.4],[-.9,1.4]],g);for(const x of [-.75,-.5,.5,.72])schild(0,0,0,[[x-.06,0],[x+.06,0],[x+.08,.95],[x-.08,.95]],g);schild(0,0,0,[[.7,1.1],[.95,1],[1.35,1.75],[1.1,1.85]],g);schild(0,0,0,[[1.05,1.7],[1.6,1.45],[1.65,1.6],[1.25,1.95]],g)})
}},
gizeh:{reise:"Ägypten",name:"Pyramiden von Gizeh",rad:190,kern:[60,8,-140],lage:[30,31.1],zone:"Africa/Cairo",blick:17,nk:22,stand:[0,3.2,0],klima:"hhdddkkkkkhh",huegel:8,bau(){
  const sand=farb(F.sand,[226,186,130],.5),st=farb(F.sand,[214,172,116],.5);wiese(sand);ring(520,2,20,2,misch(hx(F.fern),hx(F.sand),.4));for(let k=0;k<26;k++){const w=zufall(k+12)*360,r=22+zufall(k+22)*140,[x,z]=richt(w);fleck(x*r,z*r,4+zufall(k)*14,misch(sand,hx(k%2?F.v:F.hell),.06),k)}
  /* Lage zueinander und Hoehen massstaeblich (1:4) */
  pyramide(149.5,-268,57.5,34.7,st);pyramide(67.5,-182,53.8,34.1,st,{y:2.4,kappe:misch(st,hx(F.hell),.45)});pyramide(5,-82.5,27,16.2,st);for(const [x,s] of [[-13,.95],[-5,.8],[2.5,1]])pyramide(x-1,-58.5,9.4*s,7*s,st,{n:6});
  for(let k=0;k<46;k++){const [x,z]=[-26+zufall(k+70)*66,-50-zufall(k+80)*24];rohr(x,-.1,z,.4+zufall(k)*.7,.25,.3+zufall(k+6)*.7,st,5)}
  /* Kairo am Horizont */
  stadt(90,(a,b)=>{const [x,z]=richt(40+a*75);return [x*(330+b*60),0,z*(330+b*60)]},5,8,13,(x,z)=>[x*.97,z*.97]);
  for(const [x,z,g,r,s] of [[1.2,-15,1,1,0],[-2.6,-15.6,1,1,1],[-6.4,-16,1,0,0],[14,-24,-1,1,1]])kamel(x,z,g,r,s);if(da(311))mensch(3.5,-14.6,1.75);for(let k=0;k<7;k++)if(da(312+k))mensch(8+zufall(k)*22,-44-zufall(k+4)*14,1.7)
}},
tafelberg:{reise:"Kapstadt, Südafrika",name:"Tafelberg",rad:60,kern:[0,4,30],lage:[-33.9,18.4],zone:"Africa/Johannesburg",blick:188,nk:22,stand:vorn(188,0,2.6),klima:"ttkhhrrrhhtt",huegel:12,ohneSchatten:true,bau(){
  wiese(F.sand);bei(0,0,-188,()=>{ // Blick von Norden ueber die Bucht
    const l=[];for(let k=0;k<=60;k++)l.push(Math.sinh((k-30)/6)*11);const u=x=>-15+Math.sin(x*.11)*1.6+Math.sin(x*.29+2)*.6;for(const [v,f,art] of [[1.6,misch(hx(F.sand),hx(F.v),.18),5],[0,F.hell,5],[-1,F.wasser,4]])for(let k=0;k<60;k++)boden([[l[k],0,u(l[k])+v],[l[k+1],0,u(l[k+1])+v],[l[k+1],0,-1500],[l[k],0,-1500]],f,art);
    const fels=farb(FB(),[150,138,126],.5),hang=farb(FB(.7),[84,108,74],.5),D=-330;
    /* Tafel: unten Haenge, oben senkrechter Fels mit Rinnen */
    const n=34,X=k=>-92+k*184/n,H=k=>74+1.6*Math.sin(k*.9)+(k<2||k>n-2?-7:0),V=k=>5*zufall(k*3+1)+(k%5===2?-7:0);for(let k=0;k<n;k++){const a=X(k),b=X(k+1);mitte=[(a+b)/2,20,D-90];fl([[a*1.22,-1,D+66],[b*1.22,-1,D+66],[b*1.06,34,D+20+V(k+1)],[a*1.06,34,D+20+V(k)]],misch(hang,hx(F.v),.1*zufall(k)));fl([[a*1.06,34,D+20+V(k)],[b*1.06,34,D+20+V(k+1)],[b,H(k+1),D+V(k+1)],[a,H(k),D+V(k)]],misch(fels,hx(F.v),.16*zufall(k+8)))}
    mitte=[0,0,D-60];for(const s of [-1,1])fl([[s*112,-1,D+66],[s*150,-1,D-70],[s*92,67,D-40],[s*92,67,D]],hang);
    const spitze=(x,z,r,h,s,f2)=>gipfel(x,z,h,r*1.15,s*1.7,{fels:f2,hang,schnee:2,steil:1.15,y:-1});
    spitze(-128,D+14,66,70,1,fels);spitze(-186,D-20,70,38,3,hang);spitze(142,D+34,44,52,2,fels);spitze(182,D+56,46,26,4,hang);spitze(222,D+62,42,20,5,hang);
    stadt(150,(a,b)=>[-170+a*350,b*7*(1-Math.abs(a-.5)),D+76+b*-14],11,3.4,9);
    if(WETTER==="t"){const c=misch(U.c.h,[255,255,255],U.hellTag*.75+.12);for(let k=0;k<60;k++){const x=-94+zufall(k+4)*188,t=zufall(k+14),r=11+zufall(k+24)*12;dunst(x,80-t*t*20,D+12+t*10,r*1.7,r*(.62+.3*(1-t)),c,.86-t*.3)}}
    /* Strand mit Duenengras, Leuten und Drachen */
    for(let k=0;k<90;k++){const s=zufall(k+44)<.5?-1:1,x=s*(4.5+zufall(k+54)*22),z=-9+zufall(k+64)*16;for(let i=0;i<3;i++)stab([x+i*.09,0,z],[x+i*.2-.2,.5+zufall(k+i)*.45,z+.1],.016,farb(F.n,[128,140,80],.4),0,3)}
    if(da(321))mensch(-3,-10.5,1.78);if(da(322))mensch(-2.2,-10.8,1.66);if(da(323))mensch(4.6,-11.6,1.2);for(let k=0;k<12;k++)rohr(9+zufall(k)*12,-.2,-15.5-zufall(k+3)*5,.4+zufall(k+7)*1,.2,.5+zufall(k+9)*.7,STEIN(),6)
  });ring(700,6,34,6,F.f,90,-1,1);
},bewegt(t){bei(0,0,-188,()=>{boot3(-26,-74,80,F.rot,2,t);boot3(38,-120,110,F.blau,5,t);boot3(6,-150,60,F.gold,8,t);bei(74,-190,90,()=>{kasten(0,.2,0,5,3.4,38,F.v);kasten(0,3.6,14,4.6,6,6,F.hell);for(let k=0;k<3;k++)kasten(0,3.6,-13+k*7,4.4,2.6,6,[F.rot,F.blau,F.gold][k])})})}},
fuji:{reise:"Japan",name:"Fuji",rad:56,kern:[0,14,12],lage:[35.5,138.8],zone:"Asia/Tokyo",blick:196,nk:21,stand:vorn(196,0,15),klima:"kkhhhrrwrhkk",huegel:10,bau(){
  const bo=misch(hx(F.bo),hx(F.fern),.2);wiese(bo);ring(600,10,40,3,F.f,90,20,180);ring(560,12,46,5,F.f,90,215,360);const mo=new Date(augenblick()).getMonth(),linie=[.5,.48,.46,.52,.66,.88,2,2,1.02,.93,.7,.55][mo];
  bei(0,0,-196,()=>{
    const fels=farb(FB(.4),[96,98,128],.6),wald=farb(FB(.6),[62,92,84],.55),D=-430,P=fein([[0,2.7],[.1,2.05],[.2,1.62],[.3,1.28],[.4,1.01],[.5,.79],[.6,.61],[.7,.46],[.8,.33],[.9,.22],[1,.135]],3),n=84,H=140,ze=(k,i)=>{const w=k/n*6.2832,r=P[i][1]*H;return [Math.cos(w)*r,P[i][0]*H-2,D+Math.sin(w)*r]};
    for(let i=0;i<30;i++)for(let k=0;k<n;k++){const y=P[i][0]+.02;mitte=[0,0,D];fl([ze(k,i),ze(k+1,i),ze(k+1,i+1),ze(k,i+1)],y>linie+.1*grenze(k,n)?JZ.sn||F.schnee:misch(y<.3?wald:fels,hx(F.v),.07*zufall(k+i*7)))}fl(Array.from({length:n},(_,k)=>ze(k,30)),fels);
    /* See, Stadt und Waelder */
    boden(KR(40).map(([a,b],k)=>[-18+a*120*(1+.1*Math.sin(k*1.3)),0,-128+b*42*(1+.14*Math.cos(k*.9))]),F.wasser,4);stadt(90,(a,b)=>[-120+a*230,0,-62-b*18],21,3,4.5);stadt(50,(a,b)=>[-120+a*260,0,-182-b*22],31,3.4,5);
    for(let k=0;k<70;k++){const s=zufall(k+5)<.5?-1:1;kieferPunkt(s*(16+zufall(k+15)*60),-26-zufall(k+25)*30,4+zufall(k)*4,k)}
    /* Terrasse und fuenfstoeckige Pagode, frei erfunden */
    kasten(0,0,-1,30,12.4,16,STEIN());for(let k=0;k<12;k++)kasten(-14+k*2.5,12.401,-1,.05,.004,15.6,misch(STEIN(),F.v,.35));for(let k=0;k<7;k++)kasten(0,12.401,-8+k*2.3,29.6,.004,.05,misch(STEIN(),F.v,.35));for(let k=0;k<16;k++){const x=-14.4+k*1.92;stab([x,12.4,-8.7],[x,13.5,-8.7],.07,F.rot);}stab([-14.5,13.45,-8.7],[14.5,13.45,-8.7],.08,F.rot);stab([-14.5,12.95,-8.7],[14.5,12.95,-8.7],.05,F.rot);
    const e=an(77,"wirt"),dc=farb(F.n,[62,70,88],.35);bei(9.4,-20,20,()=>{kasten(0,0,0,8,8,8,STEIN());let y=8;for(let k=0;k<5;k++){const b=5-k*.52,h=2.5-k*.14;kasten(0,y,0,b,h,b,F.rot);for(const d of [0,90,180,270])bei(0,0,d,()=>{fen(0,.35+y,1.1-.08*k,h*.52,b/2,e,{rahmen:F.hell,spr:3,quer:0,rand:.06});for(const s of [-1,1])kasten(s*b*.36,y,b/2+.03,.16,h,.06,F.hell)});y+=h;bei(0,0,45,()=>{rohr(0,y-.42,0,(b+2.7)*.72,b*.5,.85,dc,4);rohr(0,y-.5,0,(b+2.7)*.72,(b+2.7)*.72,.1,F.gold,4,false)});if(e&&U.a<4)for(const [a,c] of [[1,1],[1,-1],[-1,1],[-1,-1]]){scheibe(a*(b/2+.75),y-.75,c*(b/2+.75),.13,"#ffcf7d",1);schein(a*(b/2+.75),y-.75,c*(b/2+.75),.9,.4*F.L)}y+=.3}stab([0,y,0],[0,y+4.4,0],.09,F.gold);for(let k=0;k<6;k++)rohr(0,y+.9+k*.45,0,.36-.03*k,.36-.03*k,.08,F.gold,8)});
    bei(0,0,0,()=>{for(const [x,z,h,s] of [[-5.4,-12.4,10.4,3.1],[-10.5,-17,10,7.7],[16,-13,8,5.2],[1.2,-17,6.6,9.4],[-15,-11,9,1.6]]){if(mo!==3){baum(x,z,h,s);continue}stab([x,0,z],[x,h*.6,z],h*.025,F.v,0,6);for(let k=0;k<46;k++){const w=zufall(s+k)*6.28,q=h*(.08+zufall(s+k*3)*.3),y=h*(.5+zufall(s+k*5)*.42);laub(x+Math.cos(w)*q,y,z+Math.sin(w)*q,h*(.1+zufall(k+s*2)*.06),farb(F.n,k%3?[250,186,206]:[255,222,232],.62+.25*zufall(k)))}}},5.6);
    for(const x of [-6.2,4.4])bei(x,-7.2,0,()=>{rohr(0,0,0,.34,.3,.25,STEIN(),6);rohr(0,.25,0,.13,.13,.75,STEIN(),6);rohr(0,1,0,.32,.36,.18,STEIN(),6);rohr(0,1.18,0,.22,.22,.36,U.a<1.5?F.w:F.glas,6);rohr(0,1.54,0,.48,0,.38,STEIN(),6);if(U.a<1.5)schein(0,1.36,0,1.7,.6)},12.4)
  })
}}});
/* Regen als feine Striche um den Standort */
const regen=t=>{const [ax,ay,az]=K.ort,f=misch(U.c.h,[255,255,255],.35);for(let k=0;k<150;k++){const w=zufall(k+7)*6.28,r=3+zufall(k+17)*13,h=((zufall(k+27)*14-t*(9+zufall(k)*3))%14+14)%14,y=ay-5+h;if(y<.2)continue;stab([ax+Math.cos(w)*r,y,az+Math.sin(w)*r],[ax+Math.cos(w)*r+.03,y+.42,az+Math.sin(w)*r],.006+.0007*r,f,5,3)}};
/* ---------- Weltreise, zweite Lieferung: mehr Wahrzeichen ---------- */
const see=(r=1500)=>{for(let k=0;k<24;k++){const [a,b]=richt(k*15),[c,d]=richt(k*15+15);boden([[0,0,0],[a*r,0,b*r],[c*r,0,d*r]],F.wasser,4)}};
/* Schirmakazie */
const akazie=(x,z,h,s)=>{const st=neuF([84,62,46],.4),g=farb(F.n,[104,122,62],.5);for(let k=0;k<4;k++){const w=s+k*1.6,a=[x+Math.cos(w)*h*.05,h*.42,z+Math.sin(w)*h*.05],e=[x+Math.cos(w)*h*(.3+.12*zufall(s+k)),h*.8,z+Math.sin(w)*h*.34];stab([x,0,z],a,h*.022,st,0,6);stab(a,e,h*.013,st,0,5)}for(let k=0;k<34;k++){const w=zufall(s+k*3)*6.28,q=Math.sqrt(zufall(s+k*5))*h*.56;laub(x+Math.cos(w)*q,h*(.84+.09*(1-q/h/.56)+.03*zufall(k+s)),z+Math.sin(w)*q,h*.15,g,1.35,.5)}};
/* Elefant, Blick nach +x, l = Laenge */
const elefant=(x,z,l,dreh,s,klein=false)=>bei(x,z,dreh,()=>{const f=farb(F.n,[128,116,106],.42),g=l/4,q=(a,b,c,d,e,h)=>kugel(a*g,b*g,c*g,d*g,e*g,h*g,f,14,8);q(-.2,2.05,0,1.35,.98,.86);q(-.95,2,0,.75,.92,.78);q(1.35,2.45,0,.68,.72,.56);
  for(const [a,c,k] of [[-1.15,.42,.1],[-1.15,-.42,-.12],[.62,.44,-.1],[.62,-.44,.14]]){rohr((a+k*.6)*g,0,c*g,.27*g,.33*g,1.7*g,f,10)}
  const r=[[1.85,2.25],[2.12,1.8],[2.2,1.3],[2.16,.85],[2.25,.5],[2.42,.42]];for(let k=0;k<5;k++)stab([r[k][0]*g,r[k][1]*g,0],[r[k+1][0]*g,r[k+1][1]*g,0],(.24-.035*k)*g,f,0,8);
  for(const c of [-1,1]){mitte=[1.2*g,2.3*g,0];const o=[[1.35,2.95],[.95,3.05],[.55,2.75],[.5,2.2],[.75,1.65],[1.1,1.75],[1.4,2.2]].map(([a,b])=>[a*g,b*g,c*(.62+.22*(1.4-a))*g]);fl(o,misch(f,F.v,.12));if(!klein)stab([1.75*g,1.95*g,c*.3*g],[2.35*g,1.75*g,c*.38*g],.055*g,F.hell,0,5)}stab([-1.62*g,2.4*g,0],[-1.78*g,1.2*g,0],.04*g,f,0,4)});
const spitzbogen=(x,y,b,h,d,f,art=0)=>{mitte=[x,y,d-99];const l=[[x-b/2,y,d],[x+b/2,y,d]],n=6;for(let k=0;k<=n;k++){const t=k/n;l.push([x+b/2*Math.max(0,Math.cos(t*1.5708))**.8*(1-.04*t),y+h*.6+h*.4*Math.sin(t*1.5708)**1.25,d])}for(let k=n-1;k>=0;k--){const t=k/n;l.push([x-b/2*Math.max(0,Math.cos(t*1.5708))**.8*(1-.04*t),y+h*.6+h*.4*Math.sin(t*1.5708)**1.25,d])}fl(l,f,art)};
const ZWIEBEL=[[.92,0],[.98,.1],[1.06,.3],[1.09,.5],[1.05,.72],[.95,.93],[.78,1.14],[.56,1.32],[.34,1.46],[.17,1.58],[.07,1.7],[0,1.86]];
const kuppel=(x,y,z,r,f,n=24)=>{drehen(x,y,z,ZWIEBEL.map(([a,b])=>[a*r,b*r]),f,n);stab([x,y+1.8*r,z],[x,y+2.35*r,z],.035*r+.02,F.gold,0,6);kugel(x,y+2*r,z,.075*r,.075*r,.075*r,F.gold,8,5)};
/* Polarlicht: weiche Vorhaenge, die sehr langsam ziehen, nie flackernd */
let PL=null;const polarlicht=(x,kam)=>{if(!ORTE[ort].polarlicht||wetterHier()==="w"||wetterHier()==="r")return;const s=reihe(U.a,[[-13,1],[-7,0]]);if(s<.03)return;
  PL=PL||document.createElement("canvas");const T=11,b0=Math.ceil(K.BR/T)+4,h0=Math.ceil(K.HO/T)+4,lx=195-K.BR/2-2*T,oy=K.OB-2*T;if(PL.width!==b0||PL.height!==h0){PL.width=b0;PL.height=h0}const p2=PL.getContext("2d");p2.setTransform(1,0,0,1,0,0);p2.clearRect(0,0,b0,h0);p2.setTransform(1/T,0,0,1/T,-lx/T,-oy/T);p2.globalCompositeOperation="lighter";
  for(let b=0;b<3;b++)for(let k=0;k<150;k++){const q0=k/150*74,w=250+q0*3.1+b*17,d=winkel(w,kam);if(Math.abs(d)>62)continue;const g=8*Math.sin(q0*.13+ZT*.03+b*2)+5*Math.sin(q0*.29-ZT*.021+b),h=16+b*11+g+7*Math.sin(q0*.07+b),p=auge(d,h),q=auge(d,h+17+6*Math.sin(q0*.21+ZT*.027+b));if(!p||!q)continue;const st=s*.62*(.2+.13*Math.sin(q0*.35+ZT*.05+b*1.7)+.07*Math.sin(q0*.9-ZT*.035))*Math.sin(Math.PI*(k+.5)/150)**.6*(1-b*.22);if(st<.012)continue;const u=(p[1]-q[1])*.14,v=p2.createLinearGradient(0,p[1]+u,0,q[1]);v.addColorStop(0,"rgba(70,255,170,0)");v.addColorStop(.18,`rgba(90,255,175,${st})`);v.addColorStop(.5,`rgba(60,205,170,${st*.45})`);v.addColorStop(1,"rgba(150,90,220,0)");p2.fillStyle=v;const B=K.f*G*3.1*1.5;p2.fillRect(p[0]-B/2,q[1],B,p[1]-q[1]+u)}
  x.save();x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";x.globalCompositeOperation="lighter";x.drawImage(PL,lx,oy,b0*T,h0*T);x.restore()};
Object.assign(ORTE,{
goldengate:{reise:"San Francisco, USA",name:"Golden Gate",lage:[37.8,-122.5],zone:"America/Los_Angeles",blick:160,nk:14,stand:[0,36,0],klima:"wwhhhnnnkkhw",huegel:8,rad:150,kern:[20,10,95],bau(){
  see();bei(0,0,-160,()=>{const rot=farb(F.n,[214,74,44],.66),dk=misch(rot,F.v,.28),gras=farb(F.n,[150,140,84],.42),fels=neuF([120,104,88],.4);
    /* Huegel unter dem Aussichtspunkt und Kueste am Nordende */
    gelaende(-150,60,42,-110,40,32,(x,z)=>{const u=Math.max(0,1-Math.hypot(x-2,(z-10)*1.05)/52),l=Math.max(0,1-Math.hypot((x+92)/72,(z+30)/92));return -4+38*u**.62+52*l**.7+(rau2(x*1.6+90,z*1.6+40)-.5)*9*Math.min(1,(u+l)*3)-(Math.hypot(x,z)<9?1.5:0)},(x,z,y,st)=>y<2.2||st>1.35?misch(fels,F.v,.12*zufall(x+z)):misch(gras,farb(F.n,[84,104,66],.42),rau2(x*3,z*3)));
    bei(-26,-92,-11.5,()=>{const D=17,L=320; // Achse der Bruecke = -z
      const seil=u=>D+3+36.5*(2*u-1)**2;
      for(const t of [0,-L]){for(const s of [-1,1]){for(const [y,h,b,q] of [[-2,20,3.1,4.4],[18,12.5,2.7,3.9],[30.5,11,2.35,3.4],[41.5,9.5,2,3],[51,7,1.7,2.6]]){kasten(s*4.1,y,t,b,h,q,rot);kasten(s*4.1,y,t,b*.45,h,q+.35,dk)}}for(const [y,h] of [[13,3],[28,3.2],[39.4,2.8],[49.4,2.4],[56,1.8]]){kasten(0,y,t,6.4,h,2.4,rot);for(let k=0;k<5;k++)kasten(-2.2+k*1.1,y+.3,t,.3,h-.6,2.8,dk)}kasten(0,-2,t,17,3.4,12,F.kante);if(U.a<2)schein(0,59.4,t,2.6,.8,"#ff7a5e")}
      for(let k=0;k<62;k++){const z=62-k*8;kasten(0,D-1.5,z-4,8.6,.5,8.05,misch(F.strasse,rot,.2));for(const s of [-4.2,4.2]){kasten(s,D-2.4,z-4,.28,.3,8,rot);kasten(s,D-.2,z-4,.24,.28,8,rot);stab([s,D-2.3,z],[s,D-.2,z-4],.11,rot,0,4);stab([s,D-.2,z-4],[s,D-2.3,z-8],.11,rot,0,4)}if(k%2===0&&z<56){const s=k%4?4.1:-4.1;stab([s,D,z],[s,D+3,z],.05,dk,0,3);if(U.a<1.5){scheibe(s*.86,D+3,z,.2,"#ffcf8a",1);schein(s*.86,D+3,z,1.7,.6,"#ffbf70")}}}
      for(const s of [-4.1,4.1]){for(let k=0;k<40;k++){const a=k/40,b=(k+1)/40;stab([s,seil(a),-L*a],[s,seil(b),-L*b],.34,rot,0,7);if(k)stab([s,seil(a),-L*a],[s,D,-L*a],.06,rot,0,3)}for(const [t,r] of [[0,1],[-L,-1]])for(let k=0;k<8;k++){const y=q=>D+40-q*41;stab([s,y(k/8),t+r*78*k/8],[s,y((k+1)/8),t+r*78*(k+1)/8],.34,rot,0,7);if(k)stab([s,y(k/8),t+r*78*k/8],[s,D,t+r*78*k/8],.06,rot,0,3)}}
      for(let k=0;k<14;k++){const z=30-zufall(k+LU.salz)*330;kasten(k%2?1.8:-1.8,D-1,z,1,.75,2.2,[F.hell,F.v,F.rot,F.blau][k%4]);if(U.a<1)schein(k%2?1.8:-1.8,D-.5,z+(k%2?-1.2:1.2),1,.7,k%2?"#ff6a50":"#fff0d0")}
    });
    /* San Francisco gegenueber */
    gelaende(-150,260,30,-600,-400,10,(x,z)=>Math.max(-3,(18+16*Math.sin(x*.021+1)+10*Math.sin(x*.05))*Math.min(1,(z+-400)/-70)*Math.max(0,1-((x-40)/215)**4))-1,()=>farb(F.fern,[112,124,96],.3));
    stadt(150,(a,b)=>[-120+a*300,8+zufall(a*99)*7,-440-b*70],41,5,9);for(let k=0;k<26;k++){const x=-96+zufall(k+7)*76,h=16+zufall(k+17)**2*46,z=-470-zufall(k+27)*50;kasten(x,8,z,6,h,6,misch(F.fern,F.putz,.4));if(U.a<3)for(let i=0;i<9;i++)if(an(900+k*9+i))scheibe(x-2.4+(i%3)*2.4,12+Math.floor(i/3)*h*.28,z+3.4,.42,F.w,1)}
    const w=U.c.h;if(WETTER==="n")for(let k=0;k<46;k++){const x=-120+zufall(k+3)*330,z=-70-zufall(k+13)*380;dunst(x,7+zufall(k+23)*13,z,44+zufall(k+33)*40,10+zufall(k+43)*9,misch(w,[255,252,246],.5*U.hellTag+.06),.62)}
  });ring(720,14,50,4,F.f,90,8,110)
},bewegt(t){bei(0,0,-160,()=>{for(const [x,z,d,f,s] of [[36,-120,70,F.blau,2],[62,-210,110,F.rot,5],[14,-250,40,F.gold,8]])boot3(x,z,d,f,s,t)})}},
lofoten:{reise:"Norwegen",name:"Lofoten",lage:[67.9,13.1],zone:"Europe/Oslo",blick:320,nk:20,stand:vorn(320,0,5.2),klima:"hhhhhkkhwwhh",huegel:10,polarlicht:true,rad:58,kern:[-15,4,-18],bau(){
  see();ring(760,8,40,3,F.f,90,40,250);bei(0,0,-320,()=>{const winter=JZ.schnee,fels=farb(FB(.55),[104,100,104],.62),hang=farb(FB(.75),[88,106,66],.55),sn=winter?-1:JZ.n==="fruehling"?.5:2,g=(x,z,h,r,s,e=1.3)=>gipfel(x,z,h,r,s,{fels,hang,schnee:sn,steil:e,n:40,m:12});
    g(-70,-240,104,104,1.2,1.1);g(-6,-320,150,118,2.6,1.35);g(58,-250,74,96,4.1,1);g(118,-262,122,112,5.3,1.25);g(-138,-276,136,118,6.7,1.2);g(30,-380,170,130,11.3,1.3);g(-200,-190,96,80,7.9);g(196,-190,84,72,9.1);
    /* Felsufer und rote Fischerhuetten auf Pfaehlen */
    const st=neuF([112,108,106],.4),gr=JZ.schnee?JZ.sn:farb(F.n,[116,130,76],.42);gelaende(-70,50,48,-58,16,30,(x,z)=>{const m=rau2(x*4+30,z*4+11),a=Math.max(0,1-Math.hypot((x+30)/34,(z+34)/17)),b=Math.max(0,1-Math.hypot((x-1)/17,(z-8)/12)),c=Math.max(0,1-Math.hypot((x-27)/15,(z+40)/11));return -2.4+6.4*a**.6+5.6*b**.45+5.2*c**.6+(m-.5)*2.6*Math.min(1,(a+b+c)*4)},(x,z,y,s)=>y<.7||s>1.1?misch(st,F.v,.16*zufall(x*3+z)):misch(gr,st,rau2(x*7,z*7)*.35));
    const rorbu=(x,z,w,b,s,c)=>bei(x,z,w,()=>{const e=an(s,"wirt"),y=2.1,dc=JZ.schnee?JZ.sn:F.v;kasten(0,y-.25,.5,b+1.4,.22,7,F.balk);for(const i of [-1,0,1])for(const k of [-2.6,.4,3.6])rohr(i*b*.45,-2.5,k,.13,.13,y+2.3,F.balk,6);bei(0,0,90,()=>{kasten(0,y,0,5.4,2.7,b,c);dach(0,y+2.7,0,5.4,2.3,b,dc,c,.4)});for(let k=0;k<Math.floor(b/.42);k++)kasten(-b/2+.21+k*.42,y,2.72,.035,2.7,.03,misch(c,F.v,.35));for(const i of [-1,1])fen(i*b*.27,y+.85,.95,1.05,2.74,e,{rahmen:F.hell});kasten(0,y,2.74,.9,2,.06,F.hell);fen(0,y+3.2,.7,.7,2.74,an(s+3),{rahmen:F.hell,spr:1,quer:1});for(const d of [90,270])bei(0,0,d,()=>{for(const i of [-1.4,1.4])fen(i,y+.85,.95,1.05,b/2,e,{rahmen:F.hell})});for(let k=0;k<5;k++)stab([-b/2-.6+k*(b+1.2)/4,y,3.9],[-b/2-.6+k*(b+1.2)/4,y+.95,3.9],.045,F.hell,0,4);stab([-b/2-.6,y+.95,3.9],[b/2+.6,y+.95,3.9],.05,F.hell,0,4);if(e&&U.a<4){schein(0,y+2.5,3.1,1.5,.7*F.L);lache(0,3.4,3,.4*F.L,WARM,y+.02)}});
    const ro=farb(F.n,[176,46,38],.62);rorbu(-9.5,-23,16,5.6,501,ro);rorbu(-18,-26,8,5.2,502,ro);rorbu(-27,-27,-6,5.8,503,farb(F.n,[204,160,74],.5));rorbu(-37,-24,-16,5.2,504,ro);rorbu(12,-33,-14,5.6,505,ro);rorbu(21,-35,-24,5.2,506,ro);rorbu(31,-33,-32,5.4,507,F.hell);
    /* Trockengestelle fuer Fisch, Steg mit Boot */
    for(let k=0;k<6;k++){const x=-30+k*3.4;for(const s of [-1.6,1.6])stab([x,2.6,-37+s],[x,7.6,-37],.07,F.balk,0,4)}for(let i=0;i<4;i++)stab([-30.6,7.3-i*1.1,-37+i*.35],[-12.4,7.3-i*1.1,-37+i*.35],.05,F.balk,0,4);if(JZ.d<140||JZ.n==="winter")for(let k=0;k<44;k++){const x=-30+k*.41;schild(x,5.6,-36.6,[[-.05,0],[.05,0],[.09,1.1],[-.09,1.1]],farb(F.n,[190,170,130],.4))}
    for(let k=0;k<16;k++)kasten(5.6,1.15,-3-k*.62,1.8,.1,.52,F.balk);for(let k=0;k<4;k++)for(const s of [-.85,.85])rohr(5.6+s,-2,-3.4-k*2.8,.1,.1,4,F.balk,6);if(da(511))mensch(5.4,-9.6,1.78,F.v,0,1.25);if(da(512))mensch(-2.2,-3.8,1.7,F.v,0,3);laterneKlein(6.3,-12.2,1.2);
  })
},bewegt(t){bei(0,0,-320,()=>{boot3(10,-15.5,64,F.rot,1,t);boot3(-4,-60,80,F.blau,1,t);boot3(16,-74,140,F.gruen,3,t)})}},
kilimandscharo:{reise:"Kenia und Tansania",name:"Kilimandscharo",lage:[-2.7,37.3],zone:"Africa/Nairobi",blick:168,nk:17,stand:vorn(168,0,3.4),klima:"hhrrrkkkkhrh",huegel:5,rad:70,kern:[0,4,40],bau(){
  const gras=farb(F.bo,[196,164,88],.42);wiese(gras);ring(760,4,16,3,F.f);for(let k=0;k<40;k++){const w=zufall(k+12)*360,r=16+zufall(k+22)*150,[x,z]=richt(w);fleck(x*r,z*r,3+zufall(k)*13,misch(gras,k%2?F.v:farb(F.bo,[132,140,78],.4),.16),k)}
  bei(0,0,-168,()=>{const fels=farb(FB(.35),[104,106,140],.62),wald=farb(FB(.5),[78,98,100],.55),H=124,Z=-470,P=[[3.1,0],[2.4,.12],[1.9,.24],[1.52,.36],[1.2,.49],[.94,.61],[.72,.73],[.54,.84],[.4,.92],[.27,.975],[.12,.99],[0,.985]],n=84,PF=fein(P,3);
    drehen(-6,-3,Z,PF.map(([r,h])=>[r*H,h*H]),(k,i)=>PF[k][1]>.865+.07*grenze(i,n)?JZ.sn||F.schnee:misch(k<9?wald:fels,F.v,.08*zufall(i*2.3+k)),n);gipfel(-186,Z+10,72,150,3.3,{fels,hang:wald,schnee:2,steil:1.1});
    for(let k=0;k<16;k++)dunst(-190+k*25,40+zufall(k)*16,Z+120,40+zufall(k+4)*26,8+zufall(k+8)*5,misch(U.c.h,[255,252,246],.55*U.hellTag+.05),.5);
    for(const [x,z,h,s] of [[11.5,-34,10.5,1.4],[-30,-62,11,4.2],[38,-88,12,6.6],[-15,-112,11,2.7],[62,-130,13,8.8],[-72,-120,12,9.4],[4,-168,11,5.5]])akazie(x,z,h,s);for(let k=0;k<26;k++){const [x,z]=richt(k*14+zufall(k)*8);akazie(x*(120+zufall(k+3)*110),z*(120+zufall(k+3)*110),9+zufall(k)*4,k*1.9)}
    elefant(-4.2,-23,5.6,186,1);elefant(3.6,-28.5,5,172,2);elefant(.2,-25.4,2.5,180,3,true);elefant(-12.5,-36,5.2,150,4);
    /* Giraffen, Grasbueschel, Lager */
    for(const [x,z,h] of [[19,-60,5.2],[23.5,-66,4.8]]){const f=farb(F.n,[190,140,78],.5);for(const k of [-.75,-.5,.5,.7])stab([x+k,0,z],[x+k*.9,h*.38,z],.09,f,0,5);kugel(x,h*.44,z,1.05,.5,.42,f,10,6);stab([x+.8,h*.47,z],[x+1.55,h*.92,z],.17,f,0,6);kugel(x+1.85,h*.95,z,.42,.17,.16,f,8,5)}
    halme(1700,0,0,3,34,gras,.62);
    bei(-17,14,200,()=>{const e=an(530,"wirt");for(const x of [0,6.4]){mitte=[x,0,0];const c=farb(F.n,[206,186,142],.5);fl([[x-2.2,0,2.6],[x-2.2,0,-2.6],[x,3.1,-2.6],[x,3.1,2.6]],c);fl([[x+2.2,0,2.6],[x+2.2,0,-2.6],[x,3.1,-2.6],[x,3.1,2.6]],c);fl([[x-2.2,0,2.4],[x+2.2,0,2.4],[x,3.1,2.4]],e?misch(c,F.w,.6*F.L):c,e&&F.L>.6?1:0)}if(auf0(.2)){for(let k=0;k<5;k++)scheibe(3+(k-2)*.14,.35+zufall(k)*.4,6,.18,"#ffb04a",1);schein(3,.6,6,3.6,.8);lache(3,6,6,.6);if(da(531))mensch(1.7,6.8,1.75);if(da(532))mensch(4.5,6.4,1.68)}});
  })
}},
tadschmahal:{reise:"Agra, Indien",name:"Tadsch Mahal",lage:[27.2,78],zone:"Asia/Kolkata",blick:0,nk:17,stand:[0,3,0],klima:"dhkkddrrrkkd",huegel:4,rad:72,kern:[0,6,-52],bau(){
  const ra=farb(F.bo,[104,132,72],.42),weiss=misch(F.hell,[255,246,232],.34*U.hellTag+.04),sand=farb(F.n,[186,104,76],.5),grau=misch(weiss,F.v,.32),nis=misch(weiss,F.v,.5);wiese(ra);ring(620,3,14,2,F.f);
  const Q=(x0,x1,z0,z1,f,art)=>{if(f===sand){const a=x1-x0>z1-z0,m=(x0+x1)/2,n=(z0+z1)/2,b=Math.min(x1-x0,z1-z0),p=a?wo(x0,0,n):wo(m,0,z0),q=a?wo(x1,0,n):wo(m,0,z1);WEGE.push({a:[p[0],p[2]],b:[q[0],q[2]],br:b,geh:false})}boden([[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]],f,art)};Q(-6.4,6.4,-44,12,sand);Q(-3.6,3.6,-43,11,misch(weiss,sand,.5));halme(900,0,0,9,34,ra,.2,()=>0,(x,z)=>Math.abs(x)>10&&z>-43&&z<12);Q(-40,40,-52,-44,sand);for(const s of [-1,1]){Q(s*20-1.6,s*20+1.6,-44,12,sand);Q(s*8.4-.5,s*8.4+.5,-44,12,misch(ra,F.v,.2))}Q(-3,3,-42.4,-6,F.wasser,4);
  for(const s of [-1,1])for(let k=0;k<8;k++){const z=-9-k*4.6,x=s*8.2,g=farb(F.n,[52,88,58],.45);rohr(x,0,z,.09,.07,.6,F.v,6);for(let i=0;i<9;i++)laub(x+(zufall(k+i)-.5)*.12,.8+i*.42,z,.62-.052*i,g,.8,1)}
  bei(0,-78,0,()=>{const S=19,h=2.7;kasten(0,0,0,S*2+14,.7,S*2+12,sand);kasten(0,.5,0,S*2,h-.5,S*2,weiss);for(const d of [0,90,180,270])bei(0,0,d,()=>{for(let k=0;k<17;k++)spitzbogen(-S+1.15+k*2.23,.75,1.5,1.6,S+.03,grau)});
    const B=11.4,c=4.4,H=14.4,ec=[[-B+c,B],[B-c,B],[B,B-c],[B,-B+c],[B-c,-B],[-B+c,-B],[-B,-B+c],[-B,B-c]];bei(0,0,0,()=>{for(let k=0;k<8;k++){const [a,b]=ec[k],[x,z]=ec[(k+1)%8];mitte=[0,H/2,0];fl([[a,0,b],[x,0,z],[x,H,z],[a,H,b]],weiss)}fl(ec.map(([a,b])=>[a,H,b]),weiss);
      for(const d of [0,90,180,270])bei(0,0,d,()=>{kasten(0,0,B-.3,8.8,17.2,1.5,weiss);const v=B+.47;for(const [b2,h2,q,f] of [[7.6,16.2,.01,grau],[7.2,15.9,.02,weiss],[5.9,13.4,.03,grau]]){mitte=[0,0,-99];fl([[-b2/2,.2,v+q],[b2/2,.2,v+q],[b2/2,h2,v+q],[-b2/2,h2,v+q]],f)}spitzbogen(0,.2,5.5,12.6,v+.05,misch(weiss,F.v,.4));spitzbogen(0,.2,4.5,10.6,v+.08,misch(weiss,F.v,.62));spitzbogen(0,.2,1.9,4.6,v+.11,an(541)?misch(F.v,F.w,.25*F.L):F.v);for(const s of [-1,1]){rohr(s*4.4,0,v-.1,.26,.22,19.6,weiss,8);kugel(s*4.4,19.9,v-.1,.3,.45,.3,weiss,8,6);for(const y of [.5,7.3]){spitzbogen(s*5.85,y,2.1,5.9,B+.04,grau);spitzbogen(s*5.85,y+.1,1.6,5.1,B+.07,nis)}}});
      for(const d of [45,135,225,315])bei(0,0,d,()=>{const v=(B-c/2)*1.4142;for(const y of [.5,7.3]){spitzbogen(0,y,3.4,5.9,v+.04,grau);spitzbogen(0,y+.1,2.6,5.2,v+.07,nis)}});
      for(const d of [45,135,225,315]){const [x,z]=richt(d).map(q=>q*9.6);for(let k=0;k<8;k++){const [a,b]=richt(k*45);rohr(x+a*2,H,z+b*2,.17,.17,3,weiss,6)}rohr(x,H+3,z,2.7,2.6,.35,weiss,16);kuppel(x,H+3.35,z,2.05,weiss,18)}
      rohr(0,H,0,6.7,6.6,3.6,weiss,32);rohr(0,H+3.5,0,6.9,6.9,.35,grau,32);kuppel(0,H+3.85,0,6.6,weiss,36)},h);
    for(const [x,z] of [[-1,-1],[1,-1],[1,1],[-1,1]])bei(x*(S-1.6),z*(S-1.6),0,()=>{rohr(0,h-.6,0,1.5,1.45,1.2,weiss,16);rohr(0,h,0,1.25,.86,15.4,weiss,18);for(const y of [5,10,15.2])rohr(0,h+y,0,1.5-y*.018,1.5-y*.018,.28,grau,18);for(let k=0;k<8;k++){const [a,b]=richt(k*45);rohr(a*.7,h+15.5,b*.7,.08,.08,1.4,weiss,5)}rohr(0,h+16.9,0,1.05,1,.16,weiss,14);kuppel(0,h+17.05,0,.78,weiss,14)});
  });
  /* Moschee und Gegenstueck aus rotem Sandstein, Torhaus im Ruecken */
  for(const [x,d] of [[-58,90],[58,-90]])bei(x,-78,d,()=>{kasten(0,0,0,30,9,11,sand);kasten(0,0,4.6,7,11.6,3,sand);const v=6.13;spitzbogen(0,.2,5,9.6,v,weiss);spitzbogen(0,.2,4.3,8.8,v+.03,misch(sand,F.v,.6));for(const s of [-1,1]){spitzbogen(s*8.6,.2,4.6,6.8,5.53,weiss);spitzbogen(s*8.6,.2,3.9,6.2,5.56,misch(sand,F.v,.6));kuppel(s*8.6,9.6,0,2.9,weiss,20)}rohr(0,9,0,3.7,3.7,1.4,sand,20);kuppel(0,10.4,0,3.6,weiss,22)});
  bei(0,46,180,()=>{kasten(0,0,0,26,13,12,sand);kasten(0,0,5.4,10,16,2.4,sand);spitzbogen(0,.1,6.4,12.6,6.63,weiss);spitzbogen(0,.1,5.4,11.4,6.66,F.v);for(const x of [-12,12])for(const z of [-5,5])kuppel(x,13.6,z,1.6,weiss,14);for(let k=0;k<11;k++)kuppel(-4.4+k*.88,16,5.6,.38,weiss,8)});
  for(let k=0;k<20;k++)if(da(560+k)){const s=k%2?1:-1;mensch(s*(4.3+zufall(k)*1.5),-10-zufall(k+4)*32,1.62+zufall(k+9)*.2)}
  for(let k=0;k<34;k++){const s=k%2?1:-1,x=s*(26+zufall(k+5)*26),z=-46+zufall(k+15)*70;baum(x,z,5+zufall(k)*3.4,k*2.1)}
}},
machupicchu:{reise:"Peru",name:"Machu Picchu",lage:[-13.2,-72.5],zone:"America/Lima",blick:335,nk:6,stand:[0,83,0],klima:"rrrwkkkkhhrr",huegel:22,rad:130,kern:[-34,52,-76],bau(){
  const wald=farb(F.n,[74,106,60],.5),gr=farb(F.n,[122,150,76],.5),stn=farb(F.n,[176,168,150],.5),fe=farb(F.n,[112,108,100],.45);wiese(misch(F.fern,wald,.35));
  bei(0,0,-335,()=>{const grat=z=>reihe(-z,[[-30,96],[-6,82],[10,77],[34,60],[60,50.5],[132,48],[150,42],[172,40],[190,38],[202,36],[226,32],[262,20]]),br=z=>reihe(-z,[[-30,60],[10,34],[60,40],[128,36],[156,24],[190,15],[230,30]]);
    const H=(x,z)=>{const u=Math.abs(x-4*Math.sin(z*.03))/br(z);let y=grat(z)-Math.max(0,u-.42)**1.15*(z<-150?62:58)+(rau2(x*2.1+200,z*2.1+50)-.5)*(u>.45||z<-146?15:1.2);if(z<-14&&z>-128&&u<.95&&(u>.38||z>-54)){const q=2.1;y=Math.floor(y/q)*q+Math.min(q,(y/q-Math.floor(y/q))*q*5)}return Math.max(-4,y)};
    gelaende(-96,96,88,-262,34,130,H,(x,z,y,st)=>{const u=Math.abs(x)/br(z);return z<-14&&z>-128&&u<1&&st>.62?misch(stn,F.v,.16*zufall(x+z*3)):st>2.3&&zufall(x*1.7+z)<.6?misch(fe,F.v,.2*zufall(x*z)):u>.95||z<-146?misch(wald,F.v,.2*zufall(x*2+z)):misch(gr,wald,.4*rau2(x*5,z*5))});
    gipfel(7,-192,92,46,2.2,{fels:misch(wald,fe,.55),hang:wald,schnee:2,steil:.74,y:26,n:44,m:14});gipfel(-27,-176,46,26,5.1,{fels:misch(wald,fe,.45),hang:wald,schnee:2,steil:.78,y:26});halme(1100,0,0,2.4,22,gr,.24,(x,z)=>H(x,z),(x,z)=>z<4&&z>-26);
    /* Mauern ohne Daecher, mit Giebeln */
    const mauer=(x,z,w,b,t,s)=>{const y=H(x,z)-.4;bei(x,z,w,()=>{const h=2.3,d=.5;kasten(0,0,-t/2,b,h,d,stn);kasten(-b*.32,0,t/2,b*.36,h,d,stn);kasten(b*.32,0,t/2,b*.36,h,d,stn);for(const i of [-1,1]){kasten(i*b/2,0,0,d,h,t,stn);mitte=[0,h,0];for(const q of [-d/2,d/2])fl([[i*b/2+q,h,-t/2],[i*b/2+q,h,t/2],[i*b/2+q,h+1.9,0]],stn);for(const q of [-1,1])fl([[i*b/2-d/2,h,q*t/2],[i*b/2+d/2,h,q*t/2],[i*b/2+d/2,h+1.9,0],[i*b/2-d/2,h+1.9,0]],misch(stn,F.v,.12))}},y)};
    let s=0;for(const [x0,n,z0] of [[-15,4,-60],[-14,4,-69],[-16,3,-79],[-16,3,-90],[-15,4,-101],[-14,3,-112],[9,2,-64],[10,3,-75],[9,3,-88],[8,3,-101],[7,2,-114]])for(let k=0;k<n;k++){s++;if(zufall(s+3)<.14)continue;mauer(x0+(x0<0?1:1)*k*4.6+(zufall(s)-.5)*.8,z0+(zufall(s+20)-.5)*1.2,(zufall(s+9)-.5)*7,3.9,3.4+zufall(s)*.7,s)}
    for(const [x,z,h] of [[2,-94,4.4],[1,-73,3.8],[-22,-86,4]]){const y=H(x,z)-.4;bei(x,z,0,()=>{rohr(0,0,0,h*.05,h*.03,h*.5,F.v,5);for(let k=0;k<7;k++)laub((zufall(k+h)-.5)*h*.6,h*(.5+zufall(k*3)*.4),(zufall(k*5)-.5)*h*.6,h*.27,gr)},y)}
    /* Lamas auf der Wiese vorn, Leute auf den Wegen */
    const lama=(x,z,c,w)=>bei(x,z,w,()=>{const f=farb(F.n,c,.55);for(const k of [-.42,-.3,.34,.46])rohr(k,0,k%.2>0?.14:-.14,.05,.06,.75,f,6);kugel(0,1,0,.66,.32,.3,f,12,7);stab([.48,1.1,0],[.74,1.75,0],.12,f,0,7);kugel(.86,1.82,0,.2,.12,.1,f,8,5);for(const q of [-.05,.05])stab([.76,1.88,q],[.74,2.06,q],.025,f,0,4)},H(x,z)-.05);lama(-3.4,-11.5,[226,214,194],30);lama(-5.6,-13.6,[146,104,72],150);lama(4.8,-13.2,[204,184,156],200);
    for(let k=0;k<11;k++)if(da(580+k)){const x=-12+zufall(k)*22,z=-24-zufall(k+3)*80;mensch(x,z,1.7,F.v,0,H(x,z))}
    for(const [x,z,h,r,q] of [[-120,-240,150,120,1],[130,-250,140,116,2],[-46,-400,190,140,3],[74,-420,172,140,4],[-210,-140,150,120,5],[215,-150,160,124,6],[-200,20,140,120,7],[210,60,150,130,8],[0,230,170,150,9],[-150,200,150,130,10],[160,220,150,130,11],[-260,-330,190,150,12],[250,-340,180,150,13]])gipfel(x,z,h,r,q,{fels:misch(wald,fe,.5),hang:wald,schnee:h>185?.86:2,steil:1.05});
    const w=misch(U.c.h,[255,253,248],.6*U.hellTag+.05);for(let k=0;k<52;k++){const s=k%2?1:-1,x=s*(42+zufall(k+2)*120),z=40-zufall(k+12)*330;dunst(x,22+zufall(k+22)*34,z,26+zufall(k+32)*30,8+zufall(k+42)*8,w,.6)}
  })
}}});
/* ---------- Sternhimmel ---------- */
/* Viele schwache Sterne dazwischen, erfunden, drehen sich aber mit */
const STAUB=Array.from({length:1500},(_,k)=>[zufall(k+1)*24,Math.asin(zufall(k+2000)*2-1)/G,4.2+zufall(k+4000)*1.5]);
/* Milchstrasse: weiche Flecken entlang der galaktischen Ebene, zur Mitte im Schuetzen heller */
const MILCH=Array.from({length:120},(_,k)=>{const l=k*3,d=(122.93-l)*G;return [rund(192.86+Math.atan2(Math.sin(d),-Math.sin(27.13*G)*Math.cos(d))/G)/15,Math.asin(Math.cos(27.13*G)*Math.cos(d))/G,.45+.55*Math.cos(l*G/2)**2]});
const FLECK=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(190,205,255,1)");g.addColorStop(.5,"rgba(190,205,255,.35)");g.addColorStop(1,"rgba(190,205,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return c})();
let sternJetzt=null; // je Zeitpunkt einmal gerechnet
const vek=q=>[Math.cos(q.hoch*G)*Math.sin(q.ri*G),Math.sin(q.hoch*G),Math.cos(q.hoch*G)*Math.cos(q.ri*G)],abstand=(a,b)=>{const u=vek(a),v=vek(b);return Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]+u[2]*v[2])))/G};
const sterneSetzen=()=>{const t=augenblick(),o=s=>{const q=sternOrt(s[0],s[1],t,LAGE);q.m=s[2];return q};sternJetzt={staub:STAUB.map(o).filter(q=>q.hoch>0),milch:MILCH.map(o).filter(q=>q.hoch>-8),bilder:Object.entries(BILDER).map(([n,[s,li]])=>{const p=s.map(o),v=p.map(vek).reduce((a,b)=>a.map((x,k)=>x+b[k])),l=Math.hypot(...v),mm={hoch:Math.asin(v[1]/l)/G,ri:rund(Math.atan2(v[0],v[2])/G)};return {n,s:p,li:li?li.split(" ").map(x=>[...x].map(z=>parseInt(z,36))):[],mm,r:Math.max(...p.map(q=>abstand(q,mm)))}})}};
const sternDunkel=()=>reihe(U.a,[[-14,1],[-6,0]])*(U.M.hoch>0?1-.4*U.hell:1);
/* Nichts ist von Anfang an eingezeichnet: Ein Sternbild findet, wer einen seiner Sterne antippt. Danach bleiben seine Linien
   zart stehen. FUND merkt sich nur Namen, nur auf dem Geraet. SICHT = wie weit die Linien gezeichnet sind, BETONT = angetippt oder in der Bildmitte. */
/* Reisefunde sieht man aus Mitteleuropa nie, sie zaehlen extra */
let mittig=null,wahl=null,stern=-1,ruf=null,alleBilder=false;const SICHT={},BETONT={};
const FUND=new Set(),/* Nachlesen bei jedem Oeffnen: eine eingelesene Sicherung kann welche mitbringen */ fundeLesen=()=>{try{for(const n of JSON.parse(lokal("sternbilder")||"[]"))if(istBild(n))FUND.add(n)}catch{/* unlesbar */}},merken=()=>{lokalSetzen("sternbilder",JSON.stringify([...FUND]))};
const hinsehen=dt=>{const hier={ri:blick,hoch:K.nk},da=K.e>.85&&sternDunkel()>.12;let best=99,laeuft=false;const vor=mittig;mittig=null;if(da)for(const b of sternJetzt.bilder){if(!FUND.has(b.n)||b.mm.hoch<4)continue;const d=abstand(b.mm,hier)-(b.n===vor?3:0);if(d<best&&d<Math.max(13,b.r+3)){best=d;mittig=b.n}}
  const zu=(T,n,z,auf,ab)=>{const v=T[n]||0;if(v===z)return;T[n]=ruhig?z:z>v?Math.min(z,v+dt/auf):Math.max(z,v-dt/ab);laeuft=true};for(const b of sternJetzt.bilder){if(!b.li.length)continue;zu(SICHT,b.n,(alleBilder||FUND.has(b.n))&&K.e>.5?1:0,1.6,.8);zu(BETONT,b.n,alleBilder||da&&(wahl?b.n===wahl:b.n===mittig)?1:0,.7,.7)}return laeuft};
const sterneMalen=(x,kam,so)=>{const B=K.BR/2+6,st=(q,k)=>{const p=auge(winkel(q.ri,kam),q.hoch);if(!p||Math.abs(p[0]-195)>B||p[1]<K.OB-5||p[1]>K.OB+K.HO)return p;x.globalAlpha=Math.min(1,so*k*(1.5-.18*q.m));x.fillStyle="#fff";x.beginPath();x.arc(p[0],p[1],Math.max(.6,2.7-.4*q.m),0,7);x.fill();return p};
  const g=K.f*.34;for(const q of sternJetzt.milch){const p=auge(winkel(q.ri,kam),q.hoch);if(!p||Math.abs(p[0]-195)>B+g)continue;x.globalAlpha=so*so*.12*q.m;x.drawImage(FLECK,p[0]-g/2,p[1]-g/2,g,g)}
  for(const q of sternJetzt.staub)st(q,1);for(const b of sternJetzt.bilder){const p=b.s.map(q=>st(q,1.15)),k=SICHT[b.n]||0,t=BETONT[b.n]||0;if(k<=0||!b.li.length)continue;const an=Math.min(1,so*1.3);x.strokeStyle="#ffe2a8";x.lineWidth=1.1+.5*t;x.lineCap="round";x.globalAlpha=an*(.28+.6*t)*Math.min(1,k*3);
    b.li.forEach(([i,j],n)=>{const u=Math.max(0,Math.min(1,k*b.li.length-n));if(!u||!p[i]||!p[j])return;const [a,c]=[p[i],p[j]];x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(a[0]+(c[0]-a[0])*u,a[1]+(c[1]-a[1])*u);x.stroke()});
    if(t<=0)continue;const da=p.filter(q=>q&&Math.abs(q[0]-195)<B);if(!da.length)continue;x.fillStyle="#ffe9c0";
    if(b.n===wahl){const F='"Segoe UI Variable","Segoe UI",system-ui,sans-serif',hell=b.s.map((q,i)=>[q.m,i]).filter(([,i])=>!GRIECHISCH.has(NAMEN[b.n][i])).sort((u,v)=>u[0]-v[0]).slice(0,4).map(q=>q[1]);if(stern>=0&&!hell.includes(stern))hell.unshift(stern);if(stern>=0&&p[stern]){x.globalAlpha=an;x.lineWidth=1.8;x.beginPath();x.arc(p[stern][0],p[stern][1],11,0,7);x.stroke()}
      const belegt=[];for(const i of stern>=0?[stern,...hell.filter(q=>q!==stern)]:hell){const q=p[i];if(!q)continue;x.font=(i===stern?"650 14.5px ":"500 13px ")+F;const n=NAMEN[b.n][i],w=x.measureText(n).width,re=q[0]+14+w<195+K.BR/2-4&&q[0]>=mitteX(da),links=195-K.BR/2+5,passt=re||q[0]-14-w>links,X=passt?re?q[0]+14:q[0]-14-w:Math.max(links,Math.min(195+K.BR/2-5-w,q[0]-w/2)),Y=q[1]+(passt?4.5:24);if(belegt.some(z=>X<z[0]+z[2]+4&&X+w>z[0]-4&&Math.abs(Y-z[1])<15))continue;belegt.push([X,Y,w]);x.textAlign="left";x.globalAlpha=an*t*(i===stern?1:.86);x.fillText(n,X,Y)}}
    else{const mx=mitteX(da),un=Math.max(...da.map(q=>q[1])),ob=Math.min(...da.map(q=>q[1])),yy=un+30<Math.min(hoeheY(4),K.OB+K.HO-110)?un+30:ob-18;x.globalAlpha=an*t;x.font='600 17px "Segoe UI Variable","Segoe UI",system-ui,sans-serif';x.textAlign="center";const br=x.measureText(b.n).width/2+14;x.fillText(b.n,Math.max(195-K.BR/2+br,Math.min(195+K.BR/2-br,mx)),yy)}}x.globalAlpha=1};
const mitteX=l=>(Math.min(...l.map(q=>q[0]))+Math.max(...l.map(q=>q[0])))/2;
/* Antippen: Ein gefundenes trifft man auch ungefaehr, ein neues nur auf einem seiner Sterne. Teilen sich zwei einen Stern, gewinnt das neue. */
const sternTipp=(X,Y)=>{if(sternDunkel()<.12)return null;let best=null,ab=1;for(const b of sternJetzt.bilder){if(!b.li.length||b.mm.hoch<4)continue;const alt=FUND.has(b.n);for(const q of b.s){const p=q.hoch>0&&auge(winkel(q.ri,blick),q.hoch);if(!p)continue;const d=Math.hypot(p[0]-X,p[1]-Y)/(alt?52:27)+(alt?.02:0);if(d<ab){ab=d;best=b}}}return best};
/* Wann es an diesem Abend dunkel genug ist; null, wenn es gar nicht dunkel wird */
const dunkelUhr=()=>{const alt=uhrz;let best=null,tief=99;const ab=ZONE?alt:12;for(let u=ab;u<ab+(ZONE?24:22);u+=.1){uhrz=u;const h=sonne(augenblick(),LAGE).hoch;if(h<-13){best=u;break}if(h<tief){tief=h;if(h<-7)best=u}}uhrz=alt;return best};
/* Im Polarsommer: der naechste Tag, an dem es ueberhaupt dunkel wird, als [Tage, Uhrzeit] */
let nachtMerk=["",null];const naechsteNacht=()=>{const s=Z.tag+"|"+LAGE;if(nachtMerk[0]===s)return nachtMerk[1];const alt=Z.tag;let q=null;for(let d=1;d<220&&!q;d++){Z.tag=alt+d;const u=dunkelUhr();if(u!==null)q=[d,u]}Z.tag=alt;nachtMerk=[s,q];return q};
/* ---------- Bedienung ---------- */
const W=document.createElement("div");W.className="um3";W.tabIndex=-1;W.setAttribute("role","dialog");W.setAttribute("aria-label","Umsehen");let vonKnopf=null;W.innerHTML=UMINNEN;
const $=s=>W.querySelector(s),sky=$("#himmel"),hy=W;const VORN=hinaufBauen({K,FO,HY,auge,hoeheY});sky.after(VORN.vorn,VORN.fall);let gl3=$("#szene"),ruhig=false,HW="",HW3="k",HL=null;
let Z={tag:0},uhrz=20,ort="pub",heim="pub",eigen={lage:MITTE,richt:null},blick=180,neuBauen=true,letzte=0,bauZeit=0,jetztUhr=null,jetztTag=0,M3=null;
/* Das Wetter der Karte gilt auch hier: Schnee liegt und faellt, Regen und Nebel ebenso */
const WET3={wolken:"h",wind:"h",bedeckt:"w",nebel:"n",regen:"r",schnee:"w",gewitter:"r"},heimWetter=()=>ORTE[ort].reise?"":HW;
/* Am eigenen Ort: das Motiv als Zeichnung oder, wo es ein 3D-Modell gibt, als Foto. Die Fotos macht startbild.ts; holen(zeit, da) reicht sie her, sofort oder spaeter.
   Bis dahin steht das vorige Bild da, beim ersten Mal die Zeichnung */
const daheim=()=>!ORTE[ort].reise;let holen=null,imFenster=false,/* fuer das Foto ohne Nebel: den legt das Fenster darueber */nurMotiv=false,bildFuer="",zurMitte=false;
const motivSetzen=()=>{const s=[ort,augenblick(),LAGE,RICHTUNG,HW,HL].join("|");if(s===bildFuer)return;const leer=!bildFuer.startsWith(ort+"|");bildFuer=s;let da=false;holen?.(augenblick(),c=>{if(!c||bildFuer!==s)return;da=true;VORN.foto(ort,c,!ruhig&&K.u>0)});if(!da&&(leer||!holen))VORN.zeichnung(ort,ortsBild({motiv:ort,name:ORTE[ort].name,lage:LAGE,richtung:RICHTUNG,wetter:HW,liegt:HL??undefined,vorn:true},augenblick(),true))};
const FALL={regen:"regen",gewitter:"regen",schnee:"schnee",nebel:"nebel"};
/* Wird es zu langsam, zeichnet das Handy stufenweise groeber */
let guete=1;const passend=()=>{const q=Math.min(2,devicePixelRatio||1)*guete,w=hy.clientWidth||390,h=hy.clientHeight||844,s=Math.max(w/390,h/844);K.BR=w/s;K.HO=h/s;K.OB=918-K.HO;for(const l of [sky,gl3]){l.width=Math.round(w*q);l.height=Math.round(h*q)}};
const bauen=()=>{const a=performance.now(),o=ORTE[ort],heim2=imFenster&&daheim(),vorher=U?.kam;if(heim2)motivSetzen();WETTER=wetterHier();OSTEN=-blickRicht(LAGE[0]);umstaende(o,ort);sterneSetzen();if(heim2){/* das Motiv bleibt im Bild stehen, auch wenn sich der Blick mit der Uhrzeit etwas dreht */blick=zurMitte?U.kam:rund(blick+winkel(U.kam,vorher));zurMitte=neuBauen=false;bauZeit=performance.now()-a;return}topf=[];klar=[];grund=[];wasser=[];nasses=[];WEGE=[];DINGE=[];BELAG=new Map();LAMPEN=[];lage=[[1,0,0,1,0,0,0,1]];o.bau();if(WETTER==="n"&&!o.reise&&!nurMotiv)nebeln();M3.lade("grund",grund);M3.lade("wasser",wasser);M3.lade("nass",nasses);M3.lade("fest",glatt(topf));M3.lade("klar",klar);neuBauen=false;bauZeit=performance.now()-a};
const RN=["Norden","Nordosten","Osten","Südosten","Süden","Südwesten","Westen","Nordwesten"];
/* Ein Bild. Die ersten Zehntel blenden von der Startseite ueber, dann kippt der Blick nach oben. */
const malen3=(t,dt)=>{if(neuBauen)bauen();const o=ORTE[ort];K.u=ruhig?+K.offen:Math.max(0,Math.min(1,K.u+(K.offen?dt/1.9:-dt/1.1)));
  if(ruf){const w=winkel(ruf.ri,blick),h=ruf.hoch-K.wunschNk,q=ruhig?1:1-Math.exp(-dt*3.2),z=Math.log(ruf.f/K.wunschF);blick=rund(blick+w*q);K.wunschNk+=h*q;K.wunschF*=Math.exp(z*q);if(Math.abs(w)+Math.abs(h)+Math.abs(z)*9<.2)ruf=null}
  if(!K.offen&&K.u>0)blick=rund(blick+winkel(U.kam,blick)*(1-Math.exp(-dt*5)));
  kameraSetzen(o);const da=Math.min(1,K.u/.22);const zuHaus=daheim();sky.style.opacity=da;gl3.style.opacity=zuHaus?0:da;HANDY.classList.toggle("umweg",K.u>=.99);
  ZT=ruhig?0:t;const regt=hinsehen(dt);himmel(sky,blick,o);if(zuHaus){const x=sky.getContext("2d"),neben=winkel(blick,U.kam),art=wetterWahl[ort]?null:FALL[HW]||null,neb=art==="nebel"?nebelFarbe():null;x.globalAlpha=1;VORN.umrisse(x,neben,F,U.hellTag,neb);VORN.stellen(hy.clientWidth||390,hy.clientHeight||844,neben,da);VORN.wetter(art,ruhig?3:t,blick,neb||mi(U.c.h,[255,255,255],art==="schnee"?.35+.5*U.hellTag:.35),da)}
  else{VORN.stellen(390,844,0,0);VORN.wetter(null);topf=[];klar=[];o.bewegt?.(ruhig?3:t);if(WETTER==="r")regen(ruhig?3:t);M3.lade("bfest",topf);M3.lade("bklar",klar);M3.bild(blick,o,ruhig?3:t)}$("#richtung").textContent=RN[Math.round(blick/45)%8];return regt};
const legende=()=>{const l=$("#legende"),b=wahl&&BILDER[wahl];W.classList.toggle("legt",!!b);if(!b)return;$("#lname").textContent=wahl;$("#lsterne").replaceChildren(...NAMEN[wahl].map((n,i)=>[b[0][i][2],n,i]).sort((x,y)=>x[0]-y[0]).map(([m,n,i])=>{const k=document.createElement("button"),p=document.createElement("i");k.type="button";p.style.width=p.style.height=Math.max(3,10.5-1.7*m).toFixed(1)+"px";k.append(p,n);k.setAttribute("aria-pressed",i===stern);k.onclick=()=>{stern=stern===i?-1:i;legende();weiter()};return k}))};
const funde=()=>{const r=REISE.filter(n=>FUND.has(n)).length;return [FUND.size-r,r]};
const zaehlen=()=>{const [n,r]=funde();$("#funde").textContent=`${n} von ${ANZAHL} gefunden`+(r?` · ${r} Reisefund${r>1?"e":""}`:"");$("#funde").hidden=!U||sternDunkel()<.12};
/* Ein Sternbild auswaehlen: in die Mitte ueber der Legende, so gross, dass es ganz hineinpasst */
const waehlen=b=>{const neu=!FUND.has(b.n);if(neu){FUND.add(b.n);merken();SICHT[b.n]=0;fuehlen("fund")}wahl=b.n;stern=-1;const f=Math.max(240,Math.min(3600,118/Math.tan(Math.min(40,b.r+.4)*G)));ruf={ri:b.mm.ri,hoch:Math.max(-5,Math.min(86,b.mm.hoch-Math.atan(100/f)/G)),f};$("#lneu").textContent=neu?REISE.includes(b.n)?`Reisefund · ${funde()[1]} von ${REISE.length}`:`Neu gefunden · ${funde()[0]} von ${ANZAHL}`:"";zaehlen();legende();weiter()};
const loslassen=()=>{if(!wahl)return;wahl=null;stern=-1;ruf={ri:blick,hoch:Math.max(20,K.wunschNk),f:daheim()?DAHEIM.f:380};legende();weiter()};
const uhrText=u=>{u=Math.round(u*60)%1440;return `${Math.floor(u/60)}:${String(u%60).padStart(2,"0")}`};
const texte=()=>{
  reiseTexte();const nb=$("#nacht"),h=sonne(augenblick(),LAGE).hoch,heute=jetztUhr===null&&h>-9?dunkelUhr():null,spaeter=jetztUhr===null&&h>-9&&heute===null?naechsteNacht():null;nb.hidden=jetztUhr===null&&heute===null&&!spaeter;nb.textContent=jetztUhr!==null?"Jetzt":spaeter?`Nächste Nacht: ${new Date(TAG0[0],TAG0[1],TAG0[2]+Z.tag+spaeter[0]).toLocaleDateString("de-DE",{day:"numeric",month:"long"})}`:ORTE[ort].reise?`Dunkel um ${dortUhr(ort,heute??0)}`:`Heute um ${uhrText(heute??0)}`;nb.dataset.u=heute??spaeter?.[1]??"";nb.dataset.d=spaeter?.[0]??0;if(U)zaehlen()};
let lauf=0,messAb=0,bilder=0;const schritt=n=>{lauf=0;const dt=Math.min(.1,(n-letzte)/1e3||0);if(n-letzte>1000){messAb=n;bilder=0}letzte=n;
  let regt=false;if(K.offen||K.u>0){bilder++;if(n-messAb>=2000){const b=bilder*1e3/(n-messAb);if(b<40&&guete>.56&&!neuBauen){guete=Math.max(.55,guete*.84);passend()}messAb=n;bilder=0}regt=malen3(n/1e3,dt)}
  if(!K.offen&&K.u===0){HANDY.classList.remove("umweg");W.remove();return}
  if(!document.hidden&&(!ruhig&&(K.offen||K.u>0)||ruhig&&(neuBauen&&K.offen||regt||ruf)))lauf=requestAnimationFrame(schritt)};
const weiter=()=>{if(!lauf)lauf=requestAnimationFrame(schritt)},neu=()=>{neuBauen=true;texte();weiter()};
const decken=an=>{for(const x of HANDY.children)if(x!==W)x.inert=an;HANDY.classList.toggle("umauf",an)};
/* Blick hinauf: Neigung in Grad und Brennweite, wenn die Kamera angekommen ist */
const DAHEIM={nk:36,f:400};
/* Alles, was von Ort und Augenblick abhaengt */
const einstellen=o=>{HW=o.wetter||"";HL=o.liegt??null;HW3=WET3[HW]||"k";for(const k in wetterWahl)delete wetterWahl[k];heim=o.motiv;ORTE[heim].name=o.name;eigen={lage:o.lage,richt:o.richtung};const d=new Date(o.zeit);TAG0=[d.getFullYear(),d.getMonth(),d.getDate()];zeitVon(0,d.getHours()+d.getMinutes()/60);jetztUhr=null};
const auf=o=>{if(K.offen)return;ruhig=o.ruhig;holen=o.foto||null;ohne3d=o.ohne3d;imFenster=true;fundeLesen();einstellen(o);HANDY.append(W);K.offen=true;void W.offsetWidth;W.classList.add("auf");decken(true);passend();heimSetzen();K.wunschF=DAHEIM.f;K.wunschNk=DAHEIM.nk;zurMitte=K.u===0;bauen();texte();vonKnopf=document.activeElement?.matches?.(".umk");W.focus({preventScroll:true});weiter();try{history.pushState({rundum:1},"")}catch{}};let ohne3d=null;
/* Die Uhr der App laeuft nach Mitternacht bis 32 weiter, hier zaehlt der Kalendertag */
const zeitVon=(tag,uhr)=>{Z.tag=tag+Math.floor(uhr/24);uhrz=uhr%24};
const schliessen=(zur,sofort)=>{if(!K.offen)return;if(ORTE[ort].reise)heimkehren();blatt(false);K.offen=false;wahl=ruf=null;legende();W.classList.remove("auf");decken(false);if(jetztUhr!==null){zurueckstellen();neuBauen=true}texte();if(ruhig||sofort){K.u=0;sky.style.opacity=gl3.style.opacity=0}if(vonKnopf)HANDY.querySelector(".umk")?.focus({preventScroll:true});weiter();if(!zur)try{if(history.state?.rundum)history.back()}catch{}};
addEventListener("popstate",()=>schliessen(true));addEventListener("keydown",e=>{if(e.key==="Escape"&&K.offen)W.classList.contains("waehlt")?blatt(false):wahl?loslassen():schliessen()});$("#zurueck").onclick=()=>schliessen();
$("#nacht").onclick=e=>{if(jetztUhr===null){jetztUhr=uhrz;jetztTag=Z.tag;uhrz=+e.target.dataset.u;Z.tag+=+e.target.dataset.d}else{uhrz=jetztUhr;Z.tag=jetztTag;jetztUhr=null}
  /* Himmel und Motiv wechseln zusammen: erst das Foto, hoechstens zwei Sekunden lang */
  if(!holen||!daheim())return neu();let da=false;const los=()=>{if(da)return;da=true;neu()};holen(augenblick(),los);setTimeout(los,2000)};
document.addEventListener("visibilitychange",weiter);addEventListener("resize",()=>{if(W.isConnected){passend();weiter()}});
const heimSetzen=()=>{ort=heim;ZONE=null;LAGE=eigen.lage;RICHTUNG=eigen.richt;wahl=ruf=null;legende()};
/* Weltreise: gleicher Augenblick, anderer Ort */
const dortUhr=(k,u=uhrz)=>{const alt=uhrz;uhrz=u;const t=augenblick();uhrz=alt;const m=((Math.round(t/6e4)+versatz(t,ORTE[k].zone||null))%1440+1440)%1440;return `${Math.floor(m/60)}:${String(m%60).padStart(2,"0")}`};
const wetterWahl={};const WN={n:"Nebel",k:"Klar",h:"Heiter",w:"Wolkig",r:"Regen",d:"Dunstig",t:"Tafeltuch"},monatDort=()=>new Date(augenblick()+versatz(augenblick())*6e4).getUTCMonth(),ueblich=()=>ORTE[ort].klima[monatDort()],wetterHier=()=>wetterWahl[ort]?"k":ORTE[ort].reise?ueblich():HW3;
const reiseTexte=()=>{const o=ORTE[ort];$("#reisename").textContent=o.reise?`${o.name} · ${dortUhr(ort)}`:o.name;const w=$("#wetter");w.hidden=wetterHier()==="k"&&!wetterWahl[ort];if(!w.hidden)w.textContent=wetterWahl[ort]?"Wetter zeigen":`${heimWetter()==="schnee"?"Schnee":WN[wetterHier()]} · Himmel aufklaren`;
  if(!W.classList.contains("waehlt"))return;const t=augenblick();$("#ziele").replaceChildren(...[heim,...Object.keys(ORTE).filter(k=>ORTE[k].reise)].map(k=>{const q=ORTE[k],h=sonne(t,k===heim?eigen.lage:q.lage).hoch,b=document.createElement("button"),z=(n,c)=>{const e=document.createElement(n);e.textContent=c;return e},l=document.createElement("i"),m=document.createElement("span"),r=document.createElement("span");b.type="button";b.dataset.ziel=k;l.className=h>0?"tagt":h>-12?"daemm":"nachtt";m.append(z("b",q.name),z("small",q.reise||"Dein Ort"));r.append(z("b",dortUhr(k)),z("small",h>0?"Tag":h>-12?"Dämmerung":"Nacht"));b.append(l,m,r);b.setAttribute("aria-pressed",k===ort);b.onclick=()=>reisen(k);return b}))};
const blatt=an=>{W.classList.toggle("waehlt",an);$("#reiseknopf").setAttribute("aria-expanded",an);if(an){loslassen();reiseTexte()}};
const zurueckstellen=()=>{if(jetztUhr!==null){uhrz=jetztUhr;Z.tag=jetztTag;jetztUhr=null}};
const heimkehren=()=>{zurueckstellen();heimSetzen();K.wunschNk=DAHEIM.nk;K.wunschF=DAHEIM.f;zurMitte=neuBauen=true;blenden()};
const blenden=()=>{if(ruhig)return;const b=$("#blende");b.getAnimations().forEach(a=>a.cancel());b.animate([{opacity:1},{opacity:0}],{duration:900,easing:"ease-out"})};
/* Nimmt das Handy der Seite das 3D-Bild weg (zu wenig Speicher), schliesst das Fenster. Beim naechsten Oeffnen gibt es eine neue Flaeche. */
const verloren=()=>{schliessen(false,true);const n=gl3.cloneNode();gl3.replaceWith(n);gl3=n;M3=null;n.addEventListener("webglcontextlost",verloren,{once:true})};gl3.addEventListener("webglcontextlost",verloren,{once:true});
/* Erst die Weltreise braucht 3D */
const kann3d=()=>{if(!M3){try{M3=maler(gl3)}catch(e){console.warn("3D",e)}if(M3?.langsam){guete=.55;passend()}}return !!M3};
let faehrt=0;const reisen=k=>{blatt(false);if(k===ort)return;if(k!==heim&&!kann3d()){ohne3d?.();return}clearTimeout(faehrt);const da=()=>{if(!K.offen)return;K.u=1;if(k===heim)heimkehren();else{zurueckstellen();const o=ORTE[k];ort=k;LAGE=o.lage;ZONE=o.zone;RICHTUNG=o.blick;wahl=ruf=null;legende();blick=o.blick;K.wunschNk=o.nk;K.wunschF=380;neuBauen=true;blenden()}texte();weiter()};if(ruhig)return da();$("#blende").animate([{opacity:0},{opacity:1}],{duration:280,fill:"forwards"});faehrt=setTimeout(da,280)};
$("#reiseknopf").onclick=()=>blatt(!W.classList.contains("waehlt"));$("#rzu").onclick=()=>blatt(false);$("#wetter").onclick=()=>{wetterWahl[ort]=!wetterWahl[ort];neuBauen=true;texte();weiter()};
$("#lzu").onclick=loslassen;
/* Finger: ziehen schaut sich um, zwei Finger oder Mausrad zoomen, kurz tippen holt ein Sternbild in die Mitte. Auf der Karte oeffnet ein Tipp die Ansicht. */
const fi=new Map();let zug=null,spreiz=0;const zoom=k=>{K.wunschF=Math.max(230,Math.min(4200,K.wunschF*k));weiter()};
hy.addEventListener("pointerdown",e=>{if(!K.offen||e.target.closest("button,#legende,#reise"))return;fi.set(e.pointerId,[e.clientX,e.clientY]);hy.setPointerCapture(e.pointerId);if(fi.size===1)zug={x:e.clientX,y:e.clientY,ab:false};else{zug=null;const [a,b]=[...fi.values()];spreiz=Math.hypot(a[0]-b[0],a[1]-b[1])}});
hy.addEventListener("pointermove",e=>{if(!fi.has(e.pointerId)||!K.offen)return;const v=fi.get(e.pointerId),k=K.HO/hy.clientHeight;fi.set(e.pointerId,[e.clientX,e.clientY]);if(fi.size>1){const [a,b]=[...fi.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(spreiz>0)zoom(d/spreiz);spreiz=d;return}if(!zug)return;if(!zug.ab){if(Math.hypot(e.clientX-zug.x,e.clientY-zug.y)<7)return;zug.ab=true;ruf=null}
  const g=k/K.f/G;blick=rund(blick-(e.clientX-v[0])*g/Math.max(.3,Math.cos(K.nk*G)));K.wunschNk=Math.max(daheim()?14:-50,Math.min(88,K.wunschNk+(e.clientY-v[1])*g));weiter()});
const hoch=e=>{if(!fi.delete(e.pointerId))return;if(e.type==="pointerup"&&W.classList.contains("waehlt"))blatt(false);else if(e.type==="pointerup"&&zug&&!zug.ab){const r=hy.getBoundingClientRect(),k=K.HO/hy.clientHeight,b=sternTipp((e.clientX-r.left)*k-(K.BR-390)/2,(e.clientY-r.top)*k+K.OB);b?waehlen(b):loslassen()}zug=null;weiter()};hy.addEventListener("pointerup",hoch);hy.addEventListener("pointercancel",hoch);
hy.addEventListener("wheel",e=>{if(!K.offen)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0012))},{passive:false});
/* Die App darunter soll von Tipps hier oben nichts merken */
for(const a of ["click","pointerdown","pointermove","pointerup","pointercancel","change","input","contextmenu"])W.addEventListener(a,e=>e.stopPropagation());
/* Fuer startbild.ts: dieselben Orte, ein Augenblick, Kamera vorn. Der Zeichner und die Himmelsflaeche kommen von dort. */
const l3=f=>typeof f==="string"?farbe(f):f;
const innen={K,maler,fein:m=>!!ORTE[m]?.fein,einrichten(o,M,[BR,HO,OB],fein=false,allein=false){FEINBAU=fein;nurMotiv=allein;M3=M;einstellen(o);heimSetzen();K.u=0;Object.assign(K,{BR,HO,OB,sx:0,sy:0});bauen();blick=U.kam;const m=ORTE[ort];kameraSetzen(m);ZT=0;const stufen=[];for(let k=0;k<(FEINBAU?8:1);k++){stumm=k>0;topf=[];klar=[];m.bewegt?.((m.moment??3)+k*.0012);stufen.push([topf,klar])}stumm=false;const bewegen=k=>{const [a,b]=stufen[k%stufen.length];M3.lade("bfest",a);M3.lade("bklar",b)};bewegen(0);
  const so=augeS(blickS(winkel(U.S.ri,blick),U.S.hoch));return {m,kam:blick,licht:U.licht,bewegen,umriss:(q=>WETTER==="n"?mi(q,nebelFarbe(),.5):q)(mi(hx(F.v),hx(F.n),.25)),sonne:so&&U.S.hoch>-1?[(so[0]-195)/BR+.5,1-(so[1]-OB)/HO]:null,glut:l3(U.licht.f)}},himmel:l=>himmel(l,blick,ORTE[ort]),
 tiefenprogramm:(M,fs)=>M.prog("#define EBENEN\n"+VS,"#define EBENEN\n"+KOPF+EBENEN+"uniform float wy,dh;"+fs),
 /* Naehe zur Kamera: vom Boden in den Alphawert von himmel, von den drei Ebenen in Rot, Gruen und Blau von nah. grenzen = [von, bis] je Ebene. Lichtschein steht
    grob und fuer sich in schein: Er ist weich und darf nichts Festes verdraengen */
 tiefeMalen(M,{pr,un},kam,himmel,nah,schein,m,grenzen){const g=M.g,[dx,dz]=richt(kam),[rx,rz]=rechts(kam);g.useProgram(pr);g.uniform1i(un.nt,0);g.uniform3f(un.au,...K.ort);g.uniform4f(un.ka,Math.cos(K.nk*G),Math.sin(K.nk*G),2*K.f/K.BR,2*K.f/K.HO);g.uniform2f(un.ra,1-2*(HY-K.OB)/K.HO,0);g.uniform2f(un.ri,dx,dz);g.uniform2f(un.re,rx,rz);g.uniform1f(un.sp,1);g.uniform1f(un.wy,M.pu.wasser.n?1:0);g.uniform1f(un.dh,m.d);g.clearColor(0,0,0,0);g.disable(g.BLEND);g.disable(g.STENCIL_TEST);g.depthMask(true);
  for(const e of [-1,0,1,2]){const z=e<0?himmel:nah;g.bindFramebuffer(g.FRAMEBUFFER,z.f);g.viewport(0,0,z.b,z.h);g.colorMask(e===0,e===1,e===2,e<0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);M.ebene(un,m,e);g.uniform2f(un.gr,...(grenzen[e]||[0,0]));g.disable(g.DEPTH_TEST);
   // Glas und Dunst zuerst: Wo etwas Festes steht, gilt dessen Naehe
   if(e<0){M.zeig("grund");M.zeig("wasser");M.ebene(un,m,-2);g.enable(g.DEPTH_TEST);M.zeig("fest")}else{M.zeig("klar");M.zeig("bklar");g.enable(g.DEPTH_TEST);M.zeig("fest");M.zeig("bfest");}}
  g.colorMask(true,true,true,true);g.bindFramebuffer(g.FRAMEBUFFER,schein.f);g.viewport(0,0,schein.b,schein.h);g.clear(g.COLOR_BUFFER_BIT);g.disable(g.DEPTH_TEST);M.ebene(un,m,-3);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);M.zeig("klar");M.zeig("bklar");g.disable(g.BLEND)
  g.colorMask(true,true,true,true)}};
return {auf,zu:sofort=>schliessen(false,sofort),innen};
};

let fenster=null;
/** Ein zweiter Zeichner für die Startseite, damit sich beide nicht in die Quere kommen. */
export const innenleben=()=>umsehBauen(document.createElement("div")).innen;
/** Das eine Fenster der App; `app` ist ihr Rahmen. */
/** `foto` reicht das Bild eines Motivs mit 3D-Modell zu einem Zeitpunkt her, `ohne3d` sagt, dass die Weltreise hier nicht geht. */
export interface Aufruf { motiv: string; name: string; lage: [number, number]; richtung: number | null; wetter?: string; liegt?: boolean; zeit: number; ruhig: boolean; foto?: (zeit: number, da: (bild: HTMLCanvasElement | null) => void) => void; ohne3d: () => void }
export const umsehenIn=(app: HTMLElement): { auf: (o: Aufruf) => void; zu: (sofort?: boolean) => void } => fenster??=umsehBauen(app);
