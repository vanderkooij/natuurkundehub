/* ══════════════════════════════════════════════════════════════════════
   RAAKLIJN EN OPPERVLAKTE: rekenkern (geen DOM)

   Bewegingen, assen, opdrachten, getallen opmaken, significante cijfers,
   invoer van leerlingen lezen en de aflezing van de app.
   Bewegingen en opdrachten: Gijs Koetsenruijter. Opmaak van getallen,
   invoer en significantie aangepast voor NatuurkundeHub.

   In de browser: window.RO. In node (tests): require('../js/rekenen.js').
   ══════════════════════════════════════════════════════════════════════ */
(function (root) {
'use strict';

let RNG = Math.random;
function zetToeval(f) { RNG = f || Math.random; }
const rnd = (a, b) => a + RNG() * (b - a), pick = a => a[Math.floor(RNG() * a.length)];
const E = Math.exp, TAU = 2 * Math.PI, DEG = 180 / Math.PI, g9 = 9.81;

/* ---------- bewegingen ---------- */
const GEN = {
 xt: [
  () => { const a = pick([0.4,0.5,0.6,0.8,1,1.2,1.5,2]), x0 = pick([0,0,2,5,10]), v0 = pick([0,0,1,2]), T = pick([8,10,12]);
    return { name: 'Eenparig versnelde beweging', cmName: 'Karretje dat versnelt', T, f: t => x0 + v0*t + a*t*t/2, df: t => v0 + a*t }; },
  () => { const T = pick([8,10,12]), a = pick([0.5,0.8,1,1.2,1.5,2]), ts = T*rnd(1.05,1.4), v0 = a*ts, x0 = pick([0,0,5,10]);
    return { name: 'Eenparig vertraagde beweging', cmName: 'Karretje dat afremt', T, f: t => x0 + v0*t - a*t*t/2, df: t => v0 - a*t }; },
  () => { const P = pick([4,5,6,8]), T = Math.round(P*rnd(1.2,1.6)), A = pick([2,3,4,5,6,8]), C = pick([0, A + pick([1,2,4])]), ph = rnd(0,TAU), w = TAU/P;
    return { name: 'Harmonische trilling', cmName: 'Massa aan een veer', T, f: t => C + A*Math.sin(w*t+ph), df: t => A*w*Math.cos(w*t+ph) }; },
  () => { const T = pick([8,10,12]), tau = T/rnd(2,3.2), L = pick([20,30,40,50,60,80]);
    return { name: 'Afremmende beweging door wrijving', cmName: 'Karretje dat afremt door wrijving', T, f: t => L*(1-E(-t/tau)), df: t => L/tau*E(-t/tau) }; },
  () => { const T = pick([8,10,12]), tau = T/rnd(2.5,4), ve = pick([5,8,10,15,20]);
    return { name: 'Optrekken tot een constante eindsnelheid', T, f: t => ve*(t - tau*(1-E(-t/tau))), df: t => ve*(1-E(-t/tau)) }; },
  () => { const T = pick([40,60,80,100]), L = pick([400,600,800,1000,1200]);
    return { name: 'Trein tussen twee stations', T, f: t => { const u = t/T; return L*(3*u*u - 2*u*u*u); }, df: t => { const u = t/T; return L*(6*u - 6*u*u)/T; } }; },
  () => { const v0 = pick([8,10,12,15]), h0 = pick([0,1.5,2]), tl = (v0 + Math.sqrt(v0*v0 + 2*g9*h0))/g9, T = Math.floor(tl*5)/5;
    return { name: 'Bal recht omhoog gegooid (hoogte)', T, f: t => h0 + v0*t - g9*t*t/2, df: t => v0 - g9*t }; },
  () => { const P = pick([2,4,5]), T = Math.round(P*rnd(2,3)), A = pick([3,4,5,6]), C = pick([0, A+2]), tau = T/rnd(1.5,3), w = TAU/P, ph = rnd(0,TAU);
    return { name: 'Gedempte trilling', cmName: 'Gedempte trilling van een veer', T, f: t => C + A*E(-t/tau)*Math.sin(w*t+ph), df: t => A*E(-t/tau)*(w*Math.cos(w*t+ph) - Math.sin(w*t+ph)/tau) }; },
  () => { const T = pick([8,10,12,16,20]), xT = pick([50,80,100,150,200]), c = xT/T**1.5;
    return { name: 'Optrekken met constant vermogen (plaats)', T, f: t => c*t**1.5, df: t => 1.5*c*Math.sqrt(t) }; },
  () => { const T = pick([6,8,10,12]), tm = T*rnd(0.4,0.65), k = pick([0.5,1,1.5,2]), x0 = pick([0,0,2,5]), h = x0 + k*Math.max(tm, T-tm)**2;
    return { name: 'Bal die een helling op rolt en terugrolt', cmName: 'Karretje dat een helling op rolt en terugrolt', T, f: t => h - k*(t-tm)**2, df: t => -2*k*(t-tm) }; },
  () => { const T = pick([6,8,10,12]), tm = T*rnd(0.3,0.6), k = pick([0.5,1,1.5,2]), x0 = pick([0,2,5]);
    return { name: 'Karretje dat eerst terugrolt en daarna vooruit', cmName: 'Karretje dat eerst terugrolt en daarna vooruit', T, f: t => x0 + k*(t-tm)**2, df: t => 2*k*(t-tm) }; },
  () => { const T = pick([8,10,12]), t1 = T*rnd(0.2,0.35), t2 = T*rnd(0.5,0.7), X = pick([20,30,40,50,60]), x0 = pick([0,0,5,10]), g = t => t**3/3 - (t1+t2)*t*t/2 + t1*t2*t, c = X/g(T);
    return { name: 'Wandelaar die even terugloopt', cmName: 'Karretje dat even terugrolt', T, f: t => x0 + c*g(t), df: t => c*(t-t1)*(t-t2) }; }
 ],
 dec: [
  () => { const T = pick([8,10,12]), a = pick([0.5,0.8,1,1.2,1.5,2]), ts = T*rnd(1,1.3), v0 = a*ts, x0 = pick([0,0,5,10]);
    return { name: 'Eenparig vertraagde beweging', cmName: 'Karretje dat afremt', T, f: t => x0 + v0*t - a*t*t/2, df: t => v0 - a*t }; },
  () => { const T = pick([4,5,6,8]), a = pick([2,2.5,3,4,5]), v0 = a*T;
    return { name: 'Auto die remt tot stilstand', T, f: t => v0*t - a*t*t/2, df: t => v0 - a*t }; },
  () => { const T = pick([8,10,12]), tau = T/rnd(1.5,3), L = pick([20,30,40,50,60,80]);
    return { name: 'Afremmende beweging door wrijving', cmName: 'Karretje dat afremt door wrijving', T, f: t => L*(1-E(-t/tau)), df: t => L/tau*E(-t/tau) }; },
  () => { const T = pick([10,12,16,20]), v0 = pick([10,15,20,25]), tau = T/rnd(1,4);
    return { name: 'Uitrollen met luchtweerstand', cmName: 'Karretje dat uitrolt', T, f: t => v0*tau*Math.log(1+t/tau), df: t => v0/(1+t/tau) }; },
  () => { const v0 = pick([8,10,12,15]), h0 = pick([0,1.5,2]), tl = (v0 + Math.sqrt(v0*v0 + 2*g9*h0))/g9, T = Math.floor(tl*5)/5;
    return { name: 'Bal recht omhoog gegooid (hoogte)', T, f: t => h0 + v0*t - g9*t*t/2, df: t => v0 - g9*t }; }
 ],
 vt: [
  () => { const T = pick([8,10,12,16,20]), ve = pick([20,30,40,50,60]), tau = T/rnd(2.5,4);
    return { name: 'Vallen met luchtweerstand', kmh: 1, T, f: t => ve*(1-E(-t/tau)), df: t => ve/tau*E(-t/tau) }; },
  () => { const T = pick([8,10,12,16,20]), vT = pick([15,20,25,30,40]), c = vT/Math.sqrt(T);
    return { name: 'Optrekken met constant vermogen', kmh: 1, T, f: t => c*Math.sqrt(t), df: t => c/(2*Math.sqrt(t)) }; },
  () => { const P = pick([2,4,5,6,8]), T = Math.round(P*rnd(1.2,1.6)), A = pick([1,2,3,4,5]), ph = rnd(0,TAU), w = TAU/P, C = pick([0,0,A+pick([1,2])]);
    return { name: 'Harmonische trilling', T, f: t => C + A*Math.sin(w*t+ph), df: t => A*w*Math.cos(w*t+ph) }; },
  () => { const T = pick([6,8,10]), vT = pick([20,30,40,50]), v0 = pick([0,0,2,5]), k = (vT-v0)/(T*T);
    return { name: 'Beweging met toenemende versnelling', T, f: t => v0 + k*t*t, df: t => 2*k*t }; },
  () => { const T = pick([8,10,12,16,20]), v0 = pick([15,20,25,30]), tau = T/rnd(1.5,4);
    return { name: 'Uitrollen met luchtweerstand', kmh: 1, T, f: t => v0/(1+t/tau), df: t => -v0/(tau*(1+t/tau)**2) }; },
  () => { const T = pick([40,60,80,100,120]), vm = pick([15,20,25,30]);
    return { name: 'Trein tussen twee stations', kmh: 1, T, f: t => vm*Math.sin(Math.PI*t/T), df: t => vm*Math.PI/T*Math.cos(Math.PI*t/T) }; },
  () => { const vm = pick([9,9.5,10,10.5,11]), tau = pick([1,1.2,1.5,1.8]), T = pick([8,10]);
    return { name: 'Sprinter in de start', T, f: t => vm*(1-E(-t/tau)), df: t => vm/tau*E(-t/tau) }; },
  () => { const T = pick([10,12,16,20]), vm = pick([20,25,30,40]), tm = T*rnd(0.35,0.55), w = T*rnd(0.08,0.15);
    return { name: 'Optrekken met soepele start', kmh: 1, T, f: t => vm/(1+E(-(t-tm)/w)), df: t => { const e = E(-(t-tm)/w); return vm*e/(w*(1+e)**2); } }; },
  () => { const P = pick([2,4,5]), T = Math.round(P*rnd(2,3)), A = pick([2,3,4,5]), tau = T/rnd(1.5,3), w = TAU/P, ph = rnd(0,TAU);
    return { name: 'Gedempte trilling', T, f: t => A*E(-t/tau)*Math.sin(w*t+ph), df: t => A*E(-t/tau)*(w*Math.cos(w*t+ph) - Math.sin(w*t+ph)/tau) }; },
  () => { const T = pick([8,10,12,16,20]), tm = T*rnd(0.4,0.6), vm = pick([10,15,20,25,30]), k = vm/Math.max(tm,T-tm)**2*rnd(0.6,0.95);
    return { name: 'Optrekken en weer afremmen', kmh: 1, T, f: t => vm - k*(t-tm)**2, df: t => -2*k*(t-tm) }; },
  () => { const T = pick([8,10,12,16,20]), tm = T*rnd(0.35,0.6), vmin = pick([2,4,5,8]), vmax = pick([15,20,25,30]), k = (vmax-vmin)/Math.max(tm,T-tm)**2;
    return { name: 'Afremmen en weer optrekken', kmh: 1, T, f: t => vmin + k*(t-tm)**2, df: t => 2*k*(t-tm) }; },
  () => { const T = pick([10,12,16,20]), t1 = T*rnd(0.2,0.35), t2 = T*rnd(0.5,0.7), V = pick([10,15,20]), v0 = pick([5,8,10]), g = t => t**3/3 - (t1+t2)*t*t/2 + t1*t2*t, c = V/g(T);
    return { name: 'Auto die even inhoudt en weer optrekt', kmh: 1, T, f: t => v0 + c*g(t), df: t => c*(t-t1)*(t-t2) }; }
 ]
};

/* opdrachten met andere eenheden (extra uitdaging) */
const HARD = {
 xt: [
  () => { const T = pick([4,5,6,8]), L = pick([2,3,4,5,6]); return { name: 'Trein tussen twee stations', uy: 'km', ut: 'min', T, f: t => { const u = t/T; return L*(3*u*u - 2*u*u*u); }, df: t => { const u = t/T; return L*(6*u - 6*u*u)/T; } }; },
  () => { const T = pick([4,5,6]), L = pick([12,15,18,20,25]), tau = T/rnd(1.5,3); return { name: 'Wandelaar die steeds langzamer loopt', uy: 'km', ut: 'h', T, f: t => L*(1-E(-t/tau)), df: t => L/tau*E(-t/tau) }; },
  () => { const P = pick([2,4,5]), T = Math.round(P*rnd(1.2,1.6)), A = pick([2,3,4,5]), ph = rnd(0,TAU), w = TAU/P; return { name: 'Trillende luidsprekerconus', uy: 'mm', ut: 'ms', T, f: t => A*Math.sin(w*t+ph), df: t => A*w*Math.cos(w*t+ph) }; }
 ],
 dec: [
  () => { const T = pick([2,3,4]), L = pick([1,1.5,2,3]), v0 = 2*L/T; return { name: 'Trein die afremt voor een station', uy: 'km', ut: 'min', T, f: t => v0*t - v0*t*t/(2*T), df: t => v0 - v0*t/T }; },
  () => { const T = pick([4,5,6]), L = pick([12,15,18,20]), tau = T/rnd(1.5,3); return { name: 'Wandelaar die steeds langzamer loopt', uy: 'km', ut: 'h', T, f: t => L*(1-E(-t/tau)), df: t => L/tau*E(-t/tau) }; }
 ],
 vt: [
  () => { const T = pick([4,5,6,8]), vm = pick([60,80,100,120]); return { name: 'Trein tussen twee stations', uy: 'km/h', ut: 'min', T, f: t => vm*Math.sin(Math.PI*t/T), df: t => vm*Math.PI/T*Math.cos(Math.PI*t/T) }; },
  () => { const T = pick([40,50,60]), v0 = pick([10,12,15]); return { name: 'Hoofd dat door een airbag wordt afgeremd', uy: 'm/s', ut: 'ms', T, f: t => v0*(1-t/T)**2, df: t => -2*v0*(1-t/T)/T }; },
  () => { const T = pick([2,3,4]), vm = pick([70,80,90]), A = pick([15,20,25]), P = T/rnd(1,2), ph = rnd(0,TAU); return { name: 'Auto in wisselend verkeer', uy: 'km/h', ut: 'h', onlyAvg: 1, T, f: t => vm + A*Math.sin(TAU*t/P+ph), df: t => A*TAU/P*Math.cos(TAU*t/P+ph) }; },
  () => { const T = pick([20,30,40,60]), vm = pick([18,20,25]), A = pick([5,6,8]), P = T/rnd(1,2), ph = rnd(0,TAU); return { name: 'Fietser op een heuvelachtige route', uy: 'km/h', ut: 'min', onlyAvg: 1, T, f: t => vm + A*Math.sin(TAU*t/P+ph), df: t => A*TAU/P*Math.cos(TAU*t/P+ph) }; }
 ]
};

/* ---------- getallen ---------- */
function niceStep(range, div) { const raw = range/div, mag = 10**Math.floor(Math.log10(raw)); for (const m of [1,2,5,10]) if (m*mag >= raw - 1e-12) return +(m*mag).toPrecision(6); return 10*mag; }
// aantal decimalen van een stapgrootte (0,2 → 1)
function decs(x) { for (let d = 0; d < 6; d++) { const s = x*10**d; if (Math.abs(s - Math.round(s)) < 1e-6) return d; } return 6; }
// vast aantal decimalen, met komma en echt minteken
function fmt(v, d) { d = Math.max(0, d); if (Math.abs(v) < 0.5*10**-d) v = 0; return (v + Math.sign(v)*Math.max(Math.abs(v)*1e-12, 1e-14)).toFixed(d).replace('.', ',').replace('-', '−'); }
const SUP = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻','+':'⁺' };
const SUP_TERUG = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]));
const macht = e => '10' + String(e).split('').map(c => SUP[c]).join('');
// getal afgerond op n significante cijfers (als getal)
function roundSig(v, n) { if (!v || !isFinite(v)) return v; return +(v*(1 + 1e-12)).toPrecision(n); }
// tekst met precies n significante cijfers. Zouden nullen achteraan
// meetellen terwijl ze dat niet doen (1200 met 2 cijfers), dan met een tienmacht.
function fmtSig(v, n) {
 if (!isFinite(v)) return '?';
 if (v === 0) return n > 1 ? '0,' + '0'.repeat(n - 1) : '0';
 const r = roundSig(v, n), e = Math.floor(Math.log10(Math.abs(r)) + 1e-12), d = n - 1 - e;
 if (d >= 0) return fmt(r, d);
 return fmt(r/10**e, n - 1) + '·' + macht(e);
}
// aantal significante cijfers van een tekst zoals de tool of de leerling die schrijft
function sig(s) {
 const man = String(s).split(/·|\*|e|E|×/)[0].replace(/[−\-+\s]/g, '');
 const cijfers = man.replace(/[,.]/g, '').replace(/^0+/, '');
 return Math.max(cijfers.length, 1);
}
const num = s => parseFloat(String(s).replace('−', '-').replace(',', '.'));
const par = s => s.startsWith('−') ? '(' + s + ')' : s;
function vals(a0, a1, s) { const r = []; for (let k = Math.ceil(a0/s - 1e-7); k <= Math.floor(a1/s + 1e-7); k++) r.push(+(k*s).toFixed(8)); return r; }
function integ(f, a, b, n = 600) { const h = (b-a)/n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i*h)*(i % 2 ? 4 : 2); return s*h/3; }
const clampv = (v, a, b) => Math.max(a, Math.min(b, v));
// Tot op welke stap lees je af? Tot op de decimaal van de fijnste roosterlijnen:
// lopen die per 0,2 of 0,5, dan in tienden; per 2 of 5, dan in hele.
const leesStap = rooster => 10**Math.floor(Math.log10(rooster) + 1e-9);

