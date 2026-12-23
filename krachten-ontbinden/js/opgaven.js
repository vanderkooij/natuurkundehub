/* ══════════════════════════════════════════════════════════════════════
   KRACHTEN ONTBINDEN: rekenkern en tekeningen (geen DOM)

   Opgaven, uitwerkingen, foutpatronen en tekeningen: Gijs Koetsenruijter.
   Voor NatuurkundeHub aangepast: kleuren via themavariabelen, op niveau 2
   is de zwaartekracht gegeven, getallen worden zo gekozen dat een bekende
   fout nooit binnen de marge van het goede antwoord valt, en de invoer
   leest ook machten van 10 en eenheden.

   In de browser: window.KO. In node (tests): require('../js/opgaven.js').
   ══════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

let RNG = Math.random;
function zetToeval(f) { RNG = f || Math.random; }
const G = 9.81;
const rad = d => d*Math.PI/180, deg = r => r*180/Math.PI;
const sin = d => Math.sin(rad(d)), cos = d => Math.cos(rad(d)), tan = d => Math.tan(rad(d));
const asin = x => deg(Math.asin(x)), acos = x => deg(Math.acos(x)), atan = x => deg(Math.atan(x));
const rint = (a,b) => a + Math.floor(RNG()*(b-a+1));
const pick = arr => arr[Math.floor(RNG()*arr.length)];
const rs = (x,s=3) => Number(Number(x).toPrecision(s));
const num = x => String(x).replace('.', ',');
function pickVar(list, not){ const l = list.filter(v => v !== not); return pick(l.length ? l : list); }

function fmt(x, sig=3){
  if (!isFinite(x)) return '?';
  if (x === 0) return '0';
  const ax = Math.abs(x);
  let e = Math.floor(Math.log10(ax));
  if (e >= 4 || e <= -3){
    let m = x/Math.pow(10,e);
    if (Math.abs(Number(m.toFixed(sig-1))) >= 10){ e++; m = x/Math.pow(10,e); }
    return m.toFixed(sig-1).replace('.', ',') + '·10<sup>' + e + '</sup>';
  }
  const d = Math.max(0, sig-1-e);
  return (Math.round(x*Math.pow(10,d))/Math.pow(10,d)).toFixed(d).replace('.', ',');
}
const fA = x => x.toFixed(1).replace('.', ',');   // hoek met 1 decimaal

// symbolen
const F = s => `F<sub>${s}</sub>`;
const Fz = F('z'), Fs = F('s'), Fn = F('n'), Fres = F('res');

// foutpatronen
const MSG = {
  rad:  'Je rekenmachine staat waarschijnlijk op <b>RAD</b> (radialen). Zet hem op <b>DEG</b> (graden) en reken opnieuw.',
  radA: 'Je antwoord is een hoek in <b>radialen</b>. Zet je rekenmachine op <b>DEG</b>, dan krijg je de hoek in graden.',
  m:    'Je hebt de massa <i>m</i> ingevuld in plaats van de zwaartekracht. Reken eerst F<sub>z</sub> = m · g uit (g = 9,81 N/kg).',
  compl:'Je hebt de hoek met de <b>andere</b> lijn uitgerekend (90° − α). Kijk goed tussen welke twee lijnen de gevraagde hoek zit, en welke zijde dan aanliggend of overstaand is.',
  multan:'Je hebt <b>vermenigvuldigd</b> waar je moest <b>delen</b> (of andersom). Bij tan geldt: overstaand = aanliggend · tan α.',
  mul:  'Je hebt <b>vermenigvuldigd</b> waar je moest <b>delen</b> (of andersom). Controleer: de kracht zelf is de schuine zijde en is altijd groter dan elk van zijn componenten.'
};
const e = (v,msg) => ({v,msg});

/* ============ SVG-hulpfuncties ============ */
const C = {z:'var(--k-z)', s:'var(--k-s)', t:'var(--k-t)', n:'var(--k-n)', comp:'var(--k-comp)', res:'var(--k-res)', el:'var(--k-el)', grey:'var(--t-grijs)'};
const dir = a => ({x:Math.cos(rad(a)), y:-Math.sin(rad(a))});  // wiskundige hoek -> svg-eenheidsvector
const mv = (p,d,l) => ({x:p.x+d.x*l, y:p.y+d.y*l});
const lab = (m,s) => s ? `${m}<tspan dy="0.3em" font-size="0.72em">${s}</tspan><tspan dy="-0.216em">\u200b</tspan>` : m;
const HALO = 'var(--tekenvlak)';
function txt(x,y,html,col='var(--t-tekst)',size=15,anchor='middle',extra=''){
  return `<text stroke="${HALO}" stroke-width="4" stroke-linejoin="round" paint-order="stroke" x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${col}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="middle" font-weight="600" ${extra}>${html}</text>`;
}
function line(p,q,col=C.grey,w=2,dash=''){
  return `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''} stroke-linecap="round"/>`;
}
function arrow(p,q,col,o={}){
  const dx=q.x-p.x, dy=q.y-p.y, len=Math.hypot(dx,dy); if (len<2) return '';
  const ux=dx/len, uy=dy/len, h=Math.min(13,len*0.45), w=h*0.42;
  const b={x:q.x-ux*h, y:q.y-uy*h}, n={x:-uy, y:ux};
  let s = line(p,b,col,o.w||(o.dash?2.5:3),'');   // componenten: doorgetrokken, iets dunner
  s += `<polygon points="${q.x.toFixed(1)},${q.y.toFixed(1)} ${(b.x+n.x*w).toFixed(1)},${(b.y+n.y*w).toFixed(1)} ${(b.x-n.x*w).toFixed(1)},${(b.y-n.y*w).toFixed(1)}" fill="${col}"/>`;
  if (o.label){
    const off = o.off || {x:0,y:0}, d = o.ld==null ? 16 : o.ld;
    s += txt(q.x+ux*d+off.x, q.y+uy*d+off.y, o.label, col, o.size||(o.label.indexOf(' = ')>=0?13:15));
  }
  return s;
}
function arc(c,r,a1,a2,col='var(--hoek)',label='',lr=14,mode='auto'){
  r = Math.min(r, 30);   // boogje dicht bij de hoek
  const p1=mv(c,dir(a1),r), p2=mv(c,dir(a2),r), large=(a2-a1)>180?1:0;
  let s=`<path d="M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${large} 0 ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="2"/>`;
  if (!label) return s;
  const n = String(label).replace(/<[^>]+>/g,'').length, w = n*14*0.58, h = 17;
  const ext = v => (w/2)*Math.abs(v.x) + (h/2)*Math.abs(v.y);
  // 1. binnen de hoek, op de bissectrice, als het label daar past
  const u = dir((a1+a2)/2), half = Math.min(a2-a1,170)/2, along = ext(u), perp = (w/2)*Math.abs(u.y) + (h/2)*Math.abs(u.x);
  let d = r + 6 + along; if (half < 75) d = Math.max(d, perp/Math.tan(rad(half)) + along);
  const isRef = a => Math.abs(((a%90)+90)%90) < 0.5 || Math.abs(((a%90)+90)%90 - 90) < 0.5;
  let leg = null;
  if (mode==='out1') leg = 1; else if (mode==='out2') leg = 2;
  else if (mode==='auto' && d > r + 6 + along + 12){ if (isRef(a1) && !isRef(a2)) leg = 1; else if (isRef(a2) && !isRef(a1)) leg = 2; else if (isRef(a1)) leg = 1; }
  if (!leg){ const m = mv(c,u,Math.min(d, r + along + 110)); return s + txt(m.x,m.y,label,col,14); }
  // 2. buiten de hoek, naast een been, vlak bij het boogje
  const e = dir(leg===1 ? a1 : a2), f = dir(leg===1 ? a2 : a1);
  let nv = {x:-e.y, y:e.x}; if (nv.x*f.x + nv.y*f.y > 0) nv = {x:-nv.x, y:-nv.y};
  const pt = mv(mv(c,e,r*0.75), nv, ext(nv) + 5);
  pt.x = Math.max(w/2+3, Math.min(397-w/2, pt.x));   // binnen de tekening houden
  return s + txt(pt.x, pt.y, label, col, 14);
}
// gespiegelde zwaartekracht F_z' (omhoog) + parallellogram met de twee touwkrachten
function mirZ(P, Lz, T1, T2, o, show, lx){
  const Z = {x:P.x, y:P.y-Lz};
  let s = line(T1,Z,'var(--t-hulp)',1.5,'3 4') + line(T2,Z,'var(--t-hulp)',1.5,'3 4');
  s += arrow(P,Z,'var(--k-z2)',{w:3});
  s += txt(Z.x+(lx||10), Z.y+8, lab('F','z')+"′", 'var(--k-z)', 13, 'start');
  return s;
}
// gekanteld assenkruis bij een helling: x langs de helling, y loodrecht erop
function assen(O, a){
  const X=mv(O,dir(a),30), X2=mv(O,dir(a+180),30), Y=mv(O,dir(a+90),30), Y2=mv(O,dir(a+270),30), lx=mv(O,dir(a),41), ly=mv(O,dir(a+90),41);
  return line(X2,X,'var(--t-lijn)',1.5) + line(Y2,Y,'var(--t-lijn)',1.5) + txt(lx.x,lx.y,'x','var(--t-lijn)',14) + txt(ly.x,ly.y,'y','var(--t-lijn)',14);
}
function ceiling(x1,x2,y){
  let s=`<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="var(--t-lijn)" stroke-width="3"/>`;
  for(let x=x1;x<x2;x+=14) s+=`<line x1="${x}" y1="${y}" x2="${x+10}" y2="${y-10}" stroke="var(--t-grijs)" stroke-width="1.5"/>`;
  return s;
}
let MIR = null;   // {mx, my}: tekening spiegelen (links-rechts / boven-onder); teksten blijven leesbaar
function svgWrap(inner, h=320, extra=''){
  { const T = []; inner = inner.replace(/<text\b[^>]*>[\s\S]*?<\/text>/g, m => { T.push(m); return ''; }); inner += T.join(''); }   // teksten bovenop
  if (MIR && (MIR.mx || MIR.my)){
    const mx = MIR.mx, my = MIR.my;
    inner = inner.replace(/<text ([^>]*?)x="([-\d.]+)" y="([-\d.]+)"([^>]*?)text-anchor="(\w+)"/g, (m,pre,x,y,mid,anc) => {
      const na = mx ? (anc==='start' ? 'end' : anc==='end' ? 'start' : anc) : anc;
      return `<text ${pre}transform="matrix(${mx?-1:1} 0 0 ${my?-1:1} ${mx?2*x:0} ${my?2*y:0})" x="${x}" y="${y}"${mid}text-anchor="${na}"`;
    });
    inner = `<g transform="matrix(${mx?-1:1} 0 0 ${my?-1:1} ${mx?400:0} ${my?h:0})">${inner}</g>`;
  }
  const main = `<svg class="fig" viewBox="0 0 400 ${h}" xmlns="http://www.w3.org/2000/svg" font-family="'Space Grotesk',sans-serif">${inner}${extra}</svg>`;
  return {fig: main, tri: triPanel(h)};
}
const angLab = (o,sym='α',val) => (o.showA ? `${sym} = ${num(val==null?o.a:val)}°` : (o.isAngle ? `${sym} = ?` : sym));
const fmtS = x => fmt(x).replace('<sup>','<tspan dy="-0.5em" font-size="0.7em">').replace('</sup>','</tspan><tspan dy="0.35em">\u200b</tspan>');
// label met grootte: gegeven -> waarde, gevraagd -> ?, na antwoorden -> alles
function FV(o,show,key,html){
  const k = o.vals && o.vals[key]; if (!k) return html;
  if (show===true || (o.known||[]).includes(key)) return `${html} = ${fmtS(k[0])} ${k[1]}`;
  if ((o.ak||[]).includes(key)) return `${html} = ?`;
  return html;
}
// constructie: rechthoekige driehoek met hoek (V), rechte hoek (Rt) en schuine-zijde-eind (H)
let TRI = [];   // driehoeken voor het losse paneel onder de tekening
function triC(V,Rt,H,opt={}){
  TRI.push({V,Rt,H,n:opt.n||{},sym:opt.sym||'α',third:opt.third||'',title:opt.title||''});
  if (opt.noMark) return '';
  const col='var(--hoek)', u1={x:V.x-Rt.x,y:V.y-Rt.y}, u2={x:H.x-Rt.x,y:H.y-Rt.y}, l1=Math.hypot(u1.x,u1.y)||1, l2=Math.hypot(u2.x,u2.y)||1, q=Math.min(9,l1/3,l2/3);
  const a1={x:Rt.x+u1.x/l1*q,y:Rt.y+u1.y/l1*q}, a2={x:Rt.x+u2.x/l2*q,y:Rt.y+u2.y/l2*q};
  let s = '';   // geen rechte-hoekjes in de tekening; die staan in de losse driehoek eronder
  if (opt.arc){
    const ang = (p,q) => deg(Math.atan2(-(q.y-p.y), q.x-p.x));
    let b1 = ang(V,Rt), b2 = ang(V,H); if (b2 < b1) [b1,b2] = [b2,b1]; if (b2-b1 > 180){ const t=b1; b1=b2; b2=t+360; }
    s += arc(V, Math.min(24, l1*0.4+6), b1, b2, 'var(--hoek)', '', 0);
  }
  return s;
}
function triPanel(h){
  const list = TRI; TRI = [];
  if (!list.length) return '';
  const M = MIR || {}, f = p => ({x: M.mx ? 400-p.x : p.x, y: M.my ? h-p.y : p.y});
  const W = 320, PH = 185, col='var(--hoek)';
  let out = '';
  list.forEach((t,k) => {
    let V=f(t.V), R=f(t.Rt), H=f(t.H);
    const xs=[V.x,R.x,H.x], ys=[V.y,R.y,H.y], bw=Math.max(...xs)-Math.min(...xs)||1, bh=Math.max(...ys)-Math.min(...ys)||1;
    const sc = Math.min((W-205)/bw, (PH-75)/bh, 6), cx0=(Math.max(...xs)+Math.min(...xs))/2, cy0=(Math.max(...ys)+Math.min(...ys))/2;
    const T = p => ({x: W/2 + (p.x-cx0)*sc, y: k*PH + PH/2 + 2 + (p.y-cy0)*sc});
    V=T(V); R=T(R); H=T(H);
    const g={x:(V.x+R.x+H.x)/3,y:(V.y+R.y+H.y)/3};
    out += `<polygon points="${V.x.toFixed(1)},${V.y.toFixed(1)} ${R.x.toFixed(1)},${R.y.toFixed(1)} ${H.x.toFixed(1)},${H.y.toFixed(1)}" fill="var(--t-driehoek)" stroke="var(--t-tekst)" stroke-width="2"/>`;
    const u1={x:V.x-R.x,y:V.y-R.y}, u2={x:H.x-R.x,y:H.y-R.y}, l1=Math.hypot(u1.x,u1.y)||1, l2=Math.hypot(u2.x,u2.y)||1, q=Math.min(10,l1/3,l2/3);
    const a1={x:R.x+u1.x/l1*q,y:R.y+u1.y/l1*q}, a2={x:R.x+u2.x/l2*q,y:R.y+u2.y/l2*q};
    out += `<path d="M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L ${(a1.x+a2.x-R.x).toFixed(1)} ${(a1.y+a2.y-R.y).toFixed(1)} L ${a2.x.toFixed(1)} ${a2.y.toFixed(1)}" fill="none" stroke="var(--t-tekst)" stroke-width="1.5"/>`;
    const ang = (p,q) => deg(Math.atan2(-(q.y-p.y), q.x-p.x));
    let b1 = ang(V,R), b2 = ang(V,H); if (b2 < b1) [b1,b2] = [b2,b1]; if (b2-b1 > 180){ const t2=b1; b1=b2; b2=t2+360; }
    const r = Math.min(22, l1*0.35+8); out += arc(V, r, b1, b2, 'var(--hoek)', '', 0);
    const mm = mv(V, dir((b1+b2)/2), r+11); out += txt(mm.x, mm.y, t.sym, 'var(--hoek)', 14);
    if (t.third){ let c1 = ang(H,V), c2 = ang(H,R); if (c2 < c1) [c1,c2] = [c2,c1]; if (c2-c1 > 180){ const t3=c1; c1=c2; c2=t3+360; }
      out += arc(H, 16, c1, c2, 'var(--k-n)', '', 0); const m3 = mv(H, dir((c1+c2)/2), 34); out += txt(m3.x, m3.y, t.third, 'var(--k-n)', 12); }
    if (t.title) out += txt(10, k*PH + 14, t.title, 'var(--t-grijs)', 12, 'start');
    const side = (P,Q,L,name) => {
      const m={x:(P.x+Q.x)/2,y:(P.y+Q.y)/2}; let nx=-(Q.y-P.y), ny=Q.x-P.x; const l=Math.hypot(nx,ny)||1; nx/=l; ny/=l;
      if ((m.x-g.x)*nx+(m.y-g.y)*ny < 0){ nx=-nx; ny=-ny; }
      const anc = nx>0.35 ? 'start' : nx<-0.35 ? 'end' : 'middle';
      return txt(m.x+nx*10, m.y+ny*12, `<tspan fill="${col}" font-weight="700">${L}</tspan>${name ? ' = '+name : ''}`, 'var(--t-tekst)', 13, anc);
    };
    out += side(V,R,'A',t.n.A) + side(R,H,'O',t.n.O) + side(V,H,'S',t.n.S);
  });
  return `<svg class="fig tri" viewBox="0 0 320 ${PH*list.length}" xmlns="http://www.w3.org/2000/svg" font-family="'Space Grotesk',sans-serif">${out}</svg>`;
}
const VIS = (o,show,key) => show || (o.known||[]).includes(key) || (o.ak||[]).includes(key);

/* =====================================================================
   SITUATIES  (elke gen() geeft een opgave-object terug)
   ===================================================================== */

/* ---------- 1. Kracht ontbinden in assenstelsel ---------- */
function genOntbinden(not){
  const v = pickVar(['Fx','Fy','alpha','alpha2','F'], not);
  const a = rint(15,75), Fv = rint(20,250);
  const o = {v, a, title:'Kracht ontbinden in een assenstelsel', showA:true,
    intro:''};
  const Fx = Fv*cos(a), Fy = Fv*sin(a);
  if (v==='Fx'){
    Object.assign(o,{given:[['F',Fv+' N'],['α',a+'°']], ask:`Bereken de x-component ${F('x')}.`, sym:F('x'), unit:'N', ans:Fx,
      steps:[`Teken de componenten: ${F('x')} langs de x-as en ${F('y')} evenwijdig aan de y-as. Samen met F vormen ze een rechthoekige driehoek.`,
        `F is de schuine zijde. ${F('x')} ligt tegen de hoek α aan: de <b>aanliggende</b> zijde.`,
        `CAS: cos α = ${F('x')} / F &nbsp;→&nbsp; ${F('x')} = F · cos α`,
        `${F('x')} = ${Fv} · cos ${a}° = <b>${fmt(Fx)} N</b>`],
      errs:[e(Fv*sin(a),`Je hebt sin gebruikt. ${F('x')} ligt tégen de hoek α aan (aanliggend), dus je hebt cos nodig.`), e(Fv*Math.cos(a),MSG.rad), e(Fv/cos(a),MSG.mul), e(Fv*tan(a),'Je hebt tan gebruikt. Tan gebruik je als je twee rechthoekszijden hebt; hier ken je de schuine zijde F.')]});
  } else if (v==='Fy'){
    Object.assign(o,{given:[['F',Fv+' N'],['α',a+'°']], ask:`Bereken de y-component ${F('y')}.`, sym:F('y'), unit:'N', ans:Fy,
      steps:[`Teken de componenten ${F('x')} en ${F('y')}. Schuif ${F('y')} naar de punt van ${F('x')}: dan zie je de rechthoekige driehoek.`,
        `F is de schuine zijde. ${F('y')} ligt <b>tegenover</b> de hoek α: de overstaande zijde.`,
        `SOS: sin α = ${F('y')} / F &nbsp;→&nbsp; ${F('y')} = F · sin α`,
        `${F('y')} = ${Fv} · sin ${a}° = <b>${fmt(Fy)} N</b>`],
      errs:[e(Fv*cos(a),`Je hebt cos gebruikt. ${F('y')} ligt tegenover de hoek α (overstaand), dus je hebt sin nodig.`), e(Fv*Math.sin(a),MSG.rad), e(Fv/sin(a),MSG.mul)]});
  } else if (v==='alpha'){
    const fx = rs(Fx), fy = rs(Fy), ans = atan(fy/fx); o.showA=false;
    Object.assign(o,{given:[[F('x'),fmt(fx)+' N'],[F('y'),fmt(fy)+' N']], ask:'Bereken de hoek α tussen F en de x-as.', sym:'α', unit:'°', ans, isAngle:true, showComp:true,
      steps:[`Je kent twee rechthoekszijden: ${F('x')} (aanliggend aan α) en ${F('y')} (overstaand).`,
        `TOA: tan α = ${F('y')} / ${F('x')} = ${fmt(fy)} / ${fmt(fx)} = ${fmt(fy/fx)}`,
        `α = tan⁻¹(${fmt(fy/fx)}) = <b>${fA(ans)}°</b>`],
      errs:[e(atan(fx/fy),MSG.compl+` Hier: tan α = overstaand / aanliggend = ${F('y')} / ${F('x')}.`), e(rad(ans),MSG.radA)]});
  } else if (v==='alpha2'){
    const fx = rs(Fx), ans = acos(fx/Fv); o.showA=false;
    Object.assign(o,{given:[['F',Fv+' N'],[F('x'),fmt(fx)+' N']], ask:'Bereken de hoek α tussen F en de x-as.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[`F is de schuine zijde. ${F('x')} ligt tegen de hoek α aan: aanliggend.`,
        `CAS: cos α = ${F('x')} / F = ${fmt(fx)} / ${Fv} = ${fmt(fx/Fv)}`,
        `α = cos⁻¹(${fmt(fx/Fv)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl+` Hier: cos α = aanliggend / schuin = ${F('x')} / F.`), e(rad(ans),MSG.radA), e(atan(fx/Fv),'Je hebt tan⁻¹ gebruikt, maar F is de schuine zijde. Aanliggend en schuin → cos⁻¹.')]});
  } else {
    const fx = rs(Fx), fy = rs(Fy), ans = Math.hypot(fx,fy);
    Object.assign(o,{given:[[F('x'),fmt(fx)+' N'],[F('y'),fmt(fy)+' N']], ask:'Bereken de grootte van de kracht F.', sym:'F', unit:'N', ans, showComp:true, showA:false,
      steps:[`${F('x')} en ${F('y')} staan loodrecht op elkaar. F is de schuine zijde van de rechthoekige driehoek.`,
        `Pythagoras: F = √(${F('x')}² + ${F('y')}²)`,
        `F = √(${fmt(fx)}² + ${fmt(fy)}²) = <b>${fmt(ans)} N</b>`],
      errs:[e(fx+fy,'Je hebt de componenten gewoon opgeteld. Dat mag alleen als krachten dezelfde richting hebben. Hier staan ze loodrecht op elkaar: gebruik Pythagoras.'), e(Math.sqrt(Math.abs(fx*fx-fy*fy)),'Je hebt bij Pythagoras afgetrokken in plaats van opgeteld. F is de schuine zijde: F² = F<sub>x</sub>² + F<sub>y</sub>².')]});
  }
  o.hint = `De kracht F is de schuine zijde. ${F('x')} ligt langs de x-as, dus tegen α aan (cos); ${F('y')} ligt tegenover α (sin).`;
  o.insight = 'Bij α = 45° zijn beide componenten even groot. Hoe groter α, hoe groter F<sub>y</sub> en hoe kleiner F<sub>x</sub>.';
  { let f=Fv, x=Fx, y=Fy;
    if (v==='alpha'||v==='F'){ x=rs(Fx); y=rs(Fy); f=Math.hypot(x,y); }
    if (v==='alpha2'){ x=rs(Fx); y=Math.sqrt(Fv*Fv-x*x); }
    o.vals={F:[f,'N'],x:[x,'N'],y:[y,'N']};
    o.known={Fx:['F'],Fy:['F'],alpha:['x','y'],F:['x','y'],alpha2:['F','x']}[v];
    o.ak={Fx:['x'],Fy:['y'],alpha:[],F:['F'],alpha2:[]}[v]; }
  o.draw = show => {
    const O={x:125,y:(MIR&&MIR.my)?248:260}, L=200, T=mv(O,dir(a),L);
    const M = MIR || {}, Ox = M.mx ? 275 : 125, Oy = M.my ? 72 : 260;
    const axes = arrow({x:M.mx?10:85,y:Oy},{x:M.mx?315:390,y:Oy},'var(--t-lijn)',{w:1.5,label:'x',off:{x:-4,y:M.my?-14:14},ld:0}) + arrow({x:Ox,y:300},{x:Ox,y:20},'var(--t-lijn)',{w:1.5,label:'y',off:{x:-12,y:6},ld:0});
    let s = '';
    { const X=mv(O,dir(0),L*cos(a)), Y=mv(O,dir(90),L*sin(a));
      if (show) s += line(X,T,'var(--t-hulp)',1.5,'3 4') + line(Y,T,'var(--t-hulp)',1.5,'3 4');
      if (VIS(o,show,'x')) s += arrow(O,X,C.comp,{dash:true}) + txt((O.x+X.x)/2,O.y+20,FV(o,show,'x',lab('F','x')),C.comp,14);
      if (VIS(o,show,'y')) s += arrow(O,Y,C.comp,{dash:true}) + txt(O.x-10,(O.y+Y.y)/2,FV(o,show,'y',lab('F','y')),C.comp,14,'end'); }
    s += arrow(O,T,C.s,{w:3.5,label:FV(o,show,'F','F')});
    s += arc(O,46,0,a,'var(--hoek)',angLab(o),30,'in');
    if (show==='c') s += triC(O,mv(O,dir(0),L*cos(a)),T,{n:{S:'F',A:lab('F','x'),O:lab('F','y')}});
    return svgWrap(s,320,axes);
  };
  return o;
}

/* ---------- 1b. Twee loodrechte krachten (niveau 1) ---------- */
function genLoodrecht(not){
  const v = pickVar(['tan','cos','sin'], not);
  let f1, f2; do { f1 = rint(4,40)*5; f2 = rint(4,40)*5; } while (atan(f2/f1)<15 || atan(f2/f1)>75);
  const res = Math.hypot(f1,f2);
  const o = {v, showA:false, title:'Twee loodrechte krachten', intro:'', unit:'°', sym:'α', isAngle:true};
  const st0 = `F<sub>1</sub> en F<sub>2</sub> staan loodrecht op elkaar. Schuif F<sub>2</sub> naar de punt van F<sub>1</sub> (kop-staart): je krijgt een rechthoekige driehoek met ${Fres} als <b>schuine zijde</b>.`;
  const st1 = `Ten opzichte van α is F<sub>1</sub> de <b>aanliggende</b> zijde en F<sub>2</sub> de <b>overstaande</b> zijde.`;
  if (v==='tan'){
    const ans = atan(f2/f1);
    Object.assign(o,{given:[['F<sub>1</sub>',f1+' N'],['F<sub>2</sub>',f2+' N']], ask:`Bereken de hoek α tussen ${Fres} en F<sub>1</sub>.`, ans,
      steps:[st0,st1,`Je kent overstaand en aanliggend → TOA: tan α = F<sub>2</sub> / F<sub>1</sub> = ${f2} / ${f1} = ${fmt(f2/f1)}`, `α = tan⁻¹(${fmt(f2/f1)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl+' Hier: tan α = F<sub>2</sub> / F<sub>1</sub> (overstaand / aanliggend).'), e(rad(ans),MSG.radA), e(f2/f1<=1?asin(f2/f1):NaN,'Je hebt sin⁻¹ gebruikt. Maar F<sub>1</sub> is geen schuine zijde; je kent twee rechthoekszijden → tan⁻¹.'), e(f2/f1<=1?acos(f2/f1):NaN,'Je hebt cos⁻¹ gebruikt. Je kent twee rechthoekszijden (geen schuine zijde) → tan⁻¹.')]});
  } else if (v==='cos'){
    const r = rs(res), ans = acos(f1/r); f2 = Math.sqrt(r*r-f1*f1);
    Object.assign(o,{given:[[Fres,fmt(r)+' N'],['F<sub>1</sub>',f1+' N']], ask:`Bereken de hoek α tussen ${Fres} en F<sub>1</sub>.`, ans,
      steps:[st0,st1,`Je kent de schuine zijde (${Fres}) en de aanliggende zijde (F<sub>1</sub>) → CAS: cos α = F<sub>1</sub> / ${Fres} = ${f1} / ${fmt(r)} = ${fmt(f1/r)}`, `α = cos⁻¹(${fmt(f1/r)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl+' Hier: F<sub>1</sub> ligt tegen α aan, dus cos.'), e(rad(ans),MSG.radA), e(atan(f1/r),'Je hebt tan⁻¹ gebruikt, maar je kent de schuine zijde: aanliggend en schuin → cos⁻¹.')]});
  } else {
    const r = rs(res), ans = asin(f2/r); f1 = Math.sqrt(r*r-f2*f2);
    Object.assign(o,{given:[[Fres,fmt(r)+' N'],['F<sub>2</sub>',f2+' N']], ask:`Bereken de hoek α tussen ${Fres} en F<sub>1</sub>.`, ans,
      steps:[st0,st1,`Je kent de schuine zijde (${Fres}) en de overstaande zijde (F<sub>2</sub>) → SOS: sin α = F<sub>2</sub> / ${Fres} = ${f2} / ${fmt(r)} = ${fmt(f2/r)}`, `α = sin⁻¹(${fmt(f2/r)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl+' Hier: F<sub>2</sub> ligt tegenover α, dus sin.'), e(rad(ans),MSG.radA), e(atan(f2/r),'Je hebt tan⁻¹ gebruikt, maar je kent de schuine zijde: overstaand en schuin → sin⁻¹.')]});
  }
  o.vals={F1:[f1,'N'],F2:[f2,'N'],res:[Math.hypot(f1,f2),'N']};
  o.known={tan:['F1','F2'],cos:['res','F1'],sin:['res','F2']}[v]; o.ak=[];
  o.hint = 'Teken de rechthoekige driehoek: F<sub>res</sub> is de schuine zijde. Kijk welke twee zijden je kent: overstaand + aanliggend → tan, aanliggend + schuin → cos, overstaand + schuin → sin.';
  o.insight = 'Je kunt elke hoek op drie manieren uitrekenen (sin, cos of tan). Welke je kiest, hangt alleen af van welke twee zijden je kent.';
  o.draw = show => {
    const O={x:70,y:255}, k=Math.min(270/f1, 200/f2), A=mv(O,dir(0),f1*k), B=mv(O,dir(90),f2*k), R={x:A.x,y:B.y};
    let s = `<rect x="${O.x}" y="${O.y-14}" width="14" height="14" fill="none" stroke="var(--t-grijs)"/>`;
    if (show) s += line(B,R,'var(--t-hulp)',1.5,'3 4') + line(A,R,'var(--t-hulp)',1.5,'3 4');
    s += arrow(O,A,C.s,{label:FV(o,show,'F1',lab('F','1')),off:{x:-40,y:18},ld:0});
    s += arrow(O,B,C.t,{label:FV(o,show,'F2',lab('F','2')),off:{x:8,y:-12},ld:0});
    s += arrow(O,R,C.res,{w:3.5});
    { const M={x:(O.x+R.x)/2,y:(O.y+R.y)/2}, ln=Math.hypot(R.x-O.x,R.y-O.y), nx=-(R.y-O.y)/ln, ny=(R.x-O.x)/ln; s += txt(M.x+nx*18+4,M.y+ny*18,FV(o,show,'res',lab('F','res')),C.res,13,'start'); }
    const ang = deg(Math.atan2(f2*k,f1*k));
    s += arc(O,60,0,ang,'var(--hoek)', show===true ? `α = ${fA(o.ans)}°` : 'α = ?',30);
    if (show==='c') s += triC(O,A,R,{n:{S:lab('F','res'),A:lab('F','1'),O:lab('F','2')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 2. Lamp aan twee touwen ---------- */
function genLamp(not){
  const v = pickVar(['Fs','alpha','Fsx'], not);
  const a = rint(20,55), fz = rs(rint(4,30)/2*G);
  const o = {v, a, showA:true, title:'Lamp aan twee touwen',
    intro:'Een lamp hangt stil aan twee even lange touwen aan het plafond. Beide touwen maken een hoek α met de <b>verticaal</b>.'};
  const fs = fz/(2*cos(a));
  if (v==='Fs'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in één touw.`, sym:Fs, unit:'N', ans:fs,
      steps:[`De lamp hangt stil. De twee touwen zijn symmetrisch, dus elk touw draagt de helft: de verticale component van één touw is ${F('s,y')} = ½ · ${Fz} = ${fmt(fz/2)} N. De horizontale componenten van de twee touwen heffen elkaar op.`,
        `Bij één touw: ${Fs} is de schuine zijde, ${F('s,y')} ligt tegen de hoek α aan (α zit tussen touw en verticaal) → <b>aanliggend</b>.`,
        `CAS: cos α = ${F('s,y')} / ${Fs} &nbsp;→&nbsp; ${Fs} = ${F('s,y')} / cos α`,
        `${Fs} = ${fmt(fz/2)} / cos ${a}° = <b>${fmt(fs)} N</b>`],
      errs:[e(fz/2/sin(a),'Je hebt sin gebruikt. De hoek α zit hier tussen het touw en de <b>verticaal</b>, dus de verticale component ligt tegen α aan: cos.'),
        e(fz/cos(a),'Je bent vergeten dat er <b>twee</b> touwen zijn. Elk touw draagt maar de helft van de zwaartekracht.'), e(fz/2/Math.cos(a),MSG.rad), e(fz/2*cos(a),MSG.mul), e(fz/2,`Dit is alleen de verticale component ${F('s,y')}. Het touw hangt schuin, dus ${Fs} zelf is groter.`)]});
  } else if (v==='alpha'){
    const fsr = rs(fs), ans = acos(fz/2/fsr); o.showA=false;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],[Fs+' (per touw)',fmt(fsr)+' N']], ask:'Bereken de hoek α die elk touw met de verticaal maakt.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[`Elk touw draagt de helft: ${F('s,y')} = ½ · ${Fz} = ${fmt(fz/2)} N`,
        `${F('s,y')} ligt tegen α aan (aanliggend), ${Fs} is de schuine zijde. CAS: cos α = ${F('s,y')} / ${Fs} = ${fmt(fz/2)} / ${fmt(fsr)} = ${fmt(fz/2/fsr)}`,
        `α = cos⁻¹(${fmt(fz/2/fsr)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(fz/fsr<=1?acos(fz/fsr):NaN,'Je bent vergeten dat er twee touwen zijn: elk touw draagt de helft van F<sub>z</sub>.')]});
  } else {
    const fsr = rs(fs), ans = fsr*sin(a);
    Object.assign(o,{given:[[Fs+' (per touw)',fmt(fsr)+' N'],['α',a+'°']], ask:`Bereken de horizontale component ${F('s,x')} van de spankracht in één touw.`, sym:F('s,x'), unit:'N', ans,
      steps:[`${Fs} is de schuine zijde. De hoek α zit tussen het touw en de verticaal.`,
        `De horizontale component ligt <b>tegenover</b> α → overstaand. SOS: sin α = ${F('s,x')} / ${Fs}`,
        `${F('s,x')} = ${Fs} · sin α = ${fmt(fsr)} · sin ${a}° = <b>${fmt(ans)} N</b>`,
        `De horizontale componenten van de twee touwen zijn even groot en tegengesteld: ze heffen elkaar op. Daarom beweegt de lamp niet opzij.`],
      errs:[e(fsr*cos(a),'Je hebt cos gebruikt. Let op: α zit tussen touw en <b>verticaal</b>. De horizontale component ligt dus tegenover α: sin.'), e(fsr*Math.sin(a),MSG.rad), e(fsr/sin(a),MSG.mul), e(2*ans,'Je hebt de horizontale componenten van beide touwen opgeteld, maar die wijzen tegengesteld en er werd naar één touw gevraagd.')]});
  }
  o.capC = '<b>Gespiegelde zwaartekracht.</b> De lamp hangt stil, dus de twee touwkrachten zijn samen even groot als F<sub>z</sub>, maar omhoog: F<sub>z</sub>′. Elk touw levert de helft daarvan als verticale component.<br>';
  o.hint = 'Kijk tussen welke lijnen α zit: hier is dat het touw en de <b>verticaal</b>. De verticale component ligt dan tegen α aan (cos). En vergeet niet: twee touwen, elk de helft.';
  o.insight = 'Hoe schuiner de touwen (grotere α), hoe groter de spankracht. Bij α = 60° is de spankracht in elk touw al even groot als de hele zwaartekracht!';
  { const f = v==='Fs' ? fs : rs(fs), an = v==='alpha' ? o.ans : a, z = v==='Fsx' ? 2*f*cos(a) : fz;
    o.vals={z:[z,'N'],s:[f,'N'],sx:[f*sin(an),'N'],sy:[z/2,'N']};
    o.known={Fs:['z'],alpha:['z','s'],Fsx:['s']}[v]; o.ak={Fs:['s'],alpha:[],Fsx:['sx']}[v]; }
  o.draw = show => {
    const top=40, L=Math.min(178/sin(a),150/cos(a)), lamp={x:200,y:top+L*cos(a)};
    const A1={x:200-L*sin(a),y:top}, A2={x:200+L*sin(a),y:top};
    let s = ceiling(20,380,top) + line(A1,lamp,'var(--t-touw)',2) + line(A2,lamp,'var(--t-touw)',2);
    s += line(A1,{x:A1.x,y:A1.y+80},'var(--t-hulp)',1.5,'4 4') + line(A2,{x:A2.x,y:A2.y+80},'var(--t-hulp)',1.5,'4 4');
    s += arc(A1,50,270,270+a,'var(--hoek)','α',12) + arc(A2,50,270-a,270,'var(--hoek)',angLab(o),12,a>40?'in':'auto');
    s += `<path d="M ${200-16} ${lamp.y+4} L ${200+16} ${lamp.y+4} L ${200+8} ${lamp.y-10} L ${200-8} ${lamp.y-10} Z" fill="var(--t-lijn)"/><circle cx="200" cy="${lamp.y+10}" r="7" fill="#ffd34d" stroke="#c9a200"/>`;
    const Lz = Math.min(140, 338-lamp.y, lamp.y-top-18), k = Lz/fz, lf = fs*k;
    const T2 = mv(lamp,dir(90-a),lf), T1 = mv(lamp,dir(90+a),lf);
    if (show) s += mirZ(lamp,Lz,T1,T2,o,show);
    if (show || v==='Fsx'){
      const X = mv(lamp,dir(0),lf*sin(a)), Y = mv(lamp,dir(90),lf*cos(a));
      if (show) s += line(X,T2,'var(--t-hulp)',1.5,'3 4') + line(Y,T2,'var(--t-hulp)',1.5,'3 4');
      s += arrow(lamp,X,C.comp,{dash:true}) + txt(lamp.x+12,lamp.y+36,FV(o,show,'sx',lab('F','s,x')),C.comp,13,'start');
      if (show) s += arrow(lamp,Y,C.comp,{dash:true}) + txt(Y.x-8,Y.y-9,show==='c' ? lab('F','s,y')+' = ½·'+lab('F','z')+'′' : FV(o,show,'sy',lab('F','s,y')),C.comp,13,'end');
    }
    s += arrow(lamp,T1,C.s,{}) + arrow(lamp,T2,C.s,{});
    { const M1=mv(lamp,dir(90+a),lf*0.3), M2=mv(lamp,dir(90-a),lf*0.3), px=cos(a)*16, py=sin(a)*16;
      s += txt(M1.x-px,M1.y+py,FV(o,show,'s',lab('F','s')),C.s,13,'end') + txt((show||v==='Fsx') ? Math.max(M2.x+px, T2.x+8) : M2.x+px, M2.y+py,FV(o,show,'s',lab('F','s')),C.s,13,'start'); }
    s += arrow({x:200,y:lamp.y+12},{x:200,y:lamp.y+12+Lz},C.z,{label:FV(o,show,'z',lab('F','z'))});
    if (show==='c') s += triC(lamp,mv(lamp,dir(90),lf*cos(a)),T2,{arc:true,n:{S:lab('F','s'),A:lab('F','s,y'),O:lab('F','s,x')}});
    return svgWrap(s,380);
  };
  return o;
}

/* ---------- 3. Twee sleepboten ---------- */
function genSleep(not){
  const v = pickVar(['Fres','F','alpha','Fperp'], not);
  const a = rint(20,50), Fk = rint(12,60);
  const o = {v, a, showA:true, title:'Twee sleepboten',
    intro:'Twee sleepboten trekken een schip de haven uit (bovenaanzicht). Ze trekken allebei even hard, elk onder een hoek α met de vaarrichting.'};
  const fr = 2*Fk*cos(a);
  if (v==='Fres'){
    Object.assign(o,{given:[['F (per boot)',Fk+' kN'],['α',a+'°']], ask:`Bereken de resulterende kracht ${Fres} op het schip.`, sym:Fres, unit:'kN', ans:fr,
      steps:[`Tel de krachten op met de <b>parallellogrammethode</b>: teken vanaf de punt van F<sub>1</sub> een lijn evenwijdig aan F<sub>2</sub> en andersom. ${Fres} is de diagonaal van het parallellogram.`,
        `Omdat F<sub>1</sub> = F<sub>2</sub> is het parallellogram een ruit: de diagonalen staan loodrecht op elkaar en delen elkaar middendoor. Zo ontstaat een rechthoekige driehoek met F als schuine zijde en ½·${Fres} als aanliggende zijde van α.`,
        'Anders gezegd: ontbind de kracht van elke sleepboot in een component <b>langs</b> de vaarrichting en een component <b>loodrecht</b> daarop.',
        'De componenten loodrecht op de vaarrichting zijn even groot maar tegengesteld: die heffen elkaar op.',
        `Langs de vaarrichting: F is de schuine zijde, de component ligt tegen α aan → cos. ${F('x')} = F · cos α = ${Fk} · cos ${a}° = ${fmt(Fk*cos(a))} kN`,
        `Twee boten: ${Fres} = 2 · F · cos α = 2 · ${fmt(Fk*cos(a))} = <b>${fmt(fr)} kN</b>`],
      errs:[e(2*Fk*sin(a),'Je hebt sin gebruikt. De component langs de vaarrichting ligt tegen de hoek α aan: cos.'), e(Fk*cos(a),'Dit is de bijdrage van één sleepboot. Er zijn er twee!'),
        e(2*Fk,'Je hebt de krachten gewoon opgeteld. Dat mag niet, want ze werken niet in dezelfde richting. Ontbind eerst.'), e(2*Fk*Math.cos(a),MSG.rad), e(2*Fk/cos(a),MSG.mul)]});
  } else if (v==='F'){
    const frr = rs(fr), ans = frr/(2*cos(a));
    Object.assign(o,{given:[[Fres,fmt(frr)+' kN'],['α',a+'°']], ask:'Bereken de kracht F waarmee één sleepboot trekt.', sym:'F', unit:'kN', ans,
      steps:[`Elke boot levert de helft van ${Fres} in de vaarrichting: ${F('x')} = ½ · ${fmt(frr)} = ${fmt(frr/2)} kN`,
        `${F('x')} ligt tegen α aan, F is de schuine zijde. CAS: cos α = ${F('x')} / F &nbsp;→&nbsp; F = ${F('x')} / cos α`,
        `F = ${fmt(frr/2)} / cos ${a}° = <b>${fmt(ans)} kN</b>`],
      errs:[e(frr/2/sin(a),'Je hebt sin gebruikt. De component langs de vaarrichting ligt tegen α aan: cos.'), e(frr/cos(a),'Je bent vergeten dat er twee boten zijn: elke boot levert de helft van F<sub>res</sub>.'),
        e(frr/2,'Je hebt F<sub>res</sub> alleen door twee gedeeld. Maar de boten trekken schuin, dus elke boot moet harder trekken dan dat.'), e(frr/2*cos(a),MSG.mul), e(frr/2/Math.cos(a),MSG.rad)]});
  } else if (v==='alpha'){
    const frr = rs(fr), ans = acos(frr/(2*Fk)); o.showA=false;
    Object.assign(o,{given:[['F (per boot)',Fk+' kN'],[Fres,fmt(frr)+' kN']], ask:'Bereken de hoek α tussen een sleepkabel en de vaarrichting.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[`Elke boot levert de helft van ${Fres} langs de vaarrichting: ${F('x')} = ${fmt(frr/2)} kN`,
        `CAS: cos α = ${F('x')} / F = ${fmt(frr/2)} / ${Fk} = ${fmt(frr/2/Fk)}`,
        `α = cos⁻¹(${fmt(frr/2/Fk)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(frr/Fk<=1?acos(frr/Fk):NaN,'Je bent vergeten dat er twee boten zijn: elke boot levert de helft van F<sub>res</sub>.')]});
  } else {
    const ans = Fk*sin(a);
    Object.assign(o,{given:[['F (per boot)',Fk+' kN'],['α',a+'°']], ask:'Bereken de component van de kracht van één sleepboot <b>loodrecht</b> op de vaarrichting.', sym:F('y'), unit:'kN', ans,
      steps:[`F is de schuine zijde. De component loodrecht op de vaarrichting ligt <b>tegenover</b> α → overstaand.`,
        `SOS: ${F('y')} = F · sin α = ${Fk} · sin ${a}° = <b>${fmt(ans)} kN</b>`,
        `Deze component is "verspilde" kracht: de dwarscomponenten van de twee boten heffen elkaar op.`],
      errs:[e(Fk*cos(a),'Je hebt cos gebruikt. De loodrechte component ligt tegenover α: sin.'), e(Fk*Math.sin(a),MSG.rad), e(2*ans,'Er werd gevraagd naar één sleepboot. (En de dwarscomponenten van beide boten heffen elkaar juist op.)'), e(Fk/sin(a),MSG.mul)]});
  }
  o.hint = 'Splits elke kracht in een deel langs de vaarrichting (tegen α aan → cos) en een deel dwars erop (tegenover α → sin). Alleen de delen langs de vaarrichting tellen op.';
  o.insight = 'Hoe kleiner de hoek α, hoe efficiënter de boten trekken. Bij α = 60° levert elke boot nog maar de helft van zijn kracht in de vaarrichting.';
  { let f=Fk, r=fr, an=a;
    if (v==='F'){ r=rs(fr); f=o.ans; }
    if (v==='alpha'){ r=rs(fr); an=o.ans; }
    o.vals={F1:[f,'kN'],F2:[f,'kN'],res:[r,'kN'],par:[f*cos(an),'kN'],perp:[f*sin(an),'kN']};
    o.known={Fres:['F1','F2'],F:['res'],alpha:['F1','F2','res'],Fperp:['F1','F2']}[v];
    o.ak={Fres:['res'],F:['F1','F2'],alpha:[],Fperp:['perp']}[v]; }
  o.draw = show => {
    const bow={x:120,y:160}, L=190;
    let s = `<rect x="0" y="0" width="400" height="320" fill="var(--t-water)"/>`;
    s += `<path d="M -10 140 L 95 140 Q 120 150 120 160 Q 120 170 95 180 L -10 180 Z" fill="var(--t-schip)" stroke="var(--t-lijn)" stroke-width="2"/>`;
    s += line(bow,{x:390,y:160},'var(--t-hulp)',1.5,'5 5');
    const B1 = mv(bow,dir(a),L), B2 = mv(bow,dir(-a),L);
    s += line(bow,B1,'var(--t-lijn)',1.5) + line(bow,B2,'var(--t-lijn)',1.5);
    for (const [B,ang] of [[B1,a],[B2,-a]]) s += `<g transform="translate(${B.x.toFixed(1)} ${B.y.toFixed(1)}) rotate(${-ang})"><path d="M -6 -9 L 22 -9 Q 32 0 22 9 L -6 9 Z" fill="#f2a33a" stroke="#8a5a12" stroke-width="1.5"/></g>`;
    s += arc(bow,40,0,a,'var(--hoek)',angLab(o),30,v==='Fperp'?'in':'out2') + arc(bow,40,-a,0,'var(--hoek)','α',12,'out1');
    const lf=130, T1=mv(bow,dir(a),lf), T2=mv(bow,dir(-a),lf);
    const X=mv(bow,dir(0),lf*cos(a));
    if (VIS(o,show,'res')){ const Tr=mv(bow,dir(0),2*lf*cos(a)); s += arrow(bow,Tr,C.res,{w:3.5}) + txt(Tr.x,bow.y+16,FV(o,show,'res',lab('F','res')),C.res,13,'end'); }
    if (show){
      const Tp=mv(bow,dir(0),2*lf*cos(a));
      s += line(T1,Tp,'var(--t-grijs)',1.5,'6 4') + line(T2,Tp,'var(--t-grijs)',1.5,'6 4') + line(T1,T2,'var(--t-hulp)',1.2,'2 4');
      s += arrow(bow,X,C.comp,{dash:true}) + txt(X.x+8,bow.y-15,FV(o,show,'par',lab('F','x')),C.comp,13,'start');
    }
    if (v==='Fperp'){ const Yp=mv(bow,dir(90),lf*sin(a)); if (show) s += line(Yp,T1,'var(--t-hulp)',1.5,'3 4'); s += arrow(bow,Yp,C.comp,{dash:true}) + txt(bow.x-8,Yp.y+4,FV(o,show,'perp',lab('F','y')),C.comp,13,'end'); }
    s += arrow(bow,T1,C.s,{label:FV(o,show,'F1',lab('F','1')),off:{x:-34,y:-16}}) + arrow(bow,T2,C.s,{label:FV(o,show,'F2',lab('F','2')),off:{x:-34,y:16}});
    if (show==='c') s += triC(bow,X,T1,{n:{S:lab('F','1'),A:lab('F','x'),O:lab('F','y')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 4. Blokje opzij getrokken ---------- */
function genOpzij(not){
  const v = pickVar(['Ft','alpha','Fs','Fs2'], not);
  const a = rint(10,50), fz = rs(rint(10,250)/100*G), ft = fz*tan(a), fs = fz/cos(a);
  const o = {v, a, showA:true, title:'Blokje aan een touw, opzij getrokken',
    intro:`Een blokje hangt aan een touw aan het plafond. Je trekt het blokje met een <b>horizontale</b> kracht ${F('trek')} opzij. Het touw maakt dan een hoek α met de verticaal. Het blokje hangt stil.`};
  const s2 = `Het blokje hangt stil, dus ${Fres} = 0. Ontbind ${Fs}: de verticale component is even groot als ${Fz}, de horizontale component is even groot als ${F('trek')}.`;
  if (v==='Ft'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de trekkracht ${F('trek')}.`, sym:F('trek'), unit:'N', ans:ft,
      steps:[s2,
        `In de driehoek bij het blokje zit α tussen touw en verticaal. De verticale component (= ${Fz}) is <b>aanliggend</b>, de horizontale component (= ${F('trek')}) is <b>overstaand</b>. Je kent geen schuine zijde, dus: TOA.`,
        `tan α = ${F('trek')} / ${Fz} &nbsp;→&nbsp; ${F('trek')} = ${Fz} · tan α = ${fmt(fz)} · tan ${a}° = <b>${fmt(ft)} N</b>`],
      errs:[e(fz*sin(a),`Je hebt sin gebruikt. Daarvoor heb je de schuine zijde (${Fs}) nodig, maar ${Fz} is de aanliggende zijde. Overstaand én aanliggend → tan.`),
        e(fz*cos(a),'Je hebt cos gebruikt. Bekend is de aanliggende zijde (F<sub>z</sub>), gevraagd de overstaande zijde: dat is tan.'), e(fz/tan(a),MSG.multan), e(fz*Math.tan(a),MSG.rad)]});
  } else if (v==='alpha'){
    const ftr = rs(ft), ans = atan(ftr/fz); o.showA=false;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],[F('trek'),fmt(ftr)+' N']], ask:'Bereken de hoek α tussen het touw en de verticaal.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[s2,`${F('trek')} is overstaand en ${Fz} aanliggend t.o.v. α. TOA: tan α = ${F('trek')} / ${Fz} = ${fmt(ftr)} / ${fmt(fz)} = ${fmt(ftr/fz)}`,
        `α = tan⁻¹(${fmt(ftr/fz)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(ftr/fz<=1?asin(ftr/fz):NaN,`Je hebt sin⁻¹ gebruikt, maar ${Fz} is geen schuine zijde. Het is de aanliggende zijde: gebruik tan.`)]});
  } else if (v==='Fs'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in het touw.`, sym:Fs, unit:'N', ans:fs,
      steps:[s2,`${Fs} is de schuine zijde. De verticale component (= ${Fz}) ligt tegen α aan → aanliggend.`,
        `CAS: cos α = ${Fz} / ${Fs} &nbsp;→&nbsp; ${Fs} = ${Fz} / cos α = ${fmt(fz)} / cos ${a}° = <b>${fmt(fs)} N</b>`],
      errs:[e(fz*cos(a),MSG.mul), e(fz/sin(a),'Je hebt sin gebruikt. F<sub>z</sub> (verticaal) ligt tegen α aan, want α zit tussen touw en verticaal: cos.'), e(fz/Math.cos(a),MSG.rad), e(fz,'Dat is alleen de verticale component van de spankracht. Het touw hangt schuin, dus F<sub>s</sub> is groter.')]});
  } else {
    const ftr = rs(ft), ans = ftr/sin(a);
    Object.assign(o,{given:[[F('trek'),fmt(ftr)+' N'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in het touw.`, sym:Fs, unit:'N', ans,
      steps:[s2,`De horizontale component van ${Fs} is even groot als ${F('trek')} en ligt <b>tegenover</b> α → overstaand. ${Fs} is de schuine zijde.`,
        `SOS: sin α = ${F('trek')} / ${Fs} &nbsp;→&nbsp; ${Fs} = ${F('trek')} / sin α = ${fmt(ftr)} / sin ${a}° = <b>${fmt(ans)} N</b>`],
      errs:[e(ftr/cos(a),'Je hebt cos gebruikt. De horizontale component ligt tegenover α (α zit tussen touw en verticaal): sin.'), e(ftr*sin(a),MSG.mul), e(ftr/Math.sin(a),MSG.rad)]});
  }
  o.capC = '<b>Gespiegelde krachten.</b> Het blokje hangt stil. De verticale component van de spankracht is daarom de gespiegelde F<sub>z</sub> (even groot, omhoog). De horizontale component is de gespiegelde F<sub>trek</sub>.<br>';
  o.hint = 'Drie krachten in evenwicht. De spankracht levert verticaal precies F<sub>z</sub> en horizontaal precies F<sub>trek</sub>. α zit tussen touw en <b>verticaal</b>.';
  o.insight = 'Omdat tan α = F<sub>trek</sub>/F<sub>z</sub>, kun je met deze opstelling een kracht meten door alleen een hoek af te lezen!';
  { let z=fz, t=ft, f=fs;
    if (v==='alpha'){ t=rs(ft); f=Math.hypot(z,t); }
    if (v==='Fs2'){ t=rs(ft); f=o.ans; z=t/tan(a); }
    o.vals={z:[z,'N'],t:[t,'N'],s:[f,'N'],sx:[t,'N'],sy:[z,'N']};
    o.known={Ft:['z'],alpha:['z','t'],Fs:['z'],Fs2:['t']}[v]; o.ak={Ft:['t'],alpha:[],Fs:['s'],Fs2:['s']}[v]; }
  o.draw = show => {
    const P={x:130,y:40}, L=175, B=mv(P,dir(270+a),L);
    let s = ceiling(40,360,40) + line(P,{x:P.x,y:P.y+120},'var(--t-hulp)',1.5,'4 4') + line(P,B,'var(--t-touw)',2);
    s += arc(P,52,270,270+a,'var(--hoek)',angLab(o),12);
    s += `<rect x="${(B.x-15).toFixed(1)}" y="${(B.y-15).toFixed(1)}" width="30" height="30" rx="3" fill="#c9a26b" stroke="#7a5a2b" stroke-width="2"/>`;
    const k = 78/fz;
    const Ts = mv(B,dir(90+a),fs*k);
    if (show){
      const Y=mv(B,dir(90),fz*k), X=mv(B,dir(180),ft*k);
      s += line(X,Ts,'var(--t-hulp)',1.5,'3 4') + line(Y,Ts,'var(--t-hulp)',1.5,'3 4');
      const c = show==='c';
      s += arrow(B,Y,C.comp,{dash:true,label:c ? lab('F','s,y')+' = '+lab('F','z') : FV(o,show,'sy',lab('F','s,y')),off:{x:c?62:48,y:-8},ld:0}) + arrow(B,X,C.comp,{dash:true,label:c ? lab('F','s,x')+' = '+lab('F','trek') : FV(o,show,'sx',lab('F','s,x')),off:{x:c?-50:-34,y:16},ld:0});
      s += arc(B,30,90,90+a,'var(--hoek)','α',12,'out2');
    }
    { const M=mv(B,dir(90+a),fs*k*0.5); s += arrow(B,Ts,C.s,{}) + txt(M.x-cos(a)*14,M.y+sin(a)*14,FV(o,show,'s',lab('F','s')),C.s,13,'end'); }
    s += arrow(B,mv(B,dir(270),78),C.z,{label:FV(o,show,'z',lab('F','z'))});
    { const lt=Math.max(18,ft*k); s += arrow(B,mv(B,dir(0),lt),C.t,{}) + txt(B.x+20,B.y-13,FV(o,show,'t',lab('F','trek')),C.t,13,'start'); }
    if (show==='c') s += triC(B,mv(B,dir(90),fz*k),Ts,{n:{S:lab('F','s'),A:lab('F','z'),O:lab('F','trek')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 5. Blok op een helling ---------- */
function genHelling(not){
  const v = pickVar(['Fpar','Fw','Fn','alpha','Fz'], not);
  const a = rint(12,40), fz = rs(rint(2,40)*G), fp = fz*sin(a), fn = fz*cos(a);
  const o = {v, a, showA:true, title:'Blok op een helling',
    intro:`Een krat ligt op een helling met hellingshoek α. De x-as kiezen we langs de helling, de y-as loodrecht erop. ${(v==='Fw'||v==='alpha')?'Het krat ligt stil doordat er wrijving is.':''}`};
  const s2 = `Ontbind ${Fz} in een component langs de helling (${F('z,x')}) en een component loodrecht op de helling (${F('z,y')}). De x-as ligt hier dus langs de helling, niet horizontaal.`;
  const s3 = `Belangrijk: de hoek tussen ${Fz} en ${F('z,y')} is gelijk aan de hellingshoek α. Dat komt doordat ${Fz} loodrecht op de grond staat en ${F('z,y')} loodrecht op de helling: hoeken waarvan de benen loodrecht op elkaar staan, zijn even groot (zet <i>Constructie tonen</i> aan om het te zien). ${F('z,x')} ligt tegenover die hoek, ${F('z,y')} ligt ertegen aan.`;
  if (v==='Fpar' || v==='Fw'){
    const isW = v==='Fw', sym = isW ? F('w') : F('z,x');
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask: isW ? `Bereken de wrijvingskracht ${F('w')} op het krat.` : `Bereken de component van de zwaartekracht langs de helling, ${F('z,x')}.`, sym, unit:'N', ans:fp,
      steps:[s2,s3,`SOS: sin α = ${F('z,x')} / ${Fz} &nbsp;→&nbsp; ${F('z,x')} = ${Fz} · sin α = ${fmt(fz)} · sin ${a}° = ${fmt(fp)} N`]
        .concat(isW ? [`Het krat ligt stil, dus langs de helling is ${Fres} = 0: ${F('w')} = ${F('z,x')} = <b>${fmt(fp)} N</b> (omhoog langs de helling).`] : [`<b>${F('z,x')} = ${fmt(fp)} N</b>`]),
      errs:[e(fn,`Je hebt cos gebruikt; dat geeft ${F('z,y')} (loodrecht op de helling). Langs de helling heb je sin nodig.`), e(fz*Math.sin(a),MSG.rad), e(fz*tan(a),'Je hebt tan gebruikt. F<sub>z</sub> is de schuine zijde van de krachtendriehoek, dus sin of cos.'), e(fz/sin(a),MSG.mul), e(fz,'Je hebt de hele zwaartekracht genomen. Alleen de component langs de helling telt.')]});
  } else if (v==='Fn'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de normaalkracht ${Fn} op het krat.`, sym:Fn, unit:'N', ans:fn,
      steps:[s2,s3,`CAS: cos α = ${F('z,y')} / ${Fz} &nbsp;→&nbsp; ${F('z,y')} = ${Fz} · cos α = ${fmt(fz)} · cos ${a}° = ${fmt(fn)} N`,
        `Loodrecht op de helling beweegt het krat niet, dus ${Fn} = ${F('z,y')} = <b>${fmt(fn)} N</b>`],
      errs:[e(fp,`Je hebt sin gebruikt; dat geeft ${F('z,x')} (langs de helling). Loodrecht op de helling: cos.`), e(fz*Math.cos(a),MSG.rad), e(fz,'Op een helling is de normaalkracht kleiner dan F<sub>z</sub>: alleen de component loodrecht op de helling wordt door de helling opgevangen.'), e(fz/cos(a),MSG.mul)]});
  } else if (v==='alpha'){
    const fw = rs(fp), ans = asin(fw/fz); o.showA=false;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],[F('w'),fmt(fw)+' N']], ask:'Bereken de hellingshoek α.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[`Het krat ligt stil, dus ${F('z,x')} = ${F('w')} = ${fmt(fw)} N`,s3,
        `SOS: sin α = ${F('z,x')} / ${Fz} = ${fmt(fw)} / ${fmt(fz)} = ${fmt(fw/fz)}`,
        `α = sin⁻¹(${fmt(fw/fz)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(atan(fw/fz),'Je hebt tan⁻¹ gebruikt. Maar F<sub>z</sub> is de schuine zijde van de krachtendriehoek: sin.')]});
  } else {
    const fnr = rs(fn), ans = fnr/cos(a);
    Object.assign(o,{given:[[Fn,fmt(fnr)+' N'],['α',a+'°']], ask:`Bereken de zwaartekracht ${Fz} op het krat.`, sym:Fz, unit:'N', ans,
      steps:[`Loodrecht op de helling is er evenwicht, dus ${F('z,y')} = ${Fn} = ${fmt(fnr)} N`,s3,
        `CAS: cos α = ${F('z,y')} / ${Fz} &nbsp;→&nbsp; ${Fz} = ${F('z,y')} / cos α = ${fmt(fnr)} / cos ${a}° = <b>${fmt(ans)} N</b>`],
      errs:[e(fnr*cos(a),MSG.mul), e(fnr/sin(a),`Je hebt sin gebruikt. ${F('z,y')} ligt tegen de hoek α aan: cos.`), e(fnr/Math.cos(a),MSG.rad), e(fnr/cos(a)/G,'Je hebt de massa uitgerekend. Gevraagd is de zwaartekracht in newton.')]});
  }
  o.hint = 'De hoek tussen F<sub>z</sub> en F<sub>z,y</sub> is gelijk aan de hellingshoek α. Langs de helling: F<sub>z</sub> · sin α. Loodrecht op de helling: F<sub>z</sub> · cos α.';
  o.insight = 'Controle-trucje: bij α = 0° (vlak) is F<sub>z,x</sub> = 0 en F<sub>n</sub> = F<sub>z</sub>. Klopt dat met jouw formule? Dan heb je sin en cos goed gekozen.';
  o.capC = '<b>Waarom is de hoek bij het blok ook α?</b> De hellingshoek α zit tussen de grond en de helling. F<sub>z</sub> staat loodrecht op de grond en F<sub>z,y</sub> staat loodrecht op de helling. De benen van de hoek bij het blok staan dus loodrecht op de benen van α. Zulke hoeken zijn even groot. Naast de tekening zie je dat de hellingdriehoek en de krachtendriehoek <b>gelijkvormig</b> zijn: dezelfde hoeken α, 90° en 90° − α.<br>';
  { let z=fz, p=fp, nn=fn;
    if (v==='alpha'){ p=rs(fp); nn=Math.sqrt(z*z-p*p); }
    if (v==='Fz'){ nn=rs(fn); z=o.ans; p=z*sin(a); }
    o.vals={z:[z,'N'],par:[p,'N'],perp:[nn,'N'],n:[nn,'N'],w:[p,'N']};
    o.known={Fpar:['z'],Fw:['z'],Fn:['z'],alpha:['z','w'],Fz:['n']}[v]; o.ak={Fpar:['par'],Fw:['w'],Fn:['n'],alpha:[],Fz:['z']}[v]; }
  o.draw = show => {
    const w = Math.min(330, 230/tan(a)), A={x:35,y:300}, B={x:35+w,y:300}, T={x:35+w,y:300-w*tan(a)};
    let s = `<polygon points="${A.x},${A.y} ${B.x},${B.y} ${T.x.toFixed(1)},${T.y.toFixed(1)}" fill="var(--t-grond)" stroke="var(--t-grondrand)" stroke-width="2"/>`;
    s += arc(A,45,0,a,'var(--hoek)',angLab(o),18);
    const sl = w/cos(a), Pc = mv(A,dir(a),sl*0.62), Cc = mv(Pc,dir(a+90),17);
    s += `<g transform="translate(${Cc.x.toFixed(1)} ${Cc.y.toFixed(1)}) rotate(${-a})"><rect x="-26" y="-17" width="52" height="34" rx="3" fill="#c9a26b" stroke="#7a5a2b" stroke-width="2"/></g>`;
    const L=90, Tz=mv(Cc,dir(270),L), Tpar=mv(Cc,dir(180+a),L*sin(a)), Tperp=mv(Cc,dir(270+a),L*cos(a));
    if (VIS(o,show,'par') && !show) s += arrow(Cc,Tpar,C.comp,{dash:true,label:FV(o,show,'par',lab('F','z,x')),off:{x:-34,y:-4}});
    if (show){
      s += line(Tpar,Tz,'var(--t-hulp)',1.5,'3 4') + line(Tperp,Tz,'var(--t-hulp)',1.5,'3 4');
      s += arrow(Cc,Tpar,C.comp,{dash:true,label:FV(o,show,'par',lab('F','z,x')),off:{x:-34,y:-4}}) + arrow(Cc,Tperp,C.comp,{dash:true}) + (() => { const M=mv(Cc,dir(270+a),L*cos(a)*0.6), d=dir(a); return txt(M.x+d.x*12, M.y+d.y*12, FV(o,show,'perp',lab('F','z,y')), C.comp, 13, 'start'); })();
      s += arc(Cc,34,270,270+a,'var(--hoek)','α',11);
    }
    s += arrow(Cc,Tz,C.z,{}) + txt(Tz.x-8,Tz.y+14,FV(o,show,'z',lab('F','z')),C.z,13,'end');
    s += arrow(Cc,mv(Cc,dir(a+90),L*cos(a)),C.n,{label:FV(o,show,'n',lab('F','n'))});
    if (v==='Fw'||v==='alpha') s += arrow(Pc,mv(Pc,dir(a),Math.max(20,L*sin(a))),C.t,{label:FV(o,show,'w',lab('F','w')),off:{x:-16,y:-18}});
    if (show==='c'){ triC(A,B,T,{noMark:true,third:'90°−α',title:'hellingdriehoek',n:{S:'helling',A:'grond',O:'hoogte'}}); s += triC(Cc,Tperp,Tz,{third:'90°−α',title:'krachtendriehoek',n:{S:lab('F','z'),A:lab('F','z,y'),O:lab('F','z,x')}}); }
    s += assen({x:52,y:62},a);
    return svgWrap(s,400);
  };
  return o;
}

/* ---------- 6. Slee trekken ---------- */
function genSlee(not){
  const v = pickVar(['Fx','Fy','F','alpha','Fn'], not);
  const a = rint(15,60), Fv = rint(20,150), fx = Fv*cos(a), fy = Fv*sin(a);
  const o = {v, a, showA:true, title:'Slee trekken aan een touw',
    intro:'Je trekt een slee door de sneeuw met een touw. Het touw maakt een hoek α met de grond (de horizontaal). F is de kracht in het touw.'};
  if (v==='Fx'){
    Object.assign(o,{given:[['F',Fv+' N'],['α',a+'°']], ask:`Bereken de horizontale component ${F('x')}: het deel van de kracht dat de slee vooruit trekt.`, sym:F('x'), unit:'N', ans:fx,
      steps:[`F (langs het touw) is de schuine zijde. ${F('x')} ligt langs de grond, tegen α aan → aanliggend.`,
        `CAS: ${F('x')} = F · cos α = ${Fv} · cos ${a}° = <b>${fmt(fx)} N</b>`],
      errs:[e(fy,'Je hebt sin gebruikt; dat geeft de verticale component. De horizontale component ligt tegen α aan: cos.'), e(Fv*Math.cos(a),MSG.rad), e(Fv/cos(a),MSG.mul)]});
  } else if (v==='Fy'){
    Object.assign(o,{given:[['F',Fv+' N'],['α',a+'°']], ask:`Bereken de verticale component ${F('y')}: het deel van de kracht dat de slee omhoog trekt.`, sym:F('y'), unit:'N', ans:fy,
      steps:[`F is de schuine zijde. ${F('y')} ligt <b>tegenover</b> α → overstaand.`,
        `SOS: ${F('y')} = F · sin α = ${Fv} · sin ${a}° = <b>${fmt(fy)} N</b>`,
        `Door ${F('y')} drukt de slee minder hard op de sneeuw, dus is er minder wrijving.`],
      errs:[e(fx,'Je hebt cos gebruikt; dat geeft de horizontale component. De verticale component ligt tegenover α: sin.'), e(Fv*Math.sin(a),MSG.rad), e(Fv/sin(a),MSG.mul)]});
  } else if (v==='F'){
    const fxr = rs(fx), ans = fxr/cos(a);
    Object.assign(o,{given:[[F('x'),fmt(fxr)+' N'],['α',a+'°']], ask:'Hoe groot moet de kracht F in het touw zijn?', sym:'F', unit:'N', ans,
      steps:[`${F('x')} ligt tegen α aan, F is de schuine zijde. CAS: cos α = ${F('x')} / F`,
        `F = ${F('x')} / cos α = ${fmt(fxr)} / cos ${a}° = <b>${fmt(ans)} N</b>`],
      errs:[e(fxr*cos(a),MSG.mul), e(fxr/sin(a),'Je hebt sin gebruikt. De horizontale component ligt tegen α aan: cos.'), e(fxr/Math.cos(a),MSG.rad)]});
  } else if (v==='Fn'){
    const fz = rs(rint(8,30)*G), ans = fz - fy;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['F',Fv+' N'],['α',a+'°']], ask:`Bereken de normaalkracht ${Fn} van de grond op de slee.`, sym:Fn, unit:'N', ans,
      steps:[`Ontbind F. De verticale component ligt tegenover α: ${F('y')} = F · sin α = ${Fv} · sin ${a}° = ${fmt(fy)} N (omhoog).`,
        `Verticaal beweegt de slee niet: ${Fn} + ${F('y')} = ${Fz} &nbsp;→&nbsp; ${Fn} = ${Fz} − ${F('y')}`,
        `${Fn} = ${fmt(fz)} − ${fmt(fy)} = <b>${fmt(ans)} N</b>`,
        `Door het schuine touw is ${Fn} kleiner dan ${Fz}, en daardoor ook de wrijvingskracht.`],
      errs:[e(fz,`Je bent vergeten dat het touw de slee een beetje optilt. Trek ${F('y')} = F · sin α af van ${Fz}.`), e(fz-fx,'Je hebt de horizontale component (cos) afgetrokken. Alleen de verticale component (sin) tilt de slee op.'), e(fz+fy,`Je hebt ${F('y')} opgeteld. Het touw trekt omhoog, dus de grond hoeft minder hard terug te duwen: aftrekken.`), e(fz-Fv*Math.sin(a),MSG.rad)]});
  } else {
    const fxr = rs(fx), ans = acos(fxr/Fv); o.showA=false;
    Object.assign(o,{given:[['F',Fv+' N'],[F('x'),fmt(fxr)+' N']], ask:'Bereken de hoek α tussen het touw en de grond.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[`CAS: cos α = ${F('x')} / F = ${fmt(fxr)} / ${Fv} = ${fmt(fxr/Fv)}`, `α = cos⁻¹(${fmt(fxr/Fv)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(atan(fxr/Fv),'Je hebt tan⁻¹ gebruikt, maar F is de schuine zijde: cos.')]});
  }
  o.hint = 'Het touw is de schuine zijde. Langs de grond (horizontaal) ligt tegen α aan → cos. Omhoog (verticaal) ligt tegenover α → sin.';
  o.insight = 'Een lagere hoek α geeft meer kracht vooruit, maar een hogere hoek tilt de slee een beetje op en vermindert zo de wrijving. Er is dus een optimale hoek!';
  { let f=Fv, x=fx, y=fy;
    if (v==='F'){ x=rs(fx); f=o.ans; y=f*sin(a); }
    if (v==='alpha'){ x=rs(fx); y=Math.sqrt(f*f-x*x); }
    o.vals={F:[f,'N'],x:[x,'N'],y:[y,'N']};
    if (v==='Fn'){ o.vals.n=[o.ans,'N']; o.vals.z=[o.ans+fy,'N']; o.vals.y=[fy,'N']; }
    o.known={Fx:['F'],Fy:['F'],F:['x'],alpha:['F','x'],Fn:['F','z']}[v]; o.ak={Fx:['x'],Fy:['y'],F:['F'],alpha:[],Fn:['n']}[v]; }
  o.draw = show => {
    const g=250; let s = `<rect x="0" y="${g}" width="400" height="70" fill="var(--t-sneeuw)"/>` + line({x:0,y:g},{x:400,y:g},'var(--t-hulp)',2);
    s += `<path d="M 60 ${g-28} L 150 ${g-28} L 150 ${g-12} L 60 ${g-12} Z" fill="#9a7b4f" stroke="#5f4826" stroke-width="2"/><path d="M 50 ${g-4} L 165 ${g-4} Q 178 ${g-4} 175 ${g-16}" fill="none" stroke="var(--t-lijn)" stroke-width="3"/>`;
    const P={x:155,y:g-20};
    s += line(P,mv(P,dir(a),230),'var(--t-touw)',1.5) + line(P,{x:385,y:P.y},'var(--t-hulp)',1.5,'4 4');
    s += arc(P,52,0,a,'var(--hoek)',angLab(o),30,'in');
    const L=150, T=mv(P,dir(a),L);
    const X=mv(P,dir(0),L*cos(a));
    const Y=mv(P,dir(90),L*sin(a));
    if (show) s += line(X,T,'var(--t-hulp)',1.5,'3 4') + line(Y,T,'var(--t-hulp)',1.5,'3 4');
    if (VIS(o,show,'y')) s += arrow(P,Y,C.comp,{dash:true}) + (v==='Fn' ? txt(P.x-4,Y.y-12,FV(o,show,'y',lab('F','y')),C.comp,13) : txt(P.x-8,(P.y+Y.y)/2,FV(o,show,'y',lab('F','y')),C.comp,13,'end'));
    if (VIS(o,show,'x')){
      s += arrow(P,X,C.comp,{dash:true,label:FV(o,show,'x',lab('F','x')),off:{x:-18,y:14},ld:0});
    }
    s += arrow(P,T,C.t,{w:3.5,label:FV(o,show,'F','F'),off:{x:-30,y:-14}});
    if (v==='Fn'){ const kz=52/o.vals.z[0], ln=o.vals.n[0]*kz; s += arrow({x:105,y:g-28},{x:105,y:g-28-ln},C.n,{}) + txt(97,g-28-ln/2,FV(o,show,'n',lab('F','n')),C.n,13,'end') + arrow({x:105,y:g-20},{x:105,y:g+32},C.z,{}) + txt(97,g+40,FV(o,show,'z',lab('F','z')),C.z,13,'end'); }
    if (show==='c') s += triC(P,X,T,{n:{S:'F',A:lab('F','x'),O:lab('F','y')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 7. Koorddanser ---------- */
function genKoord(not){
  const v = pickVar(['Fs','alpha','Fsy'], not);
  const a = rint(4,20), fz = rs(rint(55,85)*G), fs = fz/(2*sin(a));
  const o = {v, a, showA:true, title:'Koorddanser op een gespannen koord',
    intro:'Een koorddanser staat stil precies in het midden van een gespannen koord. Beide helften van het koord maken een hoek α met de <b>horizontaal</b>.'};
  const s2 = `Beide helften van het koord trekken even hard. Samen moeten hun verticale componenten ${Fz} opheffen: ${F('s,y')} = ½ · ${Fz} = ${fmt(fz/2)} N per helft.`;
  if (v==='Fs'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in het koord.`, sym:Fs, unit:'N', ans:fs,
      steps:[s2,`Let op: hier zit α tussen het koord en de <b>horizontaal</b>. De verticale component ligt dus tegenover α → overstaand.`,
        `SOS: sin α = ${F('s,y')} / ${Fs} &nbsp;→&nbsp; ${Fs} = ${F('s,y')} / sin α = ${fmt(fz/2)} / sin ${a}° = <b>${fmt(fs)} N</b>`,
        `De spankracht is veel groter dan de zwaartekracht op de koorddanser! Hoe strakker het koord (kleine α), hoe groter ${Fs}.`],
      errs:[e(fz/2/cos(a),'Je hebt cos gebruikt. Hier zit α tussen koord en <b>horizontaal</b> (anders dan bij de lamp!). De verticale component ligt tegenover α: sin.'),
        e(fz/sin(a),'Je bent vergeten dat er twee helften koord zijn die elk de helft dragen.'), e(fz/2*sin(a),MSG.mul), e(fz/2/Math.sin(a),MSG.rad)]});
  } else if (v==='alpha'){
    const fsr = rs(fs), ans = asin(fz/2/fsr); o.showA=false;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],[Fs,fmt(fsr)+' N']], ask:'Bereken de hoek α tussen het koord en de horizontaal.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[s2,`${F('s,y')} ligt tegenover α, ${Fs} is de schuine zijde. SOS: sin α = ${F('s,y')} / ${Fs} = ${fmt(fz/2)} / ${fmt(fsr)} = ${fmt(fz/2/fsr)}`,
        `α = sin⁻¹(${fmt(fz/2/fsr)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(fz/fsr<=1?asin(fz/fsr):NaN,'Je bent vergeten dat er twee helften koord zijn die elk de helft dragen.')]});
  } else {
    const ans = fz/2;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de <b>verticale component</b> ${F('s,y')} van de spankracht in één helft van het koord.`, sym:F('s,y'), unit:'N', ans,
      steps:[`Instinker: hier heb je geen sin, cos of tan nodig! De koorddanser staat stil, dus de verticale componenten van beide helften samen zijn gelijk aan ${Fz}.`,
        `${F('s,y')} = ½ · ${Fz} = <b>${fmt(ans)} N</b> &nbsp;(de hoek maakt hiervoor niet uit)`],
      errs:[e(fz,'Er zijn twee helften koord die samen F<sub>z</sub> dragen. Eén helft levert de helft.'), e(fz/2/sin(a),'Dat is de hele spankracht F<sub>s</sub>, niet de verticale component.'), e(fz/2*sin(a),'Je hebt sin α toegepast, maar de verticale component volgt direct uit het evenwicht: ½ · F<sub>z</sub>.')]});
  }
  o.hint = 'Hier zit α tussen het koord en de <b>horizontaal</b>. De verticale component (die de koorddanser draagt) ligt tegenover α: sin. Twee helften koord: elk ½ · F<sub>z</sub>.';
  o.insight = 'Een koord kun je nooit helemaal recht spannen met iemand erop: bij α → 0° wordt de spankracht oneindig groot.';
  { const f = v==='alpha' ? rs(fs) : fs, an = v==='alpha'?o.ans:a;
    o.vals={z:[fz,'N'],s:[f,'N'],sy:[fz/2,'N'],sx:[f*cos(an),'N']};
    o.known={Fs:['z'],alpha:['z','s'],Fsy:['z']}[v]; o.ak={Fs:['s'],alpha:[],Fsy:['sy']}[v]; }
  o.draw = show => {
    const a = Math.max(o.a,10), fs = fz/(2*sin(a));
    const top=95, mid={x:200,y:top+175*tan(a)};
    let s = `<rect x="18" y="${top-10}" width="12" height="225" fill="#8a6a42"/><rect x="370" y="${top-10}" width="12" height="225" fill="#8a6a42"/>`;
    s += line({x:30,y:top},mid,'var(--t-lijn)',2) + line(mid,{x:370,y:top},'var(--t-lijn)',2);
    s += line({x:mid.x-150,y:mid.y},{x:mid.x+150,y:mid.y},'var(--t-hulp)',1.5,'4 4');
    s += arc(mid,55,0,a,'var(--hoek)',angLab(o),28) + arc(mid,55,180-a,180,'var(--hoek)','α',12);
    const h = mid.y-4; // poppetje
    s += `<g stroke="var(--t-tekst)" stroke-width="3" fill="none" stroke-linecap="round" ${(show||v==='Fsy')?'opacity="0.3"':''}><circle cx="200" cy="${h-62}" r="9" fill="var(--tekenvlak)"/><line x1="200" y1="${h-53}" x2="200" y2="${h-22}"/><line x1="200" y1="${h-22}" x2="193" y2="${h}"/><line x1="200" y1="${h-22}" x2="207" y2="${h}"/><line x1="170" y1="${h-44}" x2="230" y2="${h-44}"/></g>`;
    const kz=55, lf=Math.min(110, fs*kz/fz), Tr=mv(mid,dir(a),lf), Tl=mv(mid,dir(180-a),lf);
    if (show || v==='Fsy'){
      const Y=mv(mid,dir(90),lf*sin(a)), X=mv(mid,dir(0),lf*cos(a));
      if (show) s += line(X,Tr,'var(--t-hulp)',1.5,'3 4') + line(Y,Tr,'var(--t-hulp)',1.5,'3 4') + arrow(mid,X,C.comp,{dash:true}) + txt(X.x+12,mid.y+36,FV(o,show,'sx',lab('F','s,x')),C.comp,13,'end');
      s += arrow(mid,Y,C.comp,{dash:true}) + txt(mid.x-14,Y.y-15,show==='c' ? lab('F','s,y')+' = ½·'+lab('F','z') : FV(o,show,'sy',lab('F','s,y')),C.comp,13,'end');
    }
    s += arrow(mid,Tr,C.s,{label:lab('F','s'),off:{x:0,y:-12}}) + arrow(mid,Tl,C.s,{label:FV(o,show,'s',lab('F','s')),off:{x:-10,y:-20}});
    s += arrow(mid,mv(mid,dir(270),kz),C.z,{label:FV(o,show,'z',lab('F','z'))});
    s += txt(200,312, o.a<10 ? '(hoek overdreven, krachten niet op schaal)' : '(krachten niet op schaal)','var(--t-grijs)',12);
    if (show==='c') s += triC(mid,mv(mid,dir(0),lf*cos(a)),Tr,{n:{S:lab('F','s'),A:lab('F','s,x'),O:lab('F','s,y')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 8. Zweefmolen (Fmpz) ---------- */
function genZweef(not){
  const v = pickVar(['Fmpz','alpha','Fs','v'], not);
  const m = rint(40,95), a = rint(20,50), fz = rs(m*G), fm = fz*tan(a), fs = fz/cos(a);
  const o = {v, a, showA:true, title:'Zweefmolen (middelpuntzoekende kracht)',
    intro:'Een stoeltje van een zweefmolen (met persoon) draait in een horizontale cirkel. De ketting maakt een hoek α met de verticaal. Op het stoeltje werken alleen de zwaartekracht en de spankracht in de ketting; samen leveren ze de middelpuntzoekende kracht.'};
  const s2 = `Ontbind ${Fs}. Verticaal beweegt het stoeltje niet, dus de verticale component is gelijk aan ${Fz}. De horizontale component wijst naar het midden van de cirkel: dat is ${F('mpz')}.`;
  const s3 = `In de driehoek zit α tussen ketting en verticaal: ${Fz} (verticaal) is aanliggend, ${F('mpz')} (horizontaal) is overstaand.`;
  if (v==='Fmpz'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de middelpuntzoekende kracht ${F('mpz')}.`, sym:F('mpz'), unit:'N', ans:fm,
      steps:[s2,s3,`TOA: tan α = ${F('mpz')} / ${Fz} &nbsp;→&nbsp; ${F('mpz')} = ${Fz} · tan α = ${fmt(fz)} · tan ${a}° = <b>${fmt(fm)} N</b>`],
      errs:[e(fz*sin(a),`Je hebt sin gebruikt, maar ${Fz} is niet de schuine zijde (dat is ${Fs}). Aanliggend bekend, overstaand gevraagd → tan.`), e(fz*cos(a),'Je hebt cos gebruikt. Aanliggend bekend (F<sub>z</sub>), overstaand gevraagd (F<sub>mpz</sub>) → tan.'), e(fz/tan(a),MSG.multan), e(fz*Math.tan(a),MSG.rad)]});
  } else if (v==='alpha'){
    const fmr = rs(fm), ans = atan(fmr/fz); o.showA=false;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],[F('mpz'),fmt(fmr)+' N']], ask:'Bereken de hoek α tussen de ketting en de verticaal.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[s2,s3,`TOA: tan α = ${F('mpz')} / ${Fz} = ${fmt(fmr)} / ${fmt(fz)} = ${fmt(fmr/fz)}`, `α = tan⁻¹(${fmt(fmr/fz)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(fmr/fz<=1?asin(fmr/fz):NaN,'Je hebt sin⁻¹ gebruikt, maar F<sub>z</sub> is geen schuine zijde. Twee rechthoekszijden → tan⁻¹.')]});
  } else if (v==='Fs'){
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in de ketting.`, sym:Fs, unit:'N', ans:fs,
      steps:[s2,`${Fs} is de schuine zijde; ${Fz} ligt tegen α aan. CAS: cos α = ${Fz} / ${Fs}`, `${Fs} = ${Fz} / cos α = ${fmt(fz)} / cos ${a}° = <b>${fmt(fs)} N</b>`],
      errs:[e(fz*cos(a),MSG.mul), e(fz/sin(a),'Je hebt sin gebruikt. F<sub>z</sub> (verticaal) ligt tegen α aan: cos.'), e(fz/Math.cos(a),MSG.rad), e(fz,'Dat is alleen de verticale component. De ketting hangt schuin, dus F<sub>s</sub> is groter.')]});
  } else {
    const r = rint(50,100)/10, vv = Math.sqrt(fm*r/m); o.r = r; o.m = m;
    Object.assign(o,{given:[[Fz,fmt(fz)+' N'],['m',m+' kg'],['α',a+'°'],['r (straal cirkel)',num(r)+' m']], ask:'Bereken de snelheid v van het stoeltje.', sym:'v', unit:'m/s', ans:vv,
      steps:[s2,s3,`TOA: ${F('mpz')} = ${Fz} · tan α = ${fmt(fz)} · tan ${a}° = ${fmt(fm)} N`,
        `${F('mpz')} = m · v² / r &nbsp;→&nbsp; v = √(${F('mpz')} · r / m) = √(${fmt(fm)} · ${num(r)} / ${m}) = <b>${fmt(vv)} m/s</b>`],
      errs:[e(Math.sqrt(fz*sin(a)*r/m),'Je hebt F<sub>mpz</sub> met sin uitgerekend. F<sub>z</sub> is aanliggend en F<sub>mpz</sub> overstaand → tan.'), e(fm*r/m,'Je bent de wortel vergeten: F<sub>mpz</sub> = m · v² / r, dus v = √(F<sub>mpz</sub> · r / m).'), e(Math.sqrt(fz*r/m),'Je hebt F<sub>z</sub> als middelpuntzoekende kracht genomen. Alleen de horizontale component van F<sub>s</sub> wijst naar het midden.'), e(Math.sqrt(fz*Math.tan(a)*r/m),MSG.rad)]});
  }
  o.hint = 'De middelpuntzoekende kracht is geen extra kracht: het is de horizontale component van de spankracht. Verticaal: F<sub>s,y</sub> = F<sub>z</sub>. Horizontaal: F<sub>s,x</sub> = F<sub>mpz</sub>.';
  o.insight = 'Omdat tan α = F<sub>mpz</sub> / F<sub>z</sub> = v² / (g · r), maakt je massa voor de hoek niet uit: een licht kind en een zware volwassene hangen even schuin!';
  { const mp = v==='alpha'? rs(fm) : fm;
    o.vals={z:[fz,'N'],mpz:[mp,'N'],s:[Math.hypot(fz,mp),'N'],sy:[fz,'N']};
    o.known={Fmpz:['z'],alpha:['z','mpz'],Fs:['z'],v:['z']}[v]; o.ak={Fmpz:['mpz'],alpha:[],Fs:['s'],v:[]}[v]; }
  o.draw = show => {
    const A={x:182,y:70}, L=145, S=mv(A,dir(270+a),L);
    let s = `<rect x="98" y="30" width="14" height="270" fill="var(--t-grijs)"/><path d="M 45 30 L 165 30 L 155 22 L 55 22 Z" fill="#3f8f8b"/>` + line({x:105,y:70},A,'var(--t-lijn)',4);
    const cyc = S.y+8;
    s += `<ellipse cx="105" cy="${cyc.toFixed(1)}" rx="${(S.x-105).toFixed(1)}" ry="18" fill="none" stroke="var(--t-hulp)" stroke-dasharray="5 4"/>`;
    s += line(A,{x:A.x,y:A.y+110},'var(--t-hulp)',1.5,'4 4') + line(A,S,'var(--t-lijn)',2);
    s += arc(A,40,270,270+a,'var(--hoek)',angLab(o),12);
    s += `<rect x="${(S.x-14).toFixed(1)}" y="${(S.y-6).toFixed(1)}" width="28" height="14" rx="3" fill="#2f5bd3"/>`;
    const k=58/fz, Ts=mv(S,dir(90+a),fs*k);
    if (show || VIS(o,show,'mpz')){
      const Y=mv(S,dir(90),58), X=mv(S,dir(180),fm*k);
      if (show) s += line(X,Ts,'var(--t-hulp)',1.5,'3 4') + line(Y,Ts,'var(--t-hulp)',1.5,'3 4') + arrow(S,Y,C.comp,{dash:true,label:FV(o,show,'sy',lab('F','s,y')),off:{x:44,y:4},ld:0});
      s += arrow(S,X,C.comp,{dash:true}) + txt(S.x-7,S.y+21,FV(o,show,'mpz',lab('F','mpz')),C.comp,13,'end');
    }
    s += arrow(S,Ts,C.s,{label:FV(o,show,'s',lab('F','s')),off:{x:34,y:-4}}) + arrow(S,mv(S,dir(270),58),C.z,{label:FV(o,show,'z',lab('F','z'))});
    if (o.r){ const yr=S.y+46; s += line({x:105,y:yr},{x:S.x,y:yr},'var(--t-lijn)',1.5) + line({x:105,y:yr-5},{x:105,y:yr+5},'var(--t-lijn)',1.5) + line({x:S.x,y:yr-5},{x:S.x,y:yr+5},'var(--t-lijn)',1.5) + txt((105+S.x)/2-10,yr+14,`r = ${num(o.r)} m`,'var(--t-lijn)',13); s += txt(S.x+22,S.y+2,`m = ${o.m} kg`,'#2f5bd3',13,'start'); }
    s += txt(200,312,'middelpunt van de cirkel = de paal','var(--t-grijs)',12);
    if (show==='c') s += triC(S,mv(S,dir(90),58),Ts,{arc:true,n:{S:lab('F','s'),A:lab('F','z'),O:lab('F','mpz')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- 9. Geladen balletjes (Fel) ---------- */
function genLading(not){
  const v = pickVar(['Fel','alpha','Fs'], not);
  const a = rint(17,35), fz = rs(rint(5,40)/10*G), fe = fz*tan(a), fs = fz/cos(a); // krachten in mN
  const o = {v, a, showA:true, title:'Twee geladen balletjes (elektrische kracht)',
    intro:`Twee even zware balletjes met dezelfde soort lading hangen aan dunne draadjes aan hetzelfde punt. Ze stoten elkaar af en hangen stil. Elk draadje maakt een hoek α met de verticaal (de hoek tussen de draadjes is dus 2α). De elektrische kracht ${F('el')} werkt horizontaal.`};
  const s2 = `Het balletje hangt stil: ontbind ${Fs}. De verticale component is gelijk aan ${Fz}, de horizontale component is gelijk aan ${F('el')} (tegengesteld gericht).`;
  if (v==='Fel'){
    Object.assign(o,{given:[[Fz+' (per balletje)',fmt(fz)+' mN'],['α',a+'°']], ask:`Bereken de elektrische kracht ${F('el')} op één balletje, in mN.`, sym:F('el'), unit:'mN', ans:fe,
      steps:[s2,`α zit tussen draadje en verticaal: ${Fz} is aanliggend, ${F('el')} is overstaand. TOA: tan α = ${F('el')} / ${Fz}`,
        `${F('el')} = ${Fz} · tan α = ${fmt(fz)} · tan ${a}° = <b>${fmt(fe)} mN</b>`],
      errs:[e(fz*sin(a),`Je hebt sin gebruikt, maar ${Fz} is niet de schuine zijde. Aanliggend bekend, overstaand gevraagd → tan.`), e(fz/tan(a),MSG.multan), e(fe/1000,'Je antwoord staat in N. Gevraagd is mN: × 1000.'), e(fz*Math.tan(a),MSG.rad), e(fz*cos(a),'Je hebt cos gebruikt. Aanliggend bekend (F<sub>z</sub>), overstaand gevraagd (F<sub>el</sub>) → tan.')]});
  } else if (v==='alpha'){
    const fer = rs(fe), ans = atan(fer/fz); o.showA=false;
    Object.assign(o,{given:[[Fz+' (per balletje)',fmt(fz)+' mN'],[F('el'),fmt(fer)+' mN']], ask:'Bereken de hoek α tussen een draadje en de verticaal.', sym:'α', unit:'°', ans, isAngle:true,
      steps:[s2,`TOA: tan α = ${F('el')} / ${Fz} = ${fmt(fer)} / ${fmt(fz)} = ${fmt(fer/fz)}`, `α = tan⁻¹(${fmt(fer/fz)}) = <b>${fA(ans)}°</b>`],
      errs:[e(90-ans,MSG.compl), e(rad(ans),MSG.radA), e(atan(fer/(fz*1000)),'Let op de eenheden: zet F<sub>el</sub> en F<sub>z</sub> allebei in mN (of allebei in N).'), e(fer/fz<=1?asin(fer/fz):NaN,'Je hebt sin⁻¹ gebruikt, maar F<sub>z</sub> is geen schuine zijde. Twee rechthoekszijden → tan⁻¹.')]});
  } else {
    Object.assign(o,{given:[[Fz+' (per balletje)',fmt(fz)+' mN'],['α',a+'°']], ask:`Bereken de spankracht ${Fs} in één draadje, in mN.`, sym:Fs, unit:'mN', ans:fs,
      steps:[s2,`${Fs} is de schuine zijde, ${Fz} ligt tegen α aan. CAS: ${Fs} = ${Fz} / cos α = ${fmt(fz)} / cos ${a}° = <b>${fmt(fs)} mN</b>`,
        `${Fs} is altijd groter dan ${Fz}: de verticale component alleen is al even groot als ${Fz}.`],
      errs:[e(fz*cos(a),MSG.mul), e(fz/sin(a),'Je hebt sin gebruikt. F<sub>z</sub> (verticaal) ligt tegen α aan: cos.'), e(fs/1000,'Je antwoord staat in N. Gevraagd is mN: × 1000.'), e(fz/Math.cos(a),MSG.rad)]});
  }
  o.capC = '<b>Gespiegelde krachten.</b> Het balletje hangt stil. De verticale component van de spankracht is daarom de gespiegelde F<sub>z</sub> (even groot, omhoog). De horizontale component is de gespiegelde F<sub>el</sub>.<br>';
  o.hint = 'Precies hetzelfde als een blokje dat opzij getrokken wordt: de "trekkracht" is nu de elektrische kracht. Alle krachten staan hier in mN.';
  o.insight = `Met de wet van Coulomb (F<sub>el</sub> = f · q<sub>1</sub> · q<sub>2</sub> / r²) kun je uit deze hoek zelfs de lading van de balletjes bepalen.`;
  { const el = v==='alpha'? rs(fe) : fe;
    o.vals={z:[fz,'mN'],el:[el,'mN'],s:[Math.hypot(fz,el),'mN'],sx:[el,'mN'],sy:[fz,'mN']};
    o.known={Fel:['z'],alpha:['z','el'],Fs:['z']}[v]; o.ak={Fel:['el'],alpha:[],Fs:['s']}[v]; }
  o.draw = show => {
    const a = o.a, fe = fz*tan(a), fs = fz/cos(a);
    const P={x:165,y:40}, L=140, R=mv(P,dir(270+a),L), Lb=mv(P,dir(270-a),L);
    let s = ceiling(85,245,40) + line(P,{x:P.x,y:P.y+130},'var(--t-hulp)',1.5,'4 4') + line(P,R,'var(--t-touw)',1.5) + line(P,Lb,'var(--t-touw)',1.5);
    s += arc(P,70,270,270+a,'var(--hoek)',angLab(o),12);
    for (const B of [R,Lb]) s += `<circle cx="${B.x.toFixed(1)}" cy="${B.y.toFixed(1)}" r="11" fill="#ffd9a0" stroke="#b5651d" stroke-width="2"/>` + txt(B.x,B.y+1,'+','#b5651d',14);
    const k=62/fz, Ts=mv(R,dir(90+a),fs*k);
    if (show){
      const Y=mv(R,dir(90),62), X=mv(R,dir(180),fe*k);
      s += line(X,Ts,'var(--t-hulp)',1.5,'3 4') + line(Y,Ts,'var(--t-hulp)',1.5,'3 4');
      const c = show==='c';
      s += arrow(R,Y,C.comp,{dash:true,label:c ? lab('F','s,y')+' = '+lab('F','z') : FV(o,show,'sy',lab('F','s,y')),off:{x:c?62:48,y:34},ld:0}) + arrow(R,X,C.comp,{dash:true,label:c ? lab('F','s,x')+' = '+lab('F','el') : FV(o,show,'sx',lab('F','s,x')),off:{x:-52,y:32},ld:0});
    }
    s += arrow(R,Ts,C.s,{}) + txt(Ts.x+9,Ts.y-9,FV(o,show,'s',lab('F','s')),C.s,13,'start') + arrow(R,mv(R,dir(270),62),C.z,{label:FV(o,show,'z',lab('F','z'))});
    s += arrow(R,mv(R,dir(0),Math.max(22,fe*k)),C.el,{label:FV(o,show,'el',lab('F','el')),off:{x:24,y:0}});
    if (show==='c') s += triC(R,mv(R,dir(90),62),Ts,{arc:true,n:{S:lab('F','s'),A:lab('F','z'),O:lab('F','el')}});
    return svgWrap(s);
  };
  return o;
}

/* =====================================================================
   VERDIEPING 6V
   ===================================================================== */

/* ---------- V1. Lamp aan twee ongelijke touwen ---------- */
function genOngelijk(not){
  const v = pickVar(['F1','F2'], not);
  let a = rint(20,50), b = rint(20,50); while (Math.abs(a-b)<8) b = rint(20,50);
  const m = rint(4,30)/2, fz = m*G, s = sin(a+b);
  const f1 = fz*sin(b)/s, f2 = fz*sin(a)/s;
  const o = {v, a, b, showA:true, deep:true, title:'Lamp aan twee ongelijke touwen',
    intro:`Een lamp hangt stil aan twee touwen. Touw 1 maakt een hoek α met de verticaal, touw 2 een hoek β met de verticaal.`,
    given:[['m',num(m)+' kg'],['α',a+'°'],['β',b+'°']]};
  const st = [`${Fz} = m · g = ${num(m)} · 9,81 = ${fmt(fz)} N`,
    `Spiegel ${Fz}: de lamp hangt stil, dus ${F('1')} en ${F('2')} moeten samen een kracht ${F('z')}′ = ${fmt(fz)} N recht omhoog geven (parallellogram).`,
    `Ontbind beide spankrachten. Touw 1: horizontaal ${F('1')}·sin α, verticaal ${F('1')}·cos α. Touw 2: horizontaal ${F('2')}·sin β, verticaal ${F('2')}·cos β.`,
    `Horizontaal evenwicht: ${F('1')}·sin α = ${F('2')}·sin β &nbsp;→&nbsp; ${F('2')} = ${F('1')} · sin α / sin β = ${fmt(sin(a)/sin(b))} · ${F('1')}`,
    `Verticaal evenwicht: ${F('1')}·cos α + ${F('2')}·cos β = ${F('z')}′ = ${fmt(fz)} N`];
  if (v==='F1'){
    const k = cos(a) + sin(a)/sin(b)*cos(b);
    Object.assign(o,{ask:`Bereken de spankracht ${F('1')} in touw 1.`, sym:F('1'), unit:'N', ans:f1,
      steps: st.concat([`Vul ${F('2')} in: ${F('1')}·cos ${a}° + ${fmt(sin(a)/sin(b))}·${F('1')}·cos ${b}° = ${fmt(fz)} &nbsp;→&nbsp; ${F('1')} · ${fmt(k)} = ${fmt(fz)}`,
        `${F('1')} = ${fmt(fz)} / ${fmt(k)} = <b>${fmt(f1)} N</b> &nbsp;(controle: ${F('1')} = ${Fz}·sin β / sin(α+β))`]),
      errs:[e(f2,`Dat is de spankracht in touw 2. Het touw met de <b>kleinste</b> hoek met de verticaal (het steilste touw) draagt het meest.`), e(fz/(2*cos(a)),'Je hebt gerekend alsof de touwen symmetrisch hangen (elk de helft). Bij ongelijke hoeken klopt dat niet: stel twee evenwichtsvergelijkingen op.'), e(fz*sin(b)/Math.sin(a+b),MSG.rad), e(m*sin(b)/s,MSG.m), e(fz*cos(b)/s,'Je hebt sin en cos verwisseld. Met α en β gemeten vanaf de verticaal is de horizontale component F·sin en de verticale component F·cos.')]});
  } else {
    const k = sin(b)/sin(a)*cos(a) + cos(b);
    Object.assign(o,{ask:`Bereken de spankracht ${F('2')} in touw 2.`, sym:F('2'), unit:'N', ans:f2,
      steps: st.concat([`Schrijf ${F('1')} = ${F('2')} · sin β / sin α = ${fmt(sin(b)/sin(a))} · ${F('2')} en vul in: ${F('2')} · ${fmt(k)} = ${fmt(fz)}`,
        `${F('2')} = ${fmt(fz)} / ${fmt(k)} = <b>${fmt(f2)} N</b> &nbsp;(controle: ${F('2')} = ${Fz}·sin α / sin(α+β))`]),
      errs:[e(f1,`Dat is de spankracht in touw 1. Het touw met de <b>kleinste</b> hoek met de verticaal draagt het meest.`), e(fz/(2*cos(b)),'Je hebt gerekend alsof de touwen symmetrisch hangen (elk de helft). Bij ongelijke hoeken klopt dat niet: stel twee evenwichtsvergelijkingen op.'), e(fz*sin(a)/Math.sin(a+b),MSG.rad), e(m*sin(a)/s,MSG.m), e(fz*cos(a)/s,'Je hebt sin en cos verwisseld. Met α en β gemeten vanaf de verticaal is de horizontale component F·sin en de verticale component F·cos.')]});
  }
  o.capC = '<b>Gespiegelde zwaartekracht.</b> De lamp hangt stil, dus F<sub>1</sub> en F<sub>2</sub> zijn samen even groot als F<sub>z</sub>, maar omhoog: F<sub>z</sub>′. Met het parallellogram zie je dat. De stippellijn in het midden is de verticaal: aan de ene kant zit α, aan de andere kant β.<br>';
  o.hint = 'Spiegel F<sub>z</sub>. Twee onbekenden, dus twee vergelijkingen: horizontaal evenwicht (de horizontale componenten zijn gelijk) en verticaal evenwicht (de verticale componenten samen = F<sub>z</sub>).';
  o.insight = 'Het steilste touw (kleinste hoek met de verticaal) draagt altijd het grootste deel van F<sub>z</sub>.';
  o.vals={z:[fz,'N'],F1:[f1,'N'],F2:[f2,'N']}; o.known=[]; o.ak=[v];
  o.draw = show => {
    const top=36, H=135, lamp={x:200,y:top+H};
    const A1={x:200-H*tan(a),y:top}, A2={x:200+H*tan(b),y:top};
    let s = ceiling(15,385,top) + line(A1,lamp,'var(--t-touw)',2) + line(A2,lamp,'var(--t-touw)',2);
    s += line(A1,{x:A1.x,y:A1.y+75},'var(--t-hulp)',1.5,'4 4') + line(A2,{x:A2.x,y:A2.y+75},'var(--t-hulp)',1.5,'4 4');
    s += arc(A1,48,270,270+a,'var(--hoek)',`α = ${a}°`,12,a>42?'in':'out1') + arc(A2,48,270-b,270,'var(--hoek)',`β = ${b}°`,12,b>42?'in':'out2');
    s += `<path d="M 184 ${lamp.y+4} L 216 ${lamp.y+4} L 208 ${lamp.y-10} L 192 ${lamp.y-10} Z" fill="var(--t-lijn)"/><circle cx="200" cy="${lamp.y+10}" r="7" fill="#ffd34d" stroke="#c9a200"/>`;
    const k=125/fz, T1=mv(lamp,dir(90+a),f1*k), T2=mv(lamp,dir(90-b),f2*k);
    if (show){
      // verticale stippellijn door de knoop: scheidt de hoeken α en β
      s += line(lamp,{x:lamp.x,y:top},'var(--t-hulp)',1.5,'4 4');
      s += mirZ(lamp,125,T1,T2,o,show);
      s += line(T1,{x:lamp.x,y:T1.y},'var(--t-hulp)',1.5,'3 4');   // splitst de driehoek in twee rechthoekige driehoeken
      s += arc(lamp,22,90,90+a,'var(--hoek)','α',12,'in') + arc(lamp,30,90-b,90,'var(--hoek)','β',12,'in');
      s += txt(200,312,`${lab('F','1')} en ${lab('F','2')} samen = gespiegelde ${lab('F','z')}`,C.z,12);
    }
    s += arrow(lamp,T1,C.s,{}) + arrow(lamp,T2,C.s,{});
    { const M1=mv(lamp,dir(90+a),f1*k*0.4), M2=mv(lamp,dir(90-b),f2*k*0.4);
      s += txt(M1.x-cos(a)*16,M1.y+sin(a)*16,FV(o,show,'F1',lab('F','1')),C.s,13,'end') + txt(M2.x+cos(b)*16,M2.y+sin(b)*16,FV(o,show,'F2',lab('F','2')),C.s,13,'start'); }
    s += arrow({x:200,y:lamp.y+12},{x:200,y:lamp.y+100},C.z,{}) + txt(208,lamp.y+96,FV(o,show,'z',lab('F','z')),C.z,13,'start');
    if (show==='c') s += triC(lamp,{x:lamp.x,y:T1.y},T1,{n:{S:lab('F','1'),A:lab('F','1,y'),O:lab('F','1,x')}}) + triC(lamp,{x:lamp.x,y:T2.y},T2,{sym:'β',n:{S:lab('F','2'),A:lab('F','2,y'),O:lab('F','2,x')}});
    return svgWrap(s);
  };
  return o;
}

/* ---------- V1b. Verkeerslicht aan een kabel (hoek uit afstanden) ---------- */
function genKabel(not){
  const v = pickVar(['Fs','Fh','h'], not);
  const m = rint(15,40), Lw = pick([6,8,10,12]), half = Lw/2, fz = m*G;
  const h0 = Math.round(half*tan(rint(17,28))*20)/20, a = atan(h0/half);   // onder 17° zijn sin en tan niet te onderscheiden
  const fs = fz/(2*sin(a));
  const o = {v, a, deep:true, showA:false, title:'Verkeerslicht aan een kabel',
    intro:`Een verkeerslicht hangt precies in het midden van een kabel die gespannen is tussen twee palen. De palen staan ${Lw} m uit elkaar. Door het verkeerslicht zakt de kabel in het midden een stuk door.`};
  const st1 = `${Fz} = m · g = ${m} · 9,81 = ${fmt(fz)} N`;
  const stHalf = `De twee helften van de kabel trekken even hard en dragen samen het verkeerslicht: ${F('s,y')} = ½ · ${Fz} = ${fmt(fz/2)} N per helft.`;
  const stA = hh => [`Bepaal eerst de hoek α tussen kabel en horizontaal uit de afstanden. Het verkeerslicht hangt in het midden, dus horizontaal is het ½L = ${num(half)} m tot de paal (aanliggend). De doorzakking h = ${num(hh)} m is overstaand.`,
    `TOA: tan α = h / (½L) = ${num(hh)} / ${num(half)} = ${fmt(hh/half)} &nbsp;→&nbsp; α = tan⁻¹(${fmt(hh/half)}) = ${fA(atan(hh/half))}°`];
  const aL = atan(h0/Lw);  // fout: hele afstand genomen
  if (v==='Fs'){
    Object.assign(o,{given:[['m',m+' kg'],['L (tussen de palen)',Lw+' m'],['h (doorzakking)',num(h0)+' m']], ask:`Bereken de spankracht ${Fs} in de kabel.`, sym:Fs, unit:'N', ans:fs,
      steps: stA(h0).concat([st1, stHalf, `${F('s,y')} ligt tegenover α, ${Fs} is de schuine zijde. SOS: sin α = ${F('s,y')} / ${Fs} &nbsp;→&nbsp; ${Fs} = ${F('s,y')} / sin α = ${fmt(fz/2)} / sin ${fA(a)}° = <b>${fmt(fs)} N</b>`,
        `Elke helft draagt maar de helft, en toch is de spankracht groter dan ${Fz}. Dat komt door de kleine hoek.`]),
      errs:[e(fz/(2*sin(aL)),'Je hebt bij de hoek de hele afstand tussen de palen genomen. Het verkeerslicht hangt in het midden: gebruik ½L.'), e(fz/sin(a),'Je bent vergeten dat er twee helften kabel zijn die elk de helft dragen.'),
        e(fz/(2*tan(a)),`Je hebt tan gebruikt; dat geeft de horizontale component ${F('s,x')}. ${Fs} is de schuine zijde: sin.`), e(fz/(2*cos(a)),'Je hebt cos gebruikt. α zit tussen de kabel en de horizontaal, dus de verticale component ligt tegenover α: sin.'),
        e(m/(2*sin(a)),MSG.m), e(fz/(2*Math.sin(a)),MSG.rad), e(fz/2*sin(a),MSG.mul)]});
  } else if (v==='Fh'){
    const ans = fz/(2*tan(a));
    Object.assign(o,{given:[['m',m+' kg'],['L (tussen de palen)',Lw+' m'],['h (doorzakking)',num(h0)+' m']], ask:`Met welke horizontale kracht ${F('s,x')} trekt de kabel aan elke paal?`, sym:F('s,x'), unit:'N', ans,
      steps: stA(h0).concat([st1, stHalf, `${F('s,y')} is overstaand en ${F('s,x')} aanliggend t.o.v. α. TOA: tan α = ${F('s,y')} / ${F('s,x')} &nbsp;→&nbsp; ${F('s,x')} = ${F('s,y')} / tan α = ${fmt(fz/2)} / tan ${fA(a)}° = <b>${fmt(ans)} N</b>`]),
      errs:[e(fz/(2*tan(aL)),'Je hebt bij de hoek de hele afstand tussen de palen genomen. Het verkeerslicht hangt in het midden: gebruik ½L.'), e(fz/(2*sin(a)),`Dat is de hele spankracht ${Fs}. Gevraagd is alleen de horizontale component.`),
        e(fz/tan(a),'Je bent vergeten dat elke helft van de kabel maar de helft van F<sub>z</sub> draagt.'), e(fz/2*tan(a),MSG.multan), e(fz/(2*Math.tan(a)),MSG.rad), e(m/(2*tan(a)),MSG.m)]});
  } else {
    const fsr = rs(fs), ar = asin(fz/(2*fsr)), ans = half*tan(ar);
    Object.assign(o,{given:[['m',m+' kg'],['L (tussen de palen)',Lw+' m'],[Fs+' (maximaal)',fmt(fsr)+' N']], ask:'De kabel mag maximaal deze spankracht krijgen. Hoe ver zakt de kabel dan in het midden door (h)?', sym:'h', unit:'m', ans,
      steps:[st1, stHalf, `Nu andersom: eerst de hoek uit de krachten. SOS: sin α = ${F('s,y')} / ${Fs} = ${fmt(fz/2)} / ${fmt(fsr)} = ${fmt(fz/(2*fsr))} &nbsp;→&nbsp; α = ${fA(ar)}°`,
        `Dan de afstand: tan α = h / (½L) &nbsp;→&nbsp; h = ½L · tan α = ${num(half)} · tan ${fA(ar)}° = <b>${fmt(ans)} m</b>`],
      errs:[e(Lw*tan(ar),'Je hebt de hele afstand tussen de palen genomen. Het verkeerslicht hangt in het midden: h = ½L · tan α.'), e(half*sin(ar),'Je hebt sin gebruikt. h en ½L zijn allebei rechthoekszijden: tan α = h / (½L).'),
        e(half*tan(asin(Math.min(1,fz/fsr))),'Je bent vergeten dat elke helft van de kabel maar de helft van F<sub>z</sub> draagt.'), e(half/tan(ar),MSG.multan), e(half*Math.tan(ar),MSG.rad)]});
  }
  o.vals = {z:[fz,'N'], s:[v==='h'?rs(fs):fs,'N'], sx:[fz/(2*tan(a)),'N'], sy:[fz/2,'N']};
  o.known = {Fs:[], Fh:[], h:['s']}[v]; o.ak = {Fs:['s'], Fh:['sx'], h:[]}[v];
  o.hint = 'Twee stappen. De afstanden geven de hoek: tan α = h / (½L). De krachten: elke helft van de kabel draagt ½·F<sub>z</sub>, en die verticale component ligt tegenover α.';
  o.insight = 'Hoe strakker je de kabel spant (kleine h), hoe groter de spankracht. Daarom zakt een kabel met een verkeerslicht altijd een beetje door.';
  o.draw = show => {
    const ad = a, top=80, mid={x:200,y:top+170*tan(ad)};
    let s = `<rect x="22" y="${top-12}" width="10" height="200" fill="var(--t-grijs)"/><rect x="368" y="${top-12}" width="10" height="200" fill="var(--t-grijs)"/>`;
    s += line({x:30,y:top},mid,'var(--t-lijn)',2) + line(mid,{x:370,y:top},'var(--t-lijn)',2);
    // maatlijnen
    s += line({x:30,y:42},{x:370,y:42},'var(--t-lijn)',1.2) + line({x:30,y:36},{x:30,y:48},'var(--t-lijn)',1.2) + line({x:370,y:36},{x:370,y:48},'var(--t-lijn)',1.2) + txt(200,30,`L = ${Lw} m`,'var(--t-lijn)',13);
    s += line({x:30,y:top},{x:370,y:top},'var(--t-hulp)',1.2,'4 4');
    const hx = mid.x-128; s += line({x:hx,y:top},{x:hx,y:mid.y},'var(--t-lijn)',1.2) + line({x:hx-5,y:top},{x:hx+5,y:top},'var(--t-lijn)',1.2) + line({x:hx-5,y:mid.y},{x:hx+5,y:mid.y},'var(--t-lijn)',1.2);
    s += txt(hx-7,top+(mid.y-top)*0.8, v==='h' ? 'h = ?' : `h = ${num(h0)} m`,'var(--t-lijn)',13,'end');
    s += line({x:hx-5,y:mid.y},{x:mid.x+130,y:mid.y},'var(--t-hulp)',1.2,'4 4') + arc(mid,44,180-ad,180,'var(--hoek)','α',12);
    s += `<rect x="${mid.x-7}" y="${mid.y+4}" width="14" height="32" rx="3" fill="var(--t-kast)"/><circle cx="${mid.x}" cy="${mid.y+11}" r="3.5" fill="#e33"/><circle cx="${mid.x}" cy="${mid.y+20}" r="3.5" fill="#fb3"/><circle cx="${mid.x}" cy="${mid.y+29}" r="3.5" fill="#3c3"/>`;
    const kz=60, lf=Math.min(95, kz/(2*sin(ad))), Tr=mv(mid,dir(ad),lf), Tl=mv(mid,dir(180-ad),lf), X=mv(mid,dir(0),lf*cos(ad));
    const Yk=mv(mid,dir(90),lf*sin(ad));
    if (show) s += line(X,Tr,'var(--t-hulp)',1.5,'3 4') + line(Yk,Tr,'var(--t-hulp)',1.5,'3 4');
    if (show || v==='Fh') s += arrow(mid,X,C.comp,{dash:true}) + txt((mid.x+X.x)/2+14,mid.y+16,FV(o,show,'sx',lab('F','s,x')),C.comp,13,'start');
    if (show) s += arrow(mid,Yk,C.comp,{dash:true}) + txt(mid.x+6,Yk.y-8, show==='c' ? lab('F','s,y')+' = ½·'+lab('F','z') : FV(o,show,'sy',lab('F','s,y')),C.comp,13,'start');
    s += arrow(mid,Tr,C.s,{}) + arrow(mid,Tl,C.s,{}) + txt(Tr.x+4,Tr.y+15,FV(o,show,'s',lab('F','s')),C.s,13,'start');
    s += arrow({x:mid.x,y:mid.y+36},{x:mid.x,y:mid.y+36+kz},C.z,{}) + txt(mid.x+8,mid.y+36+kz-6,FV(o,show,'z',lab('F','z')),C.z,13,'start');
    if (show==='c') s += triC(mid,X,Tr,{n:{S:lab('F','s'),A:lab('F','s,x'),O:lab('F','s,y')}});
    return svgWrap(s,276);
  };
  return o;
}

/* ---------- V1c. Krat een helling op trekken (hoek uit afstanden, twee keer ontbinden) ---------- */
function genHelTrek(not){
  const v = pickVar(['Ft','Ftb','Fn'], not);
  const m = rint(20,80), fz = m*G, b0 = rint(16,35);   // b0 = hoek voor het genereren
  const useB = v==='Ftb';
  let l, hh, bb, a;
  if (useB){ bb = rint(30,80)/10; hh = Math.round(bb*tan(b0)*10)/10; a = atan(hh/bb); }
  else { l = rint(30,80)/10; hh = Math.round(l*sin(b0)*10)/10; a = asin(hh/l); }
  const be = rint(15,35);
  const zpar = fz*sin(a), zperp = fz*cos(a), ft = zpar/cos(be), tperp = ft*sin(be), fn = zperp - tperp;
  const o = {v, a, be, deep:true, showA:false, title:'Krat de helling op trekken',
    intro:`Een krat wordt met een touw met constante snelheid een helling op getrokken. Het touw maakt een hoek β met de helling. De wrijving is te verwaarlozen. De x-as kiezen we langs de helling, de y-as loodrecht erop.`};
  const stA = useB ? [`Bereken eerst de hellingshoek uit de afstanden. De hoogte h is overstaand en de horizontale afstand b is aanliggend: TOA: tan α = h / b = ${num(hh)} / ${num(bb)} = ${fmt(hh/bb)} &nbsp;→&nbsp; α = ${fA(a)}°`]
                   : [`Bereken eerst de hellingshoek uit de afstanden. De lengte van de helling l is de schuine zijde en de hoogte h is overstaand: SOS: sin α = h / l = ${num(hh)} / ${num(l)} = ${fmt(hh/l)} &nbsp;→&nbsp; α = ${fA(a)}°`];
  const st = stA.concat([`${Fz} = m · g = ${m} · 9,81 = ${fmt(fz)} N`,
    `Ontbind ${Fz} langs de helling: ${F('z,x')} = ${Fz} · sin α = ${fmt(fz)} · sin ${fA(a)}° = ${fmt(zpar)} N`,
    `Ontbind ook ${F('trek')}. β zit tussen het touw en de helling, dus ${F('trek,x')} = ${F('trek')} · cos β ligt langs de helling en ${F('trek,y')} = ${F('trek')} · sin β staat er loodrecht op.`,
    `Constante snelheid en geen wrijving: langs de helling is ${Fres} = 0, dus ${F('trek,x')} = ${F('z,x')} &nbsp;→&nbsp; ${F('trek')} · cos β = ${fmt(zpar)} N &nbsp;→&nbsp; ${F('trek')} = ${fmt(zpar)} / cos ${be}° = ${fmt(ft)} N`]);
  const given = useB ? [['m',m+' kg'],['b (horizontaal)',num(bb)+' m'],['h (hoogte)',num(hh)+' m'],['β',be+'°']] : [['m',m+' kg'],['l (lengte helling)',num(l)+' m'],['h (hoogte)',num(hh)+' m'],['β',be+'°']];
  const aWrong = useB ? asin(Math.min(1,hh/bb)) : atan(hh/l);
  const angMsg = useB ? 'Je hebt de hellingshoek met sin⁻¹ berekend. h en b zijn de twee rechthoekszijden: tan α = h / b.' : 'Je hebt de hellingshoek met tan⁻¹ berekend. De lengte van de helling is de schuine zijde: sin α = h / l.';
  if (v==='Ft' || v==='Ftb'){
    Object.assign(o,{given, ask:`Bereken de trekkracht ${F('trek')} in het touw.`, sym:F('trek'), unit:'N', ans:ft, steps: st.concat([`<b>${F('trek')} = ${fmt(ft)} N</b>`]),
      errs:[e(fz*sin(aWrong)/cos(be),angMsg), e(zpar,`Dat is ${F('z,x')}. Het touw trekt schuin, dus alleen ${F('trek')} · cos β werkt langs de helling: ${F('trek')} moet groter zijn.`),
        e(zpar/sin(be),'Je hebt sin β gebruikt. β zit tussen het touw en de helling, dus de component langs de helling ligt tegen β aan: cos β.'), e(zpar*cos(be),MSG.mul),
        e(fz*cos(a)/cos(be),`Je hebt ${F('z,y')} (cos α) genomen in plaats van ${F('z,x')} (sin α).`), e(m*sin(a)/cos(be),MSG.m), e(fz*Math.sin(a)/Math.cos(be),MSG.rad)]});
  } else {
    Object.assign(o,{given, ask:`Bereken de normaalkracht ${Fn} op het krat.`, sym:Fn, unit:'N', ans:fn,
      steps: st.concat([`Loodrecht op de helling beweegt het krat niet: ${Fn} + ${F('trek,y')} = ${F('z,y')}`,
        `${F('z,y')} = ${Fz} · cos α = ${fmt(zperp)} N en ${F('trek,y')} = ${F('trek')} · sin β = ${fmt(ft)} · sin ${be}° = ${fmt(tperp)} N`,
        `${Fn} = ${fmt(zperp)} − ${fmt(tperp)} = <b>${fmt(fn)} N</b>`, `Het touw tilt het krat een beetje op, daardoor is ${Fn} kleiner dan ${F('z,y')}.`]),
      errs:[e(zperp,`Je bent vergeten dat het touw het krat een beetje optilt: trek ${F('trek,y')} = ${F('trek')} · sin β af van ${F('z,y')}.`), e(zperp+tperp,`Je hebt ${F('trek,y')} opgeteld. Het touw trekt van de helling af, dus de helling hoeft minder hard terug te duwen: aftrekken.`),
        e(zperp-ft*cos(be),`Je hebt ${F('trek')} · cos β afgetrokken; dat is de component langs de helling. Loodrecht op de helling is het ${F('trek')} · sin β.`), e(fz,'Op een helling is de normaalkracht kleiner dan F<sub>z</sub>: alleen de componenten loodrecht op de helling tellen.'),
        e(fz*cos(aWrong) - fz*sin(aWrong)/cos(be)*sin(be),angMsg), e(fz*Math.cos(a)-fz*Math.sin(a)/Math.cos(be)*Math.sin(be),MSG.rad)]});
  }
  o.vals = {z:[fz,'N'], t:[ft,'N'], n:[fn,'N'], zpar:[zpar,'N'], zperp:[zperp,'N'], tpar:[ft*cos(be),'N'], tperp:[tperp,'N']};
  o.known = []; o.ak = {Ft:['t'], Ftb:['t'], Fn:['n']}[v];
  o.hint = 'Drie stappen. (1) De hellingshoek uit de afstanden. (2) Ontbind F<sub>z</sub> langs de helling: F<sub>z</sub> · sin α. (3) Ontbind de trekkracht: langs de helling F<sub>trek</sub> · cos β. Die twee zijn even groot.';
  o.insight = 'Hoe schuiner je trekt (grotere β), hoe groter de trekkracht moet zijn. Maar je tilt het krat dan ook een beetje op, waardoor de normaalkracht kleiner wordt. Met wrijving kan een kleine hoek β daardoor juist voordelig zijn.';
  o.draw = show => {
    const w = Math.min(290, 205/tan(a)), A={x:30,y:305}, B={x:30+w,y:305}, T={x:30+w,y:305-w*tan(a)};
    let s = `<polygon points="${A.x},${A.y} ${B.x},${B.y} ${T.x.toFixed(1)},${T.y.toFixed(1)}" fill="var(--t-grond)" stroke="var(--t-grondrand)" stroke-width="2"/>`;
    s += arc(A,45,0,a,'var(--hoek)','α',12,'in');
    // maten
    if (useB) s += txt(A.x+38, B.y+16, `b = ${num(bb)} m`, "var(--t-lijn)", 13);
    else { const M=mv(A,dir(a),Math.hypot(T.x-A.x,T.y-A.y)*0.3), nn=dir(a+90); s += txt(M.x+nn.x*16, M.y+nn.y*16, `l = ${num(l)} m`, 'var(--t-lijn)', 13); }
    s += txt(B.x+6,(B.y+T.y)/2, `h = ${num(hh)} m`, 'var(--t-lijn)', 13, 'start');
    const sl = w/cos(a), Pc = mv(A,dir(a),sl*0.6), Cc = mv(Pc,dir(a+90),17);
    s += `<g transform="translate(${Cc.x.toFixed(1)} ${Cc.y.toFixed(1)}) rotate(${-a})"><rect x="-26" y="-17" width="52" height="34" rx="3" fill="#c9a26b" stroke="#7a5a2b" stroke-width="2"/></g>`;
    const k = 105/fz;
    // touw en hoek beta
    s += line(Cc, mv(Cc,dir(a+be),150), 'var(--t-touw)', 1.5) + line(Cc, mv(Cc,dir(a),95), 'var(--t-hulp)', 1.2, '4 4');
    s += arc(Cc,30,a,a+be,'var(--hoek)',`β = ${be}°`,12,'in');
    const Tt = mv(Cc,dir(a+be),ft*k), Tz = mv(Cc,dir(270),fz*k);
    const Tzp = mv(Cc,dir(180+a),zpar*k), Tzq = mv(Cc,dir(270+a),zperp*k), Ttp = mv(Cc,dir(a),ft*cos(be)*k), Ttq = mv(Cc,dir(a+90),tperp*k);
    if (show){
      s += line(Ttp,Tt,'var(--t-hulp)',1.5,'3 4');
      s += arrow(Cc,Ttp,C.comp,{dash:true}) + txt(Ttp.x+4,Ttp.y+16,FV(o,show,'tpar',lab('F','trek,x')),C.comp,13,'start');
      s += arrow(Cc,Tzp,C.comp,{dash:true}) + txt(Tzp.x-4,Tzp.y-13,FV(o,show,'zpar',lab('F','z,x')),C.comp,13,'end');
      s += line(Tzq,Tz,'var(--t-hulp)',1.5,'3 4') + line(Tzp,Tz,'var(--t-hulp)',1.5,'3 4') + arrow(Cc,Tzq,C.comp,{dash:true}) + txt(Tzq.x+cos(a)*10,Tzq.y-sin(a)*10+6,FV(o,show,'zperp',lab('F','z,y')),C.comp,13,'start');
      if (v==='Fn') s += arrow(Cc,Ttq,C.comp,{dash:true});
    }
    if (v==='Fn' || show===true) s += arrow(Cc, mv(Cc,dir(a+90),fn*k), C.n, {}) + txt(mv(Cc,dir(a+90),fn*k).x-8, mv(Cc,dir(a+90),fn*k).y-6, FV(o,show,'n',lab('F','n')), C.n, 13, 'end');
    s += arrow(Cc,Tt,C.t,{w:3.5}) + txt(Tt.x+6,Tt.y-10,FV(o,show,'t',lab('F','trek')),C.t,13,'start');
    s += arrow(Cc,Tz,C.z,{}) + txt(Tz.x-8,Tz.y+2,FV(o,show,'z',lab('F','z')),C.z,13,'end');
    if (show==='c'){
      triC(A,B,T,{noMark:true,title:'hellingdriehoek',n: useB ? {S:'', A:`b = ${num(bb)} m`, O:`h = ${num(hh)} m`} : {S:`l = ${num(l)} m`, A:'', O:`h = ${num(hh)} m`}});
      s += triC(Cc,Tzq,Tz,{title:'zwaartekracht ontbinden',n:{S:lab('F','z'),A:lab('F','z,y'),O:lab('F','z,x')}});
      s += triC(Cc,Ttp,Tt,{sym:'β',title:'trekkracht ontbinden',n:{S:lab('F','trek'),A:lab('F','trek,x'),O:lab('F','trek,y')}});
    }
    s += assen({x:52,y:62},a);
    return svgWrap(s,370);
  };
  return o;
}

/* ---------- V1d. Reclamebord aan een muur: stang en schuine kabel (hoek uit afstanden) ---------- */
function genMuur(not){
  const v = pickVar(['Fk','Fst','h'], not);
  const m = rint(5,40), fz = m*G, bb = rint(10,25)/10, a0 = rint(23,42);
  const hh = Math.round(bb*tan(a0)*20)/20, a = atan(hh/bb);
  const fk = fz/sin(a), fst = fz/tan(a);
  const o = {v, a, deep:true, showA:false, title:'Reclamebord aan een muur',
    intro:`Een reclamebord hangt aan het eind van een horizontale stang die uit de muur steekt. Een schuine kabel loopt van de muur naar het eind van de stang. De stang is ${num(bb)} m lang. De massa van de stang en de kabel is te verwaarlozen.`};
  const stA = hh2 => `Bereken eerst de hoek α tussen kabel en stang uit de afstanden. De hoogte h van het kabelpunt boven de stang is overstaand, de lengte b van de stang is aanliggend: TOA: tan α = h / b = ${num(hh2)} / ${num(bb)} = ${fmt(hh2/bb)} &nbsp;→&nbsp; α = ${fA(atan(hh2/bb))}°`;
  const st1 = `${Fz} = m · g = ${m} · 9,81 = ${fmt(fz)} N`;
  const st2 = `Op het eindpunt werken drie krachten: ${Fz} (omlaag), de kabelkracht ${F('k')} (schuin naar de muur toe) en de kracht van de stang ${F('st')} (horizontaal, van de muur af). Ontbind ${F('k')}: verticaal ${F('k,y')} = ${F('k')} · sin α, horizontaal ${F('k,x')} = ${F('k')} · cos α.`;
  const st3 = `Verticaal evenwicht: ${F('k,y')} = ${Fz} &nbsp;→&nbsp; ${F('k')} · sin α = ${fmt(fz)} N &nbsp;→&nbsp; ${F('k')} = ${fmt(fz)} / sin ${fA(a)}° = ${fmt(fk)} N`;
  const aW = asin(Math.min(1,hh/bb));
  if (v==='Fk'){
    Object.assign(o,{given:[['m (bord)',m+' kg'],['b (stang)',num(bb)+' m'],['h (kabelpunt boven de stang)',num(hh)+' m']], ask:`Bereken de kracht ${F('k')} in de kabel.`, sym:F('k'), unit:'N', ans:fk,
      steps:[stA(hh), st1, st2, st3.replace(`= ${fmt(fk)} N`,`= <b>${fmt(fk)} N</b>`)],
      errs:[e(fz/sin(aW),'Je hebt de hoek met sin⁻¹ berekend. h en b zijn allebei rechthoekszijden: tan α = h / b.'), e(fz/cos(a),'Je hebt cos gebruikt. De verticale component van de kabelkracht ligt tegenover α (α zit tussen kabel en stang): sin.'),
        e(fz*sin(a),MSG.mul), e(fz/tan(a),`Dat is de kracht in de stang (horizontaal). Gevraagd is de kabelkracht zelf: ${F('k')} = ${Fz} / sin α.`), e(m/sin(a),MSG.m), e(fz/Math.sin(a),MSG.rad)]});
  } else if (v==='Fst'){
    Object.assign(o,{given:[['m (bord)',m+' kg'],['b (stang)',num(bb)+' m'],['h (kabelpunt boven de stang)',num(hh)+' m']], ask:`Met welke kracht ${F('st')} duwt de stang tegen het eindpunt?`, sym:F('st'), unit:'N', ans:fst,
      steps:[stA(hh), st1, st2, st3, `Horizontaal evenwicht: ${F('st')} = ${F('k,x')} = ${F('k')} · cos α = ${fmt(fk)} · cos ${fA(a)}° = <b>${fmt(fst)} N</b> &nbsp;(of direct: ${F('st')} = ${Fz} / tan α)`],
      errs:[e(fz/tan(aW),'Je hebt de hoek met sin⁻¹ berekend. h en b zijn allebei rechthoekszijden: tan α = h / b.'), e(fk,`Dat is de kabelkracht. De stang levert alleen de horizontale component: ${F('k')} · cos α.`),
        e(fz*tan(a),MSG.multan), e(fz,'De stang draagt niets verticaal; die kracht is horizontaal en volgt uit de horizontale component van de kabelkracht.'), e(m/tan(a),MSG.m), e(fz/Math.tan(a),MSG.rad)]});
  } else {
    const fkr = rs(fk), ar = asin(fz/fkr), ans = bb*tan(ar);
    Object.assign(o,{given:[['m (bord)',m+' kg'],['b (stang)',num(bb)+' m'],[F('k')+' (maximaal)',fmt(fkr)+' N']], ask:'De kabel kan maximaal deze kracht hebben. Hoe hoog boven de stang moet de kabel minstens aan de muur vastzitten (h)?', sym:'h', unit:'m', ans,
      steps:[st1, st2, `Nu andersom: eerst de hoek uit de krachten. Verticaal: ${F('k')} · sin α = ${Fz} &nbsp;→&nbsp; sin α = ${fmt(fz)} / ${fmt(fkr)} = ${fmt(fz/fkr)} &nbsp;→&nbsp; α = ${fA(ar)}°`,
        `Dan de afstand: tan α = h / b &nbsp;→&nbsp; h = b · tan α = ${num(bb)} · tan ${fA(ar)}° = <b>${fmt(ans)} m</b>`, `Zit de kabel lager, dan wordt α kleiner en de kabelkracht groter dan toegestaan.`],
      errs:[e(bb*sin(ar),'Je hebt sin gebruikt voor de afstand. h en b zijn allebei rechthoekszijden: h = b · tan α.'), e(bb*tan(acos(Math.min(1,fz/fkr))),'Je hebt cos⁻¹ gebruikt. De verticale component (= F<sub>z</sub>) ligt tegenover α: sin α = F<sub>z</sub> / F<sub>k</sub>.'),
        e(bb/tan(ar),MSG.multan), e(bb*Math.tan(ar),MSG.rad)]});
  }
  o.vals = {z:[fz,'N'], k:[v==='h'?rs(fk):fk,'N'], st:[fst,'N'], kx:[fst,'N'], ky:[fz,'N']};
  o.known = {Fk:[], Fst:[], h:['k']}[v]; o.ak = {Fk:['k'], Fst:['st'], h:[]}[v];
  o.capC = '<b>Gespiegelde krachten.</b> Het eindpunt van de stang is in evenwicht. De verticale component van de kabelkracht is daarom de gespiegelde F<sub>z</sub> (even groot, omhoog). De horizontale component is de gespiegelde F<sub>st</sub>.<br>';
  o.hint = 'Eerst de hoek uit de afstanden: tan α = h / b. Dan het eindpunt: verticaal moet de kabel het bord dragen (F<sub>k</sub> · sin α = F<sub>z</sub>), horizontaal duwt de stang even hard terug als de kabel trekt (F<sub>st</sub> = F<sub>k</sub> · cos α).';
  o.insight = 'Hoe lager de kabel aan de muur zit, hoe kleiner α en hoe groter de krachten in kabel én stang. Daarom zie je bij zware borden de kabel vaak hoog aan de gevel.';
  o.draw = show => {
    const W={x:40,y:218}, bp=175, E={x:W.x+bp,y:W.y}, K={x:W.x,y:W.y-bp*tan(a)};
    let s = `<rect x="14" y="30" width="26" height="270" fill="var(--t-muur)"/>`;
    for (let y=34;y<300;y+=14) s += line({x:40,y},{x:30,y:y+10},'var(--t-grijs)',1.2);
    s += line({x:40,y:30},{x:40,y:300},'var(--t-lijn)',2);
    s += line(W,E,'var(--t-lijn)',6) + line(K,E,'var(--t-lijn)',2);
    s += `<rect x="${E.x-34}" y="${E.y+16}" width="68" height="36" rx="4" fill="var(--t-bord)" stroke="#3f8f8b" stroke-width="2"/>` + line({x:E.x-24,y:E.y},{x:E.x-24,y:E.y+16},'var(--t-lijn)',1.5) + line({x:E.x+24,y:E.y},{x:E.x+24,y:E.y+16},'var(--t-lijn)',1.5);
    // maten
    s += line({x:W.x,y:W.y+64},{x:E.x,y:W.y+64},'var(--t-lijn)',1.2) + line({x:W.x,y:W.y+58},{x:W.x,y:W.y+70},'var(--t-lijn)',1.2) + line({x:E.x,y:W.y+58},{x:E.x,y:W.y+70},'var(--t-lijn)',1.2) + txt((W.x+E.x)/2,W.y+78,`b = ${num(bb)} m`,'var(--t-lijn)',13);
    s += line({x:W.x+12,y:K.y},{x:W.x+12,y:W.y},'var(--t-lijn)',1.2) + line({x:W.x+6,y:K.y},{x:W.x+18,y:K.y},'var(--t-lijn)',1.2) + txt(W.x+18,(K.y+W.y)/2, v==='h' ? 'h = ?' : `h = ${num(hh)} m`,'var(--t-lijn)',13,'start');
    s += arc(E,30,180-a,180,'var(--hoek)','α',12,'in');
    const k = 60/fz, Tk = mv(E,dir(180-a),fk*k), Ts = mv(E,dir(0),fst*k), Tz = mv(E,dir(270),60);
    if (show){
      const X = mv(E,dir(180),fst*k), Y = mv(E,dir(90),fz*k);
      s += line(X,Tk,'var(--t-hulp)',1.5,'3 4') + line(Y,Tk,'var(--t-hulp)',1.5,'3 4');
      s += arrow(E,X,C.comp,{dash:true}) + txt(E.x-40,E.y+16,show==='c' ? lab('F','k,x')+' = '+lab('F','st') : FV(o,show,'kx',lab('F','k,x')),C.comp,13,'end');
      s += arrow(E,Y,C.comp,{dash:true}) + txt(E.x+4,Y.y-12,show==='c' ? lab('F','k,y')+' = '+lab('F','z') : FV(o,show,'ky',lab('F','k,y')),C.comp,13,'start');
    }
    { const M = mv(E,dir(180-a),fk*k*0.55); s += arrow(E,Tk,C.s,{w:3.5}) + (show ? txt((Tk.x+E.x)/2-4,Tk.y-13,FV(o,show,'k',lab('F','k')),C.s,13) : txt(M.x+sin(a)*12,M.y-cos(a)*12-4,FV(o,show,'k',lab('F','k')),C.s,13,'start')); }
    if (v==='Fst' || show===true || show==='c') s += arrow(E,Ts,C.t,{}) + txt(E.x+9,E.y-13,FV(o,show,'st',lab('F','st')),C.t,13,'start');
    s += arrow(E,Tz,C.z,{}) + txt(E.x-40,E.y+44,FV(o,show,'z',lab('F','z')),C.z,13,'end');
    if (show==='c'){
      triC(E,W,K,{noMark:true,title:'afstanden',n:{S:'kabel',A:`b = ${num(bb)} m`,O:`h = ${num(hh)} m`}});
      s += triC(E,mv(E,dir(180),fst*k),Tk,{title:'kabelkracht ontbinden',n:{S:lab('F','k'),A:lab('F','k,x'),O:lab('F','k,y')}});
    }
    return svgWrap(s);
  };
  return o;
}

/* =====================================================================
   OPGAVE KIEZEN
   ===================================================================== */
const SCEN = [
  {id:'loodrecht', name:'Twee loodrechte krachten', gen:genLoodrecht, lvl:1, mir:'xy'},
  {id:'ontbinden', name:'Kracht in een assenstelsel', gen:genOntbinden, lvl:1, mir:'xy'},
  {id:'lamp',      name:'Lamp aan twee touwen', gen:genLamp, lvl:2},
  {id:'sleep',     name:'Twee sleepboten',   gen:genSleep, lvl:2, mir:'xy'},
  {id:'opzij',     name:'Blokje opzij getrokken', gen:genOpzij, lvl:2},
  {id:'helling',   name:'Blok op een helling', gen:genHelling, lvl:2},
  {id:'slee',      name:'Slee trekken',      gen:genSlee, lvl:2},
  {id:'koord',     name:'Koorddanser',       gen:genKoord, lvl:2},
  {id:'zweef',     name:'Zweefmolen',        gen:genZweef, lvl:2},
  {id:'lading',    name:'Geladen balletjes', gen:genLading, lvl:2},
  {id:'ongelijk',  name:'Lamp aan ongelijke touwen', gen:genOngelijk, lvl:3},
  {id:'kabel',     name:'Verkeerslicht aan een kabel', gen:genKabel, lvl:3},
  {id:'heltrek',   name:'Krat de helling op trekken', gen:genHelTrek, lvl:3},
  {id:'muur',      name:'Reclamebord aan een muur', gen:genMuur, lvl:3},
];

// Goed als het antwoord minder dan 2% afwijkt, bij een hoek 1 graad.
function dichtbij(u, ref, o){
  if (!isFinite(ref) || !isFinite(u)) return false;
  return Math.abs(u-ref) <= (o.isAngle ? 1.0 : 0.02*Math.abs(ref)) + 1e-9;
}
// Een foutpatroon moet duidelijk naast het goede antwoord liggen. Rond 45 graden zijn sin en cos
// bijna gelijk, en bij een kleine hoek sin en tan: dan zou een foute methode goed gerekend worden.
const teDicht = (fout, o) => isFinite(fout) && Math.abs(fout-o.ans) <= (o.isAngle ? 2.5 : 0.045*Math.abs(o.ans));
const bruikbaar = o => isFinite(o.ans) && o.ans > 0
  && Object.values(o.vals).every(k => k[0] > 0)
  && !(o.vals.n && o.vals.z && o.vals.n[0] < 0.15*o.vals.z[0])   // de slee mag niet (bijna) loskomen
  && !o.errs.some(er => teDicht(er.v, o));

function maakOpgave(id, not, vast){
  const sc = SCEN.find(s => s.id === id);
  let o; for (let i=0; i<2000; i++){ o = sc.gen(not); if ((!vast || o.v === vast) && bruikbaar(o)) break; }
  const mir = sc.mir || 'x', teken = o.draw;
  o.id = id; o.lvl = sc.lvl;
  o.mx = mir.includes('x') && RNG() < 0.5;
  o.my = mir.includes('y') && RNG() < 0.5;
  o.draw = show => { MIR = {mx:o.mx, my:o.my}; TRI = []; try { return teken(show); } finally { MIR = null; } };
  return o;
}

/* =====================================================================
   INVOER EN BEOORDELING
   ===================================================================== */
const SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-'};
const EENHEID = {   // soort en factor naar de basiseenheid
  n:['kracht',1], kn:['kracht',1000], mn:['kracht',0.001], newton:['kracht',1], '°':['hoek',1], graden:['hoek',1], deg:['hoek',1],
  m:['afstand',1], cm:['afstand',0.01], dm:['afstand',0.1], mm:['afstand',0.001], km:['afstand',1000], 'm/s':['snelheid',1], 'km/h':['snelheid',1/3.6],
};
// Leest wat een leerling typt: 5000, 5e3, 5*10^3, 5·10³, 4,5·10⁻³, 10³, 5 000, ook met eenheid erachter.
// Geeft {v} in de gevraagde eenheid, {fout} met uitleg, of null als er geen getal staat.
function leesAntwoord(raw, unit){
  let s = String(raw == null ? '' : raw).trim().replace(/[−‐-―]/g,'-').replace(/\s+/g,'');
  if (!s) return null;
  s = s.replace(/^(?:[a-zα]{1,3}=)/i,'');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));
  s = s.replace(/\^\(([^)]*)\)/,'^$1').replace(/[·⋅×xX*]/g,'*').replace(/,/g,'.');
  let eh = null;
  s = s.replace(/(newton|graden|deg|km\/h|m\/s|[kmcd]?m|[km]?n|[°º])$/i, m => { eh = m.toLowerCase().replace('º','°'); return ''; });
  let m, v;
  if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:e([+-]?\d+))?$/i))) v = Number(m[1])*10**(m[2] ? +m[2] : 0);
  else if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\*10\^([+-]?\d+)$/))) v = Number(m[1])*10**(+m[2]);
  else if ((m = s.match(/^([+-]?)10\^([+-]?\d+)$/))) v = Number((m[1]||'')+'1')*10**(+m[2]);
  else return null;
  if (!isFinite(v)) return null;
  if (eh){
    const van = EENHEID[eh], naar = EENHEID[unit.toLowerCase()];
    if (van[0] !== naar[0]) return {fout:`Je hebt een andere eenheid ingevuld. Het antwoord moet in ${unit === '°' ? 'graden' : unit}.`};
    v = v*van[1]/naar[1];
  }
  return {v, duizend: /^[+-]?\d{1,3}\.\d{3}$/.test(s)};
}

const toonAntwoord = (x,o) => o.isAngle ? fA(x) : fmt(x);

// Eén poging nakijken. soort: 'goed', 'fout' of 'opnieuw' (telt niet als poging: typfout of verkeerde notatie).
function kijkNa(raw, o){
  const r = leesAntwoord(raw, o.unit);
  if (!r) return {soort:'opnieuw', msg:'Vul een getal in, bijvoorbeeld 12,5 of 3,2*10^3.'};
  if (r.fout) return {soort:'opnieuw', msg:r.fout};
  const u = r.v;
  if (dichtbij(u, o.ans, o)) return {soort:'goed', u};
  if (u < 0 && dichtbij(-u, o.ans, o)) return {soort:'opnieuw', msg:'Het getal klopt, maar er wordt een grootte gevraagd. Laat het minteken weg.'};
  if (r.duizend && dichtbij(1000*u, o.ans, o)) return {soort:'opnieuw', msg:'Een punt wordt gelezen als een komma. Typ duizendtallen zonder punt.'};
  // het foutpatroon dat het dichtst bij het gegeven antwoord ligt
  let best = null;
  for (const er of o.errs) if (dichtbij(u, er.v, o)){ const d = Math.abs(u-er.v); if (!best || d < best.d - 1e-9) best = {d, msg:er.msg}; }
  if (!best && !o.isAngle) for (const f of [1000, 0.001]) if (dichtbij(u*f, o.ans, o)) best = {msg:`Je cijfers kloppen, maar je zit een factor 1000 naast. Het antwoord moet in ${o.unit}.`};
  return {soort:'fout', u, diag: best && best.msg};
}

const KO = {zetToeval, G, SCEN, maakOpgave, dichtbij, teDicht, leesAntwoord, kijkNa, toonAntwoord, fmt, fA};
if (typeof module !== 'undefined' && module.exports) module.exports = KO; else root.KO = KO;
})(typeof window !== 'undefined' ? window : globalThis);