/* ---------- invoer van leerlingen ----------
   Normaliseert zoals in WORKFLOW.md (Chromebooks): superscripttekens, echt
   minteken, spaties, komma, 5e3, 5*10^3, 5·10³ en een kale tienmacht 10³.
   Geeft { v, sig, plaats, toon } of null. plaats is de tienmacht van het
   laatste opgeschreven cijfer: 2 → 0, 2,0 → −1, 1,20·10³ → 1. */
function leesGetal(raw) {
 let s = String(raw == null ? '' : raw).trim();
 if (!s) return null;
 s = s.replace(/[−‐-―]/g, '-').replace(/\s+/g, '');
 s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '^' + [...m].map(c => SUP_TERUG[c]).join(''));
 s = s.replace(/\^\(([^)]*)\)/, '^$1').replace(/[·⋅×xX*]/g, '*').replace(/,/g, '.');
 let m, man, ex = 0;
 if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:[eE]([+-]?\d+))?$/))) { man = m[1]; ex = m[2] ? +m[2] : 0; }
 else if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\*10\^([+-]?\d+)$/))) { man = m[1]; ex = +m[2]; }
 else if ((m = s.match(/^([+-]?)10\^([+-]?\d+)$/))) { man = (m[1] || '') + '1'; ex = +m[2]; }
 else return null;
 const v = Number(man) * 10**ex;
 if (!isFinite(v)) return null;
 const kaal = man.replace(/^[+-]/, ''), dec = (kaal.split('.')[1] || '').length;
 const manToon = (man.startsWith('-') ? '−' : '') + kaal.replace(/\.$/, '').replace('.', ',');
 return { v, sig: sig(kaal), plaats: ex - dec, dec, toon: ex ? manToon + '·' + macht(ex) : manToon };
}

/* ---------- eenheden ---------- */
const LEN = { m: [1, ''], cm: [0.01, '1 cm = 0,01 m'], mm: [0.001, '1 mm = 0,001 m'], km: [1000, '1 km = 1000 m'], 'm/s': [1, ''], 'km/h': [1/3.6, 'km/h naar m/s: delen door 3,6'] };
const TIM = { s: [1, ''], ms: [0.001, '1 ms = 0,001 s'], min: [60, '1 min = 60 s'], h: [3600, '1 h = 3600 s'] };
function unitsFor(k, uy, ut = 's') {
 const [lf, lh] = LEN[uy], [tf, th] = TIM[ut], conv = lf !== 1 || tf !== 1;
 const nat = k === 'xt' ? `${uy}/${ut}` : (uy === 'm/s' && ut === 's' ? 'm/s²' : `(${uy})/${ut}`);
 return { uy, ut, nat, req: k === 'xt' ? 'm/s' : 'm/s²', fac: lf/tf, facT: lf*tf, lf, tf, conv, how: [lh, th].filter(Boolean).join('; ') };
}

/* ---------- opdrachten ---------- */
function axesFor(T, f, t0 = 0, hard = false) {
 const tM = niceStep(T, 10), t1 = t0 + Math.ceil(T/tM - 1e-9)*tM;
 let lo = Infinity, hi = -Infinity;
 for (let i = 0; i <= 300; i++) { const y = f(t0 + (t1-t0)*i/300); if (!isFinite(y)) continue; lo = Math.min(lo, y); hi = Math.max(hi, y); }
 if (!isFinite(lo)) return null;
 const free = hard && lo > 0 && lo > 0.25*hi;
 if (!free) { if (lo >= 0) lo = 0; if (hi <= 0) hi = 0; }
 const rg = hi - lo; if (!(rg > 0)) return null;
 const yM = niceStep(rg*1.1, 8);
 const y0 = lo < 0 || free ? Math.max(free ? 0 : -Infinity, Math.floor((lo - 0.04*rg)/yM)*yM) : 0;
 const y1 = hi > 0 ? Math.ceil((hi + 0.05*rg)/yM)*yM : 0;
 return { t0, t1, tM, yM, y0, y1 };
}
function makeRaak(hard) {
 for (let n = 0; n < 500; n++) {
  const k = pick(['xt', 'vt']); let g = pick(GEN[k])();
  let uy = k === 'xt' ? 'm' : 'm/s', ut = 's', C = 0, tOff = 0, name = g.name;
  if (hard) {
   if (RNG() < 0.5) { g = pick(HARD[k])(); if (g.onlyAvg) continue; uy = g.uy; ut = g.ut; name = g.name; }
   else if (k === 'xt') { if (!g.cmName) continue; uy = 'cm'; name = g.cmName; if (RNG() < 0.4) C = pick([20,50,100]); }
   else { if (!g.kmh) continue; uy = 'km/h'; }
   if (RNG() < 0.4) tOff = niceStep(g.T, 10)*pick([5,10,15,20]);
  }
  const f = t => g.f(t - tOff) + C, df = t => g.df(t - tOff), ax = axesFor(g.T, f, tOff, hard); if (!ax) continue;
  const R = ax.t1 - ax.t0, st = R <= 4 ? 0.2 : R <= 12 ? 0.5 : R <= 30 ? 1 : 5, c = [];
  for (let t = ax.t0 + Math.ceil(0.2*R/st)*st; t <= ax.t0 + 0.8*R + 1e-9; t += st) {
   const y = f(t), m = df(t), ang = Math.atan(Math.abs(m)*R/(ax.y1 - ax.y0)*0.6)*DEG, fr = (y - ax.y0)/(ax.y1 - ax.y0);
   if (ang >= 12 && ang <= 68 && fr > 0.1 && fr < 0.9) c.push(+t.toFixed(3));
  }
  if (c.length) return { mode: 'raak', k, name, f, df, ax, td: pick(c), U: unitsFor(k, uy, ut), hard };
 }
}
function makeStart(hard) {
 for (let n = 0; n < 400; n++) {
  const alt = hard && RNG() < 0.5, g = alt ? pick(HARD.dec)() : pick(GEN.dec)(); if (hard && !alt && !g.cmName) continue;
  const uy = alt ? g.uy : hard ? 'cm' : 'm', ut = alt ? g.ut : 's', name = alt ? g.name : hard ? g.cmName : g.name;
  const C = hard && !alt && RNG() < 0.4 ? pick([20,50,100]) : 0, f = t => g.f(t) + C, ax = axesFor(g.T, f, 0, hard); if (!ax) continue;
  const ang = Math.atan(Math.abs(g.df(0))*ax.t1/(ax.y1 - ax.y0)*0.6)*DEG;
  if (ang >= 15 && ang <= 72) return { mode: 'raak', k: 'xt', start: true, name, f, df: g.df, ax, td: 0, U: unitsFor('xt', uy, ut), hard };
 }
}
function makeTimmer(hard) {
 for (let n = 0; n < 600; n++) {
  const alt = hard && RNG() < 0.5, g = alt ? pick(HARD.vt)() : pick(GEN.vt)(); let uy = alt ? g.uy : 'm/s', ut = alt ? g.ut : 's', tOff = 0;
  if (hard) { if (!alt) { if (!g.kmh) continue; uy = 'km/h'; } if (RNG() < 0.4) tOff = niceStep(g.T, 10)*pick([5,10,15,20]); }
  const f = t => g.f(t - tOff), ax = axesFor(g.T, f, tOff, hard); if (!ax) continue;
  const R = ax.t1 - ax.t0, st = R/ax.tM >= 8 ? ax.tM : ax.tM/2, N = Math.round(R/st);
  const full = RNG() < 0.18, len = full ? N : Math.round(rnd(0.35, 0.75)*N), i0 = full ? 0 : Math.floor(RNG()*(N - len + 1));
  if (len < 2) continue;
  const ta = +(ax.t0 + i0*st).toFixed(6), tb = +(ax.t0 + (i0 + len)*st).toFixed(6), H = ax.y1 - ax.y0;
  let mn = Infinity, mx = -Infinity, dev = 0; const fa = f(ta), fb = f(tb);
  for (let i = 0; i <= 200; i++) { const t = ta + (tb-ta)*i/200, y = f(t); mn = Math.min(mn, y); mx = Math.max(mx, y); dev = Math.max(dev, Math.abs(y - (fa + (fb-fa)*(t-ta)/(tb-ta)))); }
  if (!(full ? mn >= -1e-9 : mn > 0 && mn - ax.y0 > 0.03*H) || dev < 0.07*H || !isFinite(mx)) continue;
  const dT = Math.max(1, decs(st));
  if (sig(fmt(tb - ta, dT)) < 2) continue; // Δt met één cijfer maakt het hele antwoord grof
  const vE = integ(f, ta, tb)/(tb - ta);
  return { mode: 'timmer', k: 'vt', full, name: g.name, f, ax, ta, tb, mn, mx, vE, dT, U: unitsFor('vt', uy, ut), hard };
 }
}
// soort: 'raak' of 'timmer'
function makeTask(soort, hard) {
 if (soort === 'timmer') return makeTimmer(hard);
 return RNG() < 0.3 ? makeStart(hard) : makeRaak(hard);
}

/* ---------- fijne roosterlijnen ----------
   M = stap van de dikke lijnen, s = pixels per eenheid. Kies de fijnste
   onderverdeling die nog minstens 5 px uit elkaar ligt. */
function subStep(M, s) { for (const n of [10, 5, 2]) if (M/n*s >= 5) return M/n; return M; }

/* ---------- aflezen raaklijn (punten van de app) ----------
   m = helling van de getekende lijn; tMin, yMin = fijnste roosterlijnen.
   Geeft twee goed afleesbare punten ver uit elkaar, met de decimalen
   waarop je afleest (dT, dY). */
function readings(T, m, tMin, yMin) {
 const a = T.ax, t0 = T.td, y0 = T.f(t0), L = t => y0 + m*(t - t0), flat = Math.abs(m) < 1e-12;
 let lo = a.t0, hi = a.t1;
 if (!flat) { const tA = t0 + (a.y0 - y0)/m, tB = t0 + (a.y1 - y0)/m; lo = Math.max(lo, Math.min(tA, tB)); hi = Math.min(hi, Math.max(tA, tB)); }
 const span = hi - lo; if (!(span > 0)) return null;
 const rt = leesStap(tMin), ry = leesStap(yMin), dT = decs(rt), dY = decs(ry), r2 = (v, r) => +(Math.round(v/r)*r).toFixed(8);
 // 1) snijpunten met de assen
 const ax = [];
 if (lo <= a.t0 + 1e-9) ax.push({ t: a.t0, y: r2(L(a.t0), ry) });
 if (!flat && a.y0 <= 0 && a.y1 >= 0) { const tz = t0 - y0/m; if (tz >= lo - 1e-9 && tz <= hi + 1e-9 && tz > a.t0 + 0.05*span) ax.push({ t: Math.min(r2(tz, rt), a.t1), y: 0 }); }
 // 2) ronde getallen op de tijdas (dikke roosterlijnen) en anders op de verticale as
 const rT = vals(lo, hi, a.tM).map(t => ({ t, y: r2(L(t), ry) }));
 const rY = flat ? [] : vals(Math.min(L(lo), L(hi)), Math.max(L(lo), L(hi)), a.yM).map(y => ({ t: r2(t0 + (y - y0)/m, rt), y })).filter(c => c.t >= a.t0 - 1e-9 && c.t <= a.t1 + 1e-9);
 let p1 = null, p2 = null;
 // Zo groot mogelijk bereik: de twee buitenste goed afleesbare punten (snijpunt met een as,
 // ronde t of ronde x/v). Bij gelijke t gaat een snijpunt met een as voor.
 const kand = [...ax, ...rT, ...rY].sort((u, v) => u.t - v.t);
 if (kand.length >= 2 && kand[kand.length-1].t - kand[0].t >= 0.4*span) { p1 = kand[0]; p2 = kand[kand.length-1]; }
 if (!p1) { // terugval: twee goed afleesbare roosterpunten
  const li = lo + 0.03*span, hj = hi - 0.03*span, cs = [];
  for (const t of vals(li, hj, tMin)) { const y = L(t), yr = r2(y, yMin); cs.push({ t, y: r2(yr, ry), r: Math.abs(y - yr)/yMin }); }
  const zone = 0.35*(hj - li), best = (ok, pen) => { let b = null, bs = Infinity; for (const c of cs) { if (!ok(c)) continue; const q = c.r + pen(c); if (q < bs) { bs = q; b = c; } } return b; };
  p1 = best(c => c.t <= li + zone, c => (c.t - li)/zone); p2 = best(c => c.t >= hj - zone, c => (hj - c.t)/zone);
 }
 if (!p1 || !p2 || p2.t - p1.t <= 0) return null;
 // Geeft dit paar een verschil met maar één significant cijfer, kies dan het verste paar
 // afleesbare punten waarbij Δy en Δt er allebei minstens twee hebben.
 const nVan = (A, B) => Math.min(sig(fmt(B.y - A.y, dY)), sig(fmt(B.t - A.t, dT)));
 if (nVan(p1, p2) < 2) {
  const cs = [...ax, ...rT, ...rY].sort((u, v) => u.t - v.t);
  let best = null;
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
   const A = cs[i], B = cs[j];
   if (B.t - A.t > 1e-9 && nVan(A, B) >= 2 && (!best || B.t - A.t > best[1].t - best[0].t)) best = [A, B];
  }
  if (best) [p1, p2] = best;
 }
 return { t1: p1.t, y1: p1.y, t2: p2.t, y2: p2.y, dT, dY };
}

/* ---------- significante cijfers bij een helling ----------
   Δy en Δt als tekst op de afleesnauwkeurigheid; het antwoord krijgt het
   kleinste aantal significante cijfers van die twee. */
function hellingSig(dy, dt, dY, dT) {
 const sY = fmt(dy, dY), sT = fmt(dt, dT);
 return { sY, sT, nY: sig(sY), nT: sig(sT), n: Math.min(sig(sY), sig(sT)) };
}

const RO = { zetToeval, GEN, HARD, DEG, TAU, niceStep, decs, fmt, fmtSig, roundSig, sig, num, par, vals, integ, clampv, leesStap, leesGetal, macht,
  unitsFor, axesFor, makeRaak, makeStart, makeTimmer, makeTask, subStep, readings, hellingSig };
if (typeof module !== 'undefined' && module.exports) module.exports = RO; else root.RO = RO;
})(typeof window !== 'undefined' ? window : globalThis);
