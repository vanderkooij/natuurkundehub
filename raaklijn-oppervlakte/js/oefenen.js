/* ══════════════════════════════════════════════════════════════════════
   RAAKLIJN EN OPPERVLAKTE: oefenscherm (canvas en bediening)

   Oorspronkelijke tool en didactiek: Gijs Koetsenruijter.
   Huisstijl, indeling, aflezen en significante cijfers: NatuurkundeHub.
   Kleuren: amber = jouw liniaal/lijn, cyaan = aflezing van de app,
   paars = exacte waarde. Rood alleen voor fout.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';
const R = window.RO;
const { fmt, fmtSig, roundSig, sig, par, vals, clampv, decs, leesStap, leesGetal, DEG, TAU } = R;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d'), fig = $('fig');
const rnd = (a, b) => a + Math.random()*(b - a), pick = a => a[Math.floor(Math.random()*a.length)];
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- kleuren en letters uit de huisstijl ---------- */
let K = {};
function leesKleuren() {
 const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
 const fs = parseFloat(cs.fontSize) / 16 || 1;
 K = { papier: v('--papier'), ink: v('--text'), muted: v('--text-muted'), r1: v('--rooster1'), r2: v('--rooster2'), r3: v('--rooster3'),
   lijn: v('--amber'), app: v('--accent'), exact: v('--violet'), kaart: v('--bg-card'), rand: v('--border-solid'),
   donker: document.documentElement.getAttribute('data-theme') === 'dark', fs,
   UI: "'Space Grotesk',sans-serif", MF: "'STIX Two Text',Georgia,serif" };
}
function rgba(hex, a) {
 const h = hex.replace('#', ''), n = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
 return `rgba(${parseInt(n.slice(0,2),16)},${parseInt(n.slice(2,4),16)},${parseInt(n.slice(4,6),16)},${a})`;
}

/* ---------- toestand en schaal ---------- */
const S = { task: null, state: 'place', m: 0, level: 0, read: null, drag: null, exact: false, hov: null, hov2: null, miss: null, pts: [], inp: null, model: false,
 soort: 'raak', opt: { self: false, exam: false, hard: false, stappen: false }, stappenGezien: false, tally: { raak: { n: 0, sum: 0, top: 0 }, timmer: { n: 0, sum: 0, top: 0 } } };
let G = {};
const isR = () => S.task.mode === 'raak';
const TU = () => S.task.U.ut;
function layout() {
 const r = fig.getBoundingClientRect(), W = r.width, H = r.height, dpr = window.devicePixelRatio || 1;
 cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
 const nar = W < 560, a = S.task.ax, f = K.fs;
 G = { W, H, nar, X0: (nar ? 46 : 62)*f, X1: W - (isR() ? (nar ? 100 : 140)*f : (nar ? 16 : 28)*f), Y0: 30*f, Y1: H - (nar ? 80 : 88)*f };
 G.sx = (G.X1 - G.X0)/(a.t1 - a.t0); G.sy = (G.Y1 - G.Y0)/(a.y1 - a.y0);
 G.tMin = R.subStep(a.tM, G.sx); G.yMin = R.subStep(a.yM, G.sy);
}
const tx = t => G.X0 + (t - S.task.ax.t0)*G.sx, ty = y => G.Y1 - (y - S.task.ax.y0)*G.sy;
const tOf = X => S.task.ax.t0 + (X - G.X0)/G.sx, yOf = Y => S.task.ax.y0 + (G.Y1 - Y)/G.sy;
const pivot = () => ({ x: tx(S.task.td), y: ty(S.task.f(S.task.td)) });
const lineY = t => S.task.f(S.task.td) + S.m*(t - S.task.td);
const angleOf = m => Math.atan(m*G.sy/G.sx)*DEG;
// afleesnauwkeurigheid: decimalen op de t-as en de verticale as
const afl = () => ({ dT: decs(leesStap(G.tMin)), dY: decs(leesStap(G.yMin)), rt: leesStap(G.tMin), ry: leesStap(G.yMin) });

/* ---------- tekenhulpen ---------- */
function clip() { ctx.beginPath(); ctx.rect(G.X0, G.Y0, G.X1 - G.X0, G.Y1 - G.Y0); ctx.clip(); }
function tag(lines, x, y, ax, ay, col, solid, nBig = 1) {
 ctx.save();
 const f = K.fs, big = (G.nar ? 13 : 14)*f, sm = (G.nar ? 11 : 12)*f;
 const fo = i => solid ? `700 ${12*f}px ${K.UI}` : i < nBig ? `600 ${big}px ${K.MF}` : `${sm}px ${K.MF}`, lh = i => solid ? 15*f : i < nBig ? big + 3 : sm + 3;
 let w = 0, h = 6; lines.forEach((s, i) => { ctx.font = fo(i); w = Math.max(w, ctx.measureText(s).width); h += lh(i); }); w += 10;
 let bx = ax === 'left' ? x : ax === 'right' ? x - w : x - w/2, by = ay === 'top' ? y : ay === 'bottom' ? y - h : y - h/2;
 bx = clampv(bx, 2, G.W - w - 2); by = clampv(by, 2, G.H - h - 2);
 ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 4) : ctx.rect(bx, by, w, h);
 ctx.fillStyle = solid ? col : rgba(K.papier.startsWith('#') ? K.papier : '#ffffff', 0.94); ctx.fill();
 if (!solid) { ctx.strokeStyle = col; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; }
 ctx.fillStyle = solid ? '#111827' : col; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
 let yy = by + 3; lines.forEach((s, i) => { ctx.font = fo(i); ctx.fillText(s, bx + w/2, yy + 1); yy += lh(i); });
 ctx.restore();
}
function brace(x1, y1, x2, y2, nx, ny, h) {
 const len = Math.hypot(x2 - x1, y2 - y1); if (len < 6) return;
 const ux = (x2 - x1)/len, uy = (y2 - y1)/len, r = Math.min(h, len/4), g = 3, P = (s, w) => [x1 + ux*s + nx*w, y1 + uy*s + ny*w];
 ctx.beginPath(); ctx.moveTo(...P(0, g));
 ctx.quadraticCurveTo(...P(0, g + h/2), ...P(r, g + h/2)); ctx.lineTo(...P(len/2 - r, g + h/2));
 ctx.quadraticCurveTo(...P(len/2, g + h/2), ...P(len/2, g + h));
 ctx.quadraticCurveTo(...P(len/2, g + h/2), ...P(len/2 + r, g + h/2)); ctx.lineTo(...P(len - r, g + h/2));
 ctx.quadraticCurveTo(...P(len, g + h/2), ...P(len, g)); ctx.stroke();
}
function dot(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r + 2, 0, TAU); ctx.fillStyle = K.papier; ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill(); }
function ring(x, y) { ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.strokeStyle = K.lijn; ctx.lineWidth = 2.5; ctx.stroke(); }
function paper() {
 const a = S.task.ax, f = K.fs;
 ctx.fillStyle = K.papier; ctx.fillRect(0, 0, G.W, G.H);
 const lines = (st, sy, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
  if (st) for (const t of vals(a.t0, a.t1, st)) { const X = tx(t); ctx.moveTo(X, G.Y0); ctx.lineTo(X, G.Y1); }
  if (sy) for (const y of vals(a.y0, a.y1, sy)) { const Y = ty(y); ctx.moveTo(G.X0, Y); ctx.lineTo(G.X1, Y); }
  ctx.stroke(); };
 lines(G.tMin < a.tM ? G.tMin : 0, G.yMin < a.yM ? G.yMin : 0, K.r1, 0.7);
 lines(G.tMin < a.tM/2 - 1e-9 ? a.tM/2 : 0, G.yMin < a.yM/2 - 1e-9 ? a.yM/2 : 0, K.r2, 0.9);
 lines(a.tM, a.yM, K.r3, 1.1);
 ctx.strokeStyle = K.ink; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
 ctx.moveTo(G.X0, G.Y0 - 10); ctx.lineTo(G.X0, G.Y1); ctx.lineTo(G.X1 + 8, G.Y1);
 if (a.y0 < 0 && a.y1 > 0) { ctx.moveTo(G.X0, ty(0)); ctx.lineTo(G.X1, ty(0)); }
 ctx.stroke(); ctx.lineCap = 'butt';
 ctx.fillStyle = K.ink; ctx.beginPath(); ctx.moveTo(G.X0, G.Y0 - 17); ctx.lineTo(G.X0 - 5, G.Y0 - 7); ctx.lineTo(G.X0 + 5, G.Y0 - 7); ctx.fill();
 ctx.beginPath(); ctx.moveTo(G.X1 + 15, G.Y1); ctx.lineTo(G.X1 + 5, G.Y1 - 5); ctx.lineTo(G.X1 + 5, G.Y1 + 5); ctx.fill();
 ctx.font = `500 ${(G.nar ? 12 : 13)*f}px ${K.UI}`;
 const kt = Math.ceil(26*f/(a.tM*G.sx)), ky = Math.ceil(18*f/(a.yM*G.sy));
 ctx.textAlign = 'center'; ctx.textBaseline = 'top';
 vals(a.t0, a.t1, a.tM).forEach((t, i) => { if (i % kt === 0) ctx.fillText(fmt(t, decs(a.tM)), tx(t), G.Y1 + 6); });
 ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
 vals(a.y0, a.y1, a.yM).forEach((y, i) => { if (i % ky === 0) ctx.fillText(fmt(y, decs(a.yM)), G.X0 - 7, ty(y)); });
 ctx.font = `italic 600 ${(G.nar ? 15 : 16)*f}px ${K.MF}`; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
 ctx.fillText(`${S.task.k === 'xt' ? 'x' : 'v'} (${S.task.U.uy})`, G.X0 + 10, G.Y0 - 10);
 const tl = `t (${TU()})`, tw = ctx.measureText(tl).width; ctx.fillStyle = K.papier; ctx.fillRect(G.X1 - tw - 8, G.Y1 - 24*f, tw + 6, 19*f);
 ctx.fillStyle = K.ink; ctx.textAlign = 'right'; ctx.fillText(tl, G.X1 - 5, G.Y1 - 9);
}
function curve() {
 const a = S.task.ax, f = S.task.f, N = Math.max(240, Math.round(G.X1 - G.X0));
 ctx.save(); clip(); ctx.strokeStyle = K.ink; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.beginPath();
 for (let i = 0; i <= N; i++) { const t = a.t0 + (a.t1 - a.t0)*i/N, X = tx(t), Y = ty(f(t)); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
 ctx.stroke(); ctx.restore();
}

/* ---------- raaklijn tekenen ---------- */
function fullLine(m, col, dash, w) {
 const a = S.task.ax, t0 = S.task.td, y0 = S.task.f(t0);
 ctx.save(); clip(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath();
 ctx.moveTo(tx(a.t0), ty(y0 + m*(a.t0 - t0))); ctx.lineTo(tx(a.t1), ty(y0 + m*(a.t1 - t0))); ctx.stroke(); ctx.restore();
}
// Aflezing met hulplijnen, accolades en hellingsdriehoek; col = kleur (app of leerling).
// p (0..1) speelt de stappen af: (1) twee punten, (2) Δy op de verticale as,
// (3) Δt op de tijdas, (4) de deling Δy / Δt. Bij p = 1 staat alles er.
const fase = (p, a, b) => clampv((p - a)/(b - a), 0, 1);
const FASEN = { pnt: [0, 0.08], y: [0.12, 0.36], t: [0.42, 0.66], deel: [0.72, 0.78] };
function construction(L, col, p = 1, driehoek = false) {
 const xt = S.task.k === 'xt', Y = xt ? 'x' : 'v', uY = S.task.U.uy, q = L.s;
 const A = { x: tx(L.t1), y: ty(L.y1) }, B = { x: tx(L.t2), y: ty(L.y2) }, C = { x: B.x, y: A.y };
 const pP = fase(p, ...FASEN.pnt), pY = fase(p, ...FASEN.y), pT = fase(p, ...FASEN.t);
 ctx.save();
 // hellingsdriehoek: verticale zijde = Δy, horizontale zijde = Δt
 if (driehoek) {
  ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.lineCap = 'round';
  const v = fase(pY, 0, 0.5), h = fase(pT, 0, 0.5);
  if (h > 0) { ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (C.x - A.x)*h, A.y); ctx.stroke(); }
  if (v > 0) { ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(C.x, C.y + (B.y - C.y)*v); ctx.stroke(); }
  ctx.lineCap = 'butt';
  ctx.font = `italic 600 ${15*K.fs}px ${K.MF}`; ctx.fillStyle = col; ctx.textBaseline = 'middle';
  // labels binnen de driehoek
  const rechts = B.x > A.x;
  if (v >= 1) { ctx.textAlign = rechts ? 'right' : 'left'; ctx.fillText(`Δ${Y}`, C.x + (rechts ? -8 : 8)*K.fs, (C.y + B.y)/2); }
  if (h >= 1) { ctx.textAlign = 'center'; ctx.fillText('Δt', (A.x + C.x)/2, A.y + (B.y < A.y ? -14 : 14)*K.fs); }
 }
 // stap 2: horizontale hulplijnen naar de verticale as (en naar de accolade rechts)
 const yLijn = fase(pY, 0.15, 0.6), tLijn = fase(pT, 0.15, 0.6);
 ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.strokeStyle = rgba(col, 0.85); ctx.beginPath();
 for (const P of [A, B]) if (yLijn > 0) { ctx.moveTo(P.x, P.y); ctx.lineTo(P.x + (G.X0 - P.x)*yLijn, P.y); ctx.moveTo(P.x, P.y); ctx.lineTo(P.x + (G.X1 + 4 - P.x)*yLijn, P.y); }
 // stap 3: verticale hulplijnen naar de tijdas
 for (const P of [A, B]) if (tLijn > 0) { ctx.moveTo(P.x, P.y); ctx.lineTo(P.x, P.y + (G.Y1 + 24 - P.y)*tLijn); }
 ctx.stroke(); ctx.setLineDash([]);
 if (pP > 0) { ctx.globalAlpha = pP; dot(A.x, A.y, 4.5 + 3*(1 - pP), col); dot(B.x, B.y, 4.5 + 3*(1 - pP), col); ctx.globalAlpha = 1; }
 if (yLijn >= 1) { tag([q.y1], G.X0 - 3, A.y, 'right', 'middle', col, true); tag([q.y2], G.X0 - 3, B.y, 'right', 'middle', col, true); }
 if (tLijn >= 1) { tag([q.t1], A.x, G.Y1 + 4, 'center', 'top', col, true); tag([q.t2], B.x, G.Y1 + 4, 'center', 'top', col, true); }
 const yD = fase(pY, 0.65, 0.9), tD = fase(pT, 0.65, 0.9);
 ctx.lineWidth = 1.6; ctx.strokeStyle = col;
 if (tD > 0) {
  ctx.globalAlpha = tD;
  const yb = G.Y1 + 26*K.fs, l = Math.min(A.x, B.x), r = Math.max(A.x, B.x); brace(l, yb, r, yb, 0, 1, 9);
  tag([`Δt = ${q.dt} ${TU()}`, `(${q.t2} − ${par(q.t1)})`], (A.x + B.x)/2, yb + 15, 'center', 'top', col);
 }
 if (yD > 0) {
  ctx.globalAlpha = yD;
  const xb = G.X1 + 6, top = Math.min(A.y, B.y), bot = Math.max(A.y, B.y), sub = `(${q.y2} − ${par(q.y1)})`;
  brace(xb, top, xb, bot, 1, 0, 9);
  if (G.nar) tag([`Δ${Y} =`, `${q.dy} ${uY}`, sub], xb + 15, (top + bot)/2, 'left', 'middle', col, false, 2);
  else tag([`Δ${Y} = ${q.dy} ${uY}`, sub], xb + 15, (top + bot)/2, 'left', 'middle', col);
 }
 ctx.restore();
}
// Tekstbalk bovenin de grafiek tijdens de animatie: welke stap en wat er gebeurt.
function bijschrift(p, L) {
 if (p >= 1 || !S.formule) return;
 const F = S.formule, q = L.s, Y = F.Y, uY = S.task.U.uy;
 let nr, regels;
 if (p < FASEN.y[0]) { nr = 1; regels = ['Kies twee punten op de raaklijn, zo ver mogelijk uit elkaar.']; }
 else if (p < FASEN.t[0]) { nr = 2; regels = [`Lees beide punten af op de verticale as (${Y}). Het verschil is`, `Δ${Y} = ${q.y2} − ${par(q.y1)} = ${q.dy} ${uY}`]; }
 else if (p < FASEN.deel[0]) { nr = 3; regels = ['Lees beide punten af op de horizontale as (t). Het verschil is', `Δt = ${q.t2} − ${par(q.t1)} = ${q.dt} ${TU()}`]; }
 else { nr = 4; regels = [`De helling is Δ${Y} gedeeld door Δt:`, `${F.Q} = Δ${Y} / Δt = ${F.sYs} / ${F.sTs} = ${F.sR} ${F.req}`,
  F.conv ? '(eerst omgerekend naar m en s)' : F.xt ? 'm / s = m/s' : '(m/s) / s = m/s²']; }
 const f = K.fs, pad = 10*f, x0 = G.X0 + 12*f, y0 = G.Y0 + 10*f;
 const groot = i => i === 1 && nr > 1;
 const fo = i => i === 0 ? `600 ${14*f}px ${K.UI}` : groot(i) ? `600 ${17*f}px ${K.MF}` : `500 ${13*f}px ${K.UI}`;
 const lh = i => (groot(i) ? 24 : 19)*f;
 ctx.save();
 ctx.font = `700 ${12*f}px ${K.UI}`; let w = ctx.measureText(`STAP ${nr} VAN 4`).width;
 regels.forEach((r, i) => { ctx.font = fo(i); w = Math.max(w, ctx.measureText(r).width); });
 const h = 18*f + regels.reduce((s, _, i) => s + lh(i), 0) + pad*1.4;
 ctx.globalAlpha = Math.min(fase(p, 0, 0.02), 1 - fase(p, 0.98, 1));
 ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y0, w + 2*pad, h, 10) : ctx.rect(x0, y0, w + 2*pad, h);
 ctx.fillStyle = K.kaart; ctx.fill(); ctx.strokeStyle = K.app; ctx.lineWidth = 2; ctx.stroke();
 ctx.textAlign = 'left'; ctx.textBaseline = 'top';
 ctx.font = `700 ${12*f}px ${K.UI}`; ctx.fillStyle = K.app; ctx.fillText(`STAP ${nr} VAN 4`, x0 + pad, y0 + pad*0.8);
 let yy = y0 + pad*0.8 + 18*f;
 regels.forEach((r, i) => { ctx.font = fo(i); ctx.fillStyle = i === 2 ? K.muted : K.ink; ctx.fillText(r, x0 + pad, yy); yy += lh(i); });
 ctx.restore();
}
/* animatie van de aflezing door de app: klik of toets slaat hem over */
function animP() { if (!S.anim) return 1; const p = (performance.now() - S.anim.t0)/S.anim.dur; if (p >= 1) { S.anim = null; ui(); return 1; } return p; }
function startAnim() {
 if (RM() || S.state !== 'locked' || !isR()) { S.anim = null; draw(); return; }
 S.anim = { t0: performance.now(), dur: 11000 };
 const stap = () => { if (!S.anim) return; draw(); if (S.anim) requestAnimationFrame(stap); };
 ui(); requestAnimationFrame(stap);
}
function stopAnim() { if (S.anim) { S.anim = null; ui(); draw(); } }
function modelL() { const Rd = S.read, fT = v => fmt(v, Rd.dT), fY = v => fmt(v, Rd.dY); return { t1: Rd.t1, y1: Rd.y1, t2: Rd.t2, y2: Rd.y2, s: { t1: fT(Rd.t1), t2: fT(Rd.t2), y1: fY(Rd.y1), y2: fY(Rd.y2), dt: fT(Rd.t2 - Rd.t1), dy: fY(Rd.y2 - Rd.y1) } }; }
function studentPts() {
 if (!S.pts.length) return;
 ctx.save(); ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(K.lijn, 0.9); ctx.lineWidth = 1.3; ctx.beginPath();
 for (const p of S.pts) { const X = tx(p.t), Y = ty(p.y); ctx.moveTo(X, Y); ctx.lineTo(G.X0, Y); ctx.moveTo(X, Y); ctx.lineTo(X, G.Y1); }
 ctx.stroke(); ctx.restore();
 S.pts.forEach((p, i) => { const X = tx(p.t), Y = ty(p.y); dot(X, Y, 5, K.lijn); ctx.save(); ctx.font = `700 ${14*K.fs}px ${K.UI}`; ctx.fillStyle = K.lijn; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(String(i + 1), X + 8, Y - 5); ctx.restore(); });
}
function ruler() {
 const p = pivot(), th = Math.atan(S.m*G.sy/G.sx), L = Math.max(200, Math.min(620, (G.X1 - G.X0)*0.68));
 const f = S.task.f, t = S.task.td, h = 1e-3*(S.task.ax.t1 - S.task.ax.t0), d2 = f(t + h) - 2*f(t) + f(t - h), side = d2 >= 0 ? 1 : -1;
 ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-th); if (S.task.start) ctx.translate(L*.35, 0);
 ctx.beginPath(); ctx.moveTo(-L/2, 0); ctx.lineTo(L/2, 0); ctx.lineTo(0, side*L/2); ctx.closePath();
 ctx.fillStyle = rgba(K.lijn, K.donker ? 0.14 : 0.12); ctx.fill(); ctx.strokeStyle = rgba(K.lijn, 0.6); ctx.lineWidth = 1; ctx.stroke();
 ctx.beginPath(); ctx.moveTo(-L*.2, side*L*.07); ctx.lineTo(L*.2, side*L*.07); ctx.lineTo(0, side*L*.27); ctx.closePath();
 ctx.strokeStyle = rgba(K.lijn, 0.4); ctx.stroke();
 ctx.strokeStyle = K.muted; ctx.lineWidth = .8; ctx.beginPath();
 const n = 80; ctx.font = `${10*K.fs}px ${K.UI}`; ctx.fillStyle = K.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
 for (let i = -n/2; i <= n/2; i++) { const u = i*L/n*.92, len = i % 10 === 0 ? 11 : i % 5 === 0 ? 7 : 4; ctx.moveTo(u, 0); ctx.lineTo(u, side*len);
  if (i % 10 === 0) ctx.fillText(String(Math.abs(i/10)), u, side*20); }
 ctx.stroke();
 ctx.strokeStyle = K.lijn; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-L/2, 0); ctx.lineTo(L/2, 0); ctx.stroke();
 ctx.restore();
}
function drawRaak() {
 const st = S.state;
 if (st === 'pick' || st === 'form' || st === 'locked') {
  if (st === 'locked' && S.exact) fullLine(S.task.df(S.task.td), K.exact, [8, 5], 2.2);
  fullLine(S.m, K.lijn, [], 2.6);
  if (st === 'locked') {
   const p = animP();
   if (S.opt.self && S.inp) { if (S.model) construction(modelL(), K.app, p, true); construction(S.inp, K.lijn); }
   else construction(modelL(), K.app, p, true);
   if (p < 1 && (!S.opt.self || S.model)) bijschrift(p, modelL());
  } else studentPts();
 }
 if (st === 'aim') ruler();
 if (st === 'place') {
  if (S.miss) { const { x, y } = S.miss; ctx.save(); ctx.strokeStyle = K.lijn; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke(); ctx.restore(); }
  if (S.hov !== null) ring(tx(S.hov), ty(S.task.f(S.hov)));
 } else { const p = pivot(); dot(p.x, p.y, 4.5, K.ink); }
 if (st === 'pick' && S.hov2) ring(tx(S.hov2.t), ty(S.hov2.y));
}

/* ---------- gelijke oppervlakken tekenen ---------- */
function drawTimmer() {
 if (S.opt.exam && S.state === 'aim') return;
 const T = S.task, f = T.f, XA = tx(T.ta), XB = tx(T.tb), YL = ty(S.level), N = 200;
 const poly = () => { ctx.beginPath(); ctx.moveTo(XA, YL); for (let i = 0; i <= N; i++) { const t = T.ta + (T.tb - T.ta)*i/N; ctx.lineTo(tx(t), ty(f(t))); } ctx.lineTo(XB, YL); ctx.closePath(); };
 ctx.save(); clip();
 ctx.save(); ctx.beginPath(); ctx.rect(XA, G.Y0 - 5, XB - XA, YL - G.Y0 + 5); ctx.clip(); poly(); ctx.fillStyle = rgba(K.app, K.donker ? 0.32 : 0.26); ctx.fill(); ctx.restore();
 ctx.save(); ctx.beginPath(); ctx.rect(XA, YL, XB - XA, G.Y1 - YL + 5); ctx.clip(); poly(); ctx.fillStyle = rgba(K.exact, K.donker ? 0.34 : 0.24); ctx.fill(); ctx.restore();
 ctx.restore();
}
function drawTimmerTop() {
 const T = S.task, XA = tx(T.ta), XB = tx(T.tb), YL = ty(S.level), fT = v => fmt(v, T.dT);
 ctx.save();
 ctx.setLineDash([6, 4]); ctx.strokeStyle = K.ink; ctx.lineWidth = 1.2; ctx.beginPath();
 for (const X of [XA, XB]) { ctx.moveTo(X, G.Y0); ctx.lineTo(X, G.Y1 + 24); } ctx.stroke(); ctx.setLineDash([]);
 tag([fT(T.ta)], XA, G.Y1 + 4, 'center', 'top', K.muted, true); tag([fT(T.tb)], XB, G.Y1 + 4, 'center', 'top', K.muted, true);
 if (S.state === 'locked' && S.exact) { ctx.setLineDash([8, 5]); ctx.strokeStyle = K.exact; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(XA, ty(T.vE)); ctx.lineTo(XB, ty(T.vE)); ctx.stroke(); ctx.setLineDash([]); }
 if (S.state === 'form' || S.state === 'locked') { ctx.setLineDash([4, 4]); ctx.strokeStyle = rgba(K.lijn, 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(G.X0, YL); ctx.lineTo(XA, YL); ctx.stroke(); ctx.setLineDash([]); }
 if (S.state === 'locked') {
  if (S.opt.self && S.inp) {
   if (S.model) tag([fmt(S.read.vr, S.read.dY)], G.X0 - 3, ty(S.read.vr), 'right', 'middle', K.app, true);
   const Yi = ty(S.inp.v); ctx.setLineDash([3, 4]); ctx.strokeStyle = rgba(K.lijn, 0.9); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(G.X0, Yi); ctx.lineTo(XA, Yi); ctx.stroke(); ctx.setLineDash([]);
   tag([S.inp.s], G.X0 - 3, Yi, 'right', 'middle', K.lijn, true);
  } else tag([fmt(S.read.vr, S.read.dY)], G.X0 - 3, ty(S.read.vr), 'right', 'middle', K.app, true);
  oppervlakteLaag(XA, XB, YL, fT);
 }
 ctx.strokeStyle = K.lijn; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(XA, YL); ctx.lineTo(XB, YL); ctx.stroke();
 if (S.state === 'aim') for (const X of [XA, XB]) { ctx.beginPath(); ctx.arc(X, YL, 6, 0, TAU); ctx.fillStyle = K.papier; ctx.fill(); ctx.strokeStyle = K.lijn; ctx.lineWidth = 2.5; ctx.stroke(); }
 ctx.restore();
}
// Na het vastzetten: de rechthoek v_gem × Δt (= afgelegde afstand) en de oppervlakte
// van het blauwe en het paarse vlak, zodat te zien is wat er vergeleken wordt.
function oppervlakteLaag(XA, XB, YL, fT) {
 const T = S.task, U = T.U, a = T.ax, nul = clampv(0, a.y0, a.y1), Y0 = ty(nul);
 ctx.save();
 ctx.setLineDash([7, 4]); ctx.strokeStyle = K.lijn; ctx.lineWidth = 2; ctx.strokeRect(XA, YL, XB - XA, Y0 - YL); ctx.setLineDash([]);
 const [up, dn] = areas(S.level), dx = S.level*(T.tb - T.ta)*U.facT;
 // per kleur een label op de plek waar dat vlak het dikst is
 let tU = null, mU = 0, tD = null, mD = 0;
 for (let i = 0; i <= 200; i++) { const t = T.ta + (T.tb - T.ta)*i/200, d = T.f(t) - S.level; if (d > mU) { mU = d; tU = t; } if (-d > mD) { mD = -d; tD = t; } }
 const lab = (t, d, col, txt) => { if (t === null) return; const yM = ty(S.level + d/2); tag([txt], tx(t), Math.abs(ty(S.level + d) - YL) > 30 ? yM : (d > 0 ? YL - 14 : YL + 14), 'center', 'middle', col); };
 lab(tU, mU, K.app, `${fmtSig(up, 3)} m`);
 lab(tD, -mD, K.exact, `${fmtSig(dn, 3)} m`);
 if (Y0 - YL > 70*K.fs) tag([`rechthoek: Δx ≈ ${fmtSig(dx, 3)} m`, `breedte Δt = ${fT(T.tb - T.ta)} ${TU()}`], (XA + XB)/2, Y0 - 8*K.fs, 'center', 'bottom', K.lijn, false, 1);
 else tag([`Δt = ${fT(T.tb - T.ta)} ${TU()}`], (XA + XB)/2, G.Y1 + 26*K.fs, 'center', 'top', K.lijn);
 ctx.restore();
}
function draw() {
 if (!S.task) return;
 paper();
 if (isR()) { curve(); drawRaak(); }
 else { drawTimmer(); curve(); drawTimmerTop(); }
}

/* ---------- uitwerkingen ---------- */
const V = s => `<i class="v">${s}</i>`, D = s => `<span class="m">Δ${V(s)}</span>`, VG = `<span class="m">${V('v')}<sub>gem</sub></span>`;
const frac = (a, b) => `<span class="frac"><span>${a}</span><span>${b}</span></span>`;
const verdictBox = (cls, msg) => `<p class="verdict ${cls}">${msg}</p>`;
const UL = (k, t) => ` <a href="#u-${k}" class="ulink" data-uitleg="${k}">${t} →</a>`;
const stapTxt = d => fmt(10**-d, d);
// waarde met vaste decimalen omrekenen naar SI met behoud van significante cijfers
const naarSI = (v, s, f) => f === 1 ? s : fmtSig(v*f, sig(s));
function modelRaak(title) {
 const T = S.task, Rd = S.read, U = T.U, xt = T.k === 'xt', Y = xt ? 'x' : 'v', Qs = xt ? 'v' : 'a', siY = xt ? 'm' : 'm/s';
 const fT = v => fmt(v, Rd.dT), fY = v => fmt(v, Rd.dY);
 const dy = Rd.y2 - Rd.y1, dt = Rd.t2 - Rd.t1, H = R.hellingSig(dy, dt, Rd.dY, Rd.dT);
 const cy = U.lf !== 1, ct = U.tf !== 1, sYs = naarSI(dy, H.sY, U.lf), sTs = naarSI(dt, H.sT, U.tf);
 const val = roundSig(dy*U.lf, H.nY)/roundSig(dt*U.tf, H.nT), sR = dt ? fmtSig(val, H.n) : '0';
 let h = `<h2>${title}</h2><p class="small">Afgelezen op ${S.opt.self ? 'jouw raaklijn, met punten die de app kiest' : 'jouw raaklijn'}: (${fT(Rd.t1)} ${U.ut}; ${fY(Rd.y1)} ${U.uy}) en (${fT(Rd.t2)} ${U.ut}; ${fY(Rd.y2)} ${U.uy}).</p>
  <div class="eq">${D(Y)} = ${fY(Rd.y2)} − ${par(fY(Rd.y1))} = ${H.sY} ${U.uy}${cy ? ` = ${sYs} ${siY}` : ''}</div>
  <div class="eq">${D('t')} = ${fT(Rd.t2)} − ${par(fT(Rd.t1))} = ${H.sT} ${U.ut}${ct ? ` = ${sTs} s` : ''}</div>`;
 if (U.conv) h += `<p class="small">Omrekenen: ${U.how}.</p>`;
 h += `<div class="eq big">${V(Qs)} = ${frac(D(Y), D('t'))} = ${frac(sYs, sTs)} = <b>${sR} ${U.req}</b></div>
  <p class="small">${D(Y)} heeft ${H.nY} en ${D('t')} heeft ${H.nT} significante cijfers, dus het antwoord krijgt er ${H.n}.${UL('significant', 'Significante cijfers')}</p>`;
 // beoordelen met het afgeronde antwoord: dat schrijft een leerling ook op
 S.formule = { Q: Qs, Y, sYs, sTs, sR, req: U.req, conv: U.conv, xt };
 return { html: h, val: dt ? roundSig(val, H.n) : 0 };
}
function raakMsg(dev, val, ex) {
 const T = S.task, steep = Math.abs(val) > Math.abs(ex);
 if (val*ex < 0) return ['bad', 'Je raaklijn helt de verkeerde kant op. Kijk of de grafiek bij dit punt stijgt of daalt en probeer het opnieuw.'];
 if (dev < 0.5) return ['good', 'Perfect! Minder dan 0,5% afwijking.'];
 if (dev < 5) return ['good', 'Uitstekend! Binnen de examenmarge.'];
 if (dev <= 15) return ['ok', T.start ? `Redelijk. Je lijn is iets te ${steep ? 'steil' : 'vlak'}. Bij t = 0 heb je alleen de rechterkant: de lijn moet het begin van de grafiek raken zonder er direct rechts ervan doorheen te snijden.`
  : `Redelijk. Kijk goed of de lijn aan beide kanten evenveel ruimte overlaat. Je lijn is iets te ${steep ? 'steil' : 'vlak'}.`];
 return ['bad', T.start && !steep ? 'Te vlak getekend. Veelgemaakte fout: een lijn van het beginpunt naar een later punt van de grafiek. Dat is een koorde, geen raaklijn. Bij een vertraagde beweging is de raaklijn op t = 0 steiler dan je denkt. Probeer het opnieuw.' + UL('raaklijn', 'Raaklijn op t = 0')
  : `Te ${steep ? 'steil' : 'vlak'} getekend. Probeer het opnieuw.`];
}
function showRaak() {
 const T = S.task, U = T.U, M = modelRaak('Uitwerking'), ex = T.df(T.td)*U.fac, sE = fmtSig(ex, 3);
 const dev = Math.abs((M.val - ex)/ex)*100, [cls, msg] = raakMsg(dev, M.val, ex);
 const sR = fmtSig(M.val, R.hellingSig(S.read.y2 - S.read.y1, S.read.t2 - S.read.t1, S.read.dY, S.read.dT).n);
 $('uitwerking').innerHTML = M.html;
 $('oordeel').innerHTML = `<h2>Beoordeling</h2>
  <table><tr><td>Helling van jouw raaklijn</td><td>${sR} ${U.req}</td></tr><tr><td>Exacte waarde</td><td>${sE} ${U.req}</td></tr><tr><td>Afwijking</td><td>${fmt(dev, 1)}%</td></tr></table>
  ${verdictBox(cls, msg)}`;
 finish('raak', dev, cls === 'good');
}
function modelTimmer(title) {
 const T = S.task, Rd = S.read, U = T.U, fT = v => fmt(v, T.dT);
 const sV = fmt(Rd.vr, Rd.dY), sT = fT(T.tb - T.ta), nV = sig(sV), nT = sig(sT), n = Math.min(nV, nT);
 const cv_ = U.lf !== 1, ct = U.tf !== 1, vSI = naarSI(Rd.vr, sV, U.lf), tSI = naarSI(T.tb - T.ta, sT, U.tf);
 const sX = fmtSig(roundSig(Rd.vr*U.lf, nV)*roundSig((T.tb - T.ta)*U.tf, nT), n);
 let h = `<h2>${title}</h2><p class="small">De horizontale lijn, afgelezen op de ${V('v')}-as, geeft de gemiddelde snelheid.</p>
  <div class="eq">${VG} = ${sV} ${U.uy}${cv_ ? ` = ${vSI} m/s` : ''}</div>
  <div class="eq">${D('t')} = ${fT(T.tb)} − ${par(fT(T.ta))} = ${sT} ${U.ut}${ct ? ` = ${tSI} s` : ''}</div>`;
 if (U.conv) h += `<p class="small">Omrekenen: ${U.how}.</p>`;
 h += `<div class="eq big">${D('x')} = ${VG} · ${D('t')} = ${vSI} · ${tSI} = <b>${sX} m</b></div>
  <p class="small">${VG} heeft ${nV} en ${D('t')} heeft ${nT} significante cijfers, dus het antwoord krijgt er ${n}.${UL('significant', 'Significante cijfers')}</p>`;
 return { html: h, v: Rd.vr };
}
function areas(L) { const T = S.task; let up = 0, dn = 0; const N = 2000, h = (T.tb - T.ta)/N; for (let i = 0; i < N; i++) { const d = T.f(T.ta + (i + .5)*h) - L; if (d > 0) up += d*h; else dn -= d*h; } const k = T.U.facT; return [up*k, dn*k]; }
function timmerMsg(dev, high) {
 if (dev < 0.5) return ['good', 'Perfect! Minder dan 0,5% afwijking.'];
 if (dev < 5) return ['good', 'Uitstekend! De oppervlakte boven en onder je lijn is bijna even groot.'];
 if (dev <= 15) return ['ok', `Redelijk. Je lijn ligt iets te ${high ? 'hoog' : 'laag'}: vergelijk de oppervlakte boven en onder de lijn nog eens.`];
 return ['bad', `Te ${high ? 'hoog' : 'laag'} geschat. Probeer het opnieuw.`];
}
function timmerTable() {
 const T = S.task, [up, dn] = areas(S.level), sVE = fmtSig(T.vE, 3), sXE = fmtSig(T.vE*T.U.facT*(T.tb - T.ta), 3);
 return `<tr><td>Exacte ${VG}</td><td>${sVE} ${T.U.uy}</td></tr><tr><td>Exacte afgelegde afstand</td><td>${sXE} m</td></tr>
  <tr><td>Oppervlakte boven je lijn (blauw)</td><td>${fmtSig(up, 3)} m</td></tr><tr><td>Oppervlakte onder je lijn (paars)</td><td>${fmtSig(dn, 3)} m</td></tr>`;
}
function showTimmer() {
 const T = S.task, M = modelTimmer('Uitwerking');
 const dev = Math.abs((M.v - T.vE)/T.vE)*100, [cls, msg] = timmerMsg(dev, S.level > T.vE);
 $('uitwerking').innerHTML = M.html;
 $('oordeel').innerHTML = `<h2>Beoordeling</h2><table><tr><td>Jouw ${VG}</td><td>${fmt(S.read.vr, S.read.dY)} ${T.U.uy}</td></tr><tr><td>Afwijking</td><td>${fmt(dev, 1)}%</td></tr>${timmerTable()}</table>${verdictBox(cls, msg)}`;
 finish('timmer', dev, cls === 'good');
}
function confetti() {
 if (RM() || location.search.includes('demo=')) return;
 const c = $('confetti'), x = c.getContext('2d'), dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
 c.hidden = false; c.width = W*dpr; c.height = H*dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
 const cols = ['#0BB5C8', '#D4923A', '#8b5cf6', '#16a34a', '#f2b705', '#2563eb'];
 const P = Array.from({ length: 180 }, (_, i) => { const left = i % 2 === 0; return { x: left ? 0 : W, y: H*0.75, vx: (left ? 1 : -1)*rnd(4, 13), vy: -rnd(9, 19), w: rnd(6, 11), h: rnd(3, 6), r: rnd(0, TAU), vr: rnd(-.3, .3), c: pick(cols) }; });
 const t0 = performance.now();
 const step = now => { const el = now - t0; x.clearRect(0, 0, W, H);
  for (const p of P) { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
   x.save(); x.globalAlpha = Math.max(0, 1 - el/3200); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w/2, -p.h/2, p.w, p.h); x.restore(); }
  if (el < 3200) requestAnimationFrame(step); else { x.clearRect(0, 0, W, H); c.hidden = true; } };
 requestAnimationFrame(step);
}
function toonTally() {
 const q = S.tally[S.soort];
 $('tally').textContent = q.n ? `${q.n} ${q.n === 1 ? 'opgave' : 'opgaven'} · gemiddelde afwijking ${fmt(q.sum/q.n, 1)}% · ${q.top}× uitstekend` : '';
}
function legenda() {
 const R_ = isR(), self = S.opt.self;
 const it = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
 $('legenda').innerHTML = [it('var(--amber)', R_ ? 'jouw raaklijn' + (self ? ' en aflezing' : '') : 'jouw lijn'), (!self || S.model) ? it('var(--accent)', 'aflezing van de app') : '', S.exact ? it('var(--violet)', 'exact') : ''].join('');
}
// Scroll alleen binnen het rechterpaneel; op een smal scherm (paneel scrolt niet zelf) de pagina.
function naarPaneel(el) {
 const sc = $('scroll');
 if (sc.scrollHeight > sc.clientHeight + 1 && getComputedStyle(sc).overflowY !== 'visible') sc.scrollTo({ top: el.offsetTop, behavior: RM() ? 'auto' : 'smooth' });
 else el.scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' });
}
function finish(mode, dev, good) {
 if (dev < 0.5) confetti();
 const t = S.tally[mode]; t.n++; t.sum += Math.min(dev, 100); if (good) t.top++;
 toonTally(); legenda();
 $('invoer').hidden = true; $('result').hidden = false;
 requestAnimationFrame(() => naarPaneel($('result')));
}

/* ---------- zelf aflezen en berekenen ---------- */
const field = (id, lbl, unit, ph, breed) => `<label class="veld${breed ? ' breed' : ''}"><span class="lbl">${lbl}</span><input id="${id}" inputmode="decimal" spellcheck="false" placeholder="${ph}"><span class="eh">${unit}</span></label>`;
function openForm() {
 const T = S.task, U = T.U; let h;
 if (isR()) { const xt = T.k === 'xt', Y = xt ? 'x' : 'v', Q = xt ? 'v' : 'a', { dT, dY } = afl();
  const phT = fmt(0, dT), phY = fmt(0, dY);
  h = `<h3>Punt 1</h3>${field('i_t1', `${V('t')}<sub>1</sub> =`, U.ut, phT)}${field('i_y1', `${V(Y)}<sub>1</sub> =`, U.uy, phY)}
   <h3>Punt 2</h3>${field('i_t2', `${V('t')}<sub>2</sub> =`, U.ut, phT)}${field('i_y2', `${V(Y)}<sub>2</sub> =`, U.uy, phY)}
   <h3>Antwoord</h3>${field('i_ans', `${V(Q)} =`, U.req, 'bv. 2,4', true)}`;
  $('andere').hidden = false;
 } else {
  h = `${field('i_v', `${VG} =`, U.uy, fmt(0, S.read.dY), true)}${field('i_x', `${D('x')} =`, 'm', 'bv. 1,2·10²', true)}`;
  $('andere').hidden = true;
 }
 $('velden').innerHTML = h; $('frmmsg').textContent = ''; $('invoer').hidden = false;
 $('velden').querySelector('input').focus({ preventScroll: true });
 requestAnimationFrame(() => naarPaneel($('invoer')));
}
const inp = id => leesGetal($(id).value);
function near(a, b, sa) { if (Math.abs(a - b) <= 0.02*Math.abs(b) + 1e-12) return true; return sa ? Math.abs(roundSig(b, sa) - a) <= 1e-9*Math.max(1, Math.abs(a)) : false; }
const li = (cls, txt) => `<li class="${cls}"><b class="ic">${cls === 'ok' ? '✓' : cls === 'bad' ? '✗' : '!'}</b><span>${txt}</span></li>`;
// Aflezen mag tot op de fijnste roosterlijn (stap d) of met één geschatte decimaal
// extra tussen twee lijntjes. Grover of nog fijner is fout. Geeft null of een uitleg.
const leesOk = (g, d) => g.plaats === -d || g.plaats === -d - 1;
function leesFout(g, d, eh, naam) {
 if (leesOk(g, d)) return null;
 const goed = fmt(g.v, d), geschat = fmt(g.v, d + 1);
 return g.plaats > -d
  ? `bij ${naam} te weinig decimalen. Je leest af tot op ${stapTxt(d)} ${eh}, dus schrijf ${goed} ${eh} en niet ${g.toon} ${eh}.`
  : `bij ${naam} te veel decimalen. Zo nauwkeurig kun je niet aflezen: tot op ${stapTxt(d)} ${eh} (${goed} ${eh}), of met één geschatte decimaal (${geschat} ${eh}).`;
}
// Significante cijfers van het antwoord, vergeleken met de goede aflezing.
function sfItem(ans, sAJ, sBJ, nameA, nameB, nEigen) {
 const n = Math.min(sig(sAJ), sig(sBJ));
 if (ans.sig === n) return li('ok', `Significante cijfers: ${n}, het kleinste aantal van ${nameA} (${sAJ}) en ${nameB} (${sBJ}).`);
 let t = `Significante cijfers: je antwoord heeft er ${ans.sig}. Met ${nameA} = ${sAJ} en ${nameB} = ${sBJ} moeten het er ${n} zijn.`;
 if (nEigen !== n && ans.sig === nEigen) t += ` Met jouw aflezing kwam je op ${nEigen}, maar die aflezing was niet nauwkeurig genoeg.`;
 return li('bad', t + UL('significant', 'Significante cijfers'));
}
function eindOordeel(cls, msg, items, devL, dev, wat) {
 const fout = items.some(s => s.startsWith('<li class="bad"'));
 if (devL <= 15 && dev > 15) return ['bad', `Je ${wat} is goed, maar je antwoord klopt niet. Kijk hierboven waar het misgaat.`];
 if (cls === 'good' && fout) return ['ok', `Je ${wat} is goed, maar niet alles klopt. Kijk hierboven bij de kruisjes.`];
 return [cls, msg];
}
function checkRaak() {
 const T = S.task, U = T.U, xt = T.k === 'xt', Y = xt ? 'x' : 'v', Q = xt ? 'v' : 'a', P = S.pts;
 const [t1, y1, t2, y2, ans] = ['i_t1', 'i_y1', 'i_t2', 'i_y2', 'i_ans'].map(inp);
 if (![t1, y1, t2, y2, ans].every(Boolean)) { $('frmmsg').textContent = 'Vul alle vakjes in met een getal. Een komma mag, en ook 5e3 of 5·10³.'; return; }
 if (t1.v === t2.v) { $('frmmsg').textContent = 'Je twee tijden zijn gelijk: dan kun je geen helling berekenen.'; return; }
 const { rt, ry, dT, dY } = afl();
 const okPt = (a, b, p) => Math.abs(a.v - p.t) <= 0.51*rt + 1e-9 && Math.abs(b.v - p.y) <= ry*1.01;
 const sw = !(okPt(t1, y1, P[0]) && okPt(t2, y2, P[1])) && okPt(t1, y1, P[1]) && okPt(t2, y2, P[0]), Q1 = sw ? P[1] : P[0], Q2 = sw ? P[0] : P[1];
 const ok1 = okPt(t1, y1, Q1), ok2 = okPt(t2, y2, Q2);
 const dY_ = y2.v - y1.v, dT_ = t2.v - t1.v, calc = dY_/dT_*U.fac, sa = ans.sig;
 // verschillen zoals de leerling ze opschreef, en zoals ze bij goed aflezen zijn
 const decE = (a, b) => Math.max(0, -Math.min(a.plaats, b.plaats));
 const sDY = fmt(dY_, decE(y1, y2)), sDT = fmt(dT_, decE(t1, t2)), sDYj = fmt(dY_, dY), sDTj = fmt(dT_, dT);
 const mL = S.m*U.fac, ex = T.df(T.td)*U.fac, devL = Math.abs((mL - ex)/ex)*100;
 const items = [];
 items.push(li(devL < 5 ? 'ok' : devL <= 15 ? 'tip' : 'bad', `Raaklijn: de helling van jouw lijn is ${fmtSig(mL, 3)} ${U.req}; exact is ${fmtSig(ex, 3)} ${U.req} (${fmt(devL, 1)}% afwijking).`
  + (T.start && devL > 5 && Math.abs(mL) < Math.abs(ex) ? ' Bij t = 0 is de raaklijn steiler dan de koorde naar een later punt.' + UL('raaklijn', 'Raaklijn op t = 0') : '')));
 const ptLi = (i, a, b, q, ok) => {
  const jij = `jij (${a.toon} ${U.ut}; ${b.toon} ${U.uy})`;
  if (!ok) return li('bad', `Aflezen punt ${i}: ${jij}, op je lijn ≈ (${fmt(q.t, dT)} ${U.ut}; ${fmt(q.y, dY)} ${U.uy}).${UL('aflezen', 'Zo lees je af')}`);
  const f = [leesFout(a, dT, U.ut, V('t')), leesFout(b, dY, U.uy, V(Y))].filter(Boolean);
  if (f.length) return li('bad', `Aflezen punt ${i}: ${jij}. De waarde klopt, maar ${f.join(' En ')}${UL('aflezen', 'Zo lees je af')}`);
  return li('ok', `Aflezen punt ${i}: ${jij}.`);
 };
 items.push(ptLi(1, t1, y1, Q1, ok1), ptLi(2, t2, y2, Q2, ok2));
 // consequent: beide punten op dezelfde as even nauwkeurig
 const alleOk = [[t1, dT], [t2, dT], [y1, dY], [y2, dY]].every(([g, d]) => leesOk(g, d));
 const ongelijk = [[t1, t2, V('t')], [y1, y2, V(Y)]].filter(([a, b]) => a.plaats !== b.plaats);
 if (alleOk && ongelijk.length) items.push(li('bad', `Niet consequent: ${ongelijk.map(([a, b, n]) => `${n} lees je één keer af als ${a.toon} en één keer als ${b.toon}`).join(', en ')}. Lees beide punten even nauwkeurig af.${UL('aflezen', 'Zo lees je af')}`));
 const eigenTelt = alleOk && !ongelijk.length;
 if (Math.abs(P[1].t - P[0].t) < 0.35*(T.ax.t1 - T.ax.t0)) items.push(li('tip', 'Kies je punten verder uit elkaar: dan tellen afleesfouten minder zwaar.'));
 const siY = xt ? 'm' : 'm/s', cy = U.lf !== 1, ct = U.tf !== 1, sYs = cy ? fmtSig(dY_*U.lf, sig(sDY)) : sDY, sTs = ct ? fmtSig(dT_*U.tf, sig(sDT)) : sDT;
 const work = (cy ? `${D(Y)} = ${sDY} ${U.uy} = ${sYs} ${siY}; ` : `${D(Y)} = ${sDY} ${U.uy}; `) + (ct ? `${D('t')} = ${sDT} ${U.ut} = ${sTs} s; ` : `${D('t')} = ${sDT} s; `) + `${V(Q)} = ${sYs} / ${sTs} = ${ans.toon} ${U.req}`;
 if (near(ans.v, calc, sa)) items.push(li('ok', `Berekening: ${work}.`));
 else { let why = `met jouw aflezingen kom je op ${fmtSig(calc, 3)} ${U.req}.`;
  if (near(ans.v, -calc, sa)) why = 'let op het teken: Δ is altijd eind min begin.';
  else if (U.conv && near(ans.v, calc/U.fac, sa)) why = `je bent vergeten om te rekenen naar ${U.req} (${U.how}).` + UL('omrekenen', 'Eenheden omrekenen');
  else if (dY_ !== 0 && (near(ans.v, dT_/dY_*U.fac, sa) || near(ans.v, dT_/dY_, sa))) why = `je hebt ${D('t')} / ${D(Y)} uitgerekend in plaats van ${D(Y)} / ${D('t')}.`;
  else if ((t2.v && near(ans.v, y2.v/t2.v*U.fac, sa)) || (t1.v && near(ans.v, y1.v/t1.v*U.fac, sa))) why = `je hebt ${V(Y)} / ${V('t')} van één punt uitgerekend. Gebruik de verschillen ${D(Y)} en ${D('t')}.`;
  items.push(li('bad', `Berekening: ${work}. Dat klopt niet: ${why}`)); }
 // tellen met de eigen aflezing als die in orde is, anders met de aflezing op de roosterlijnen
 items.push(sfItem(ans, (eigenTelt ? sDY : sDYj).replace('−', ''), (eigenTelt ? sDT : sDTj).replace('−', ''), D(Y), D('t'), Math.min(sig(sDY), sig(sDT))));
 const dev = Math.abs((ans.v - ex)/ex)*100;
 const [cls, msg] = eindOordeel(...raakMsg(dev, ans.v, ex), items, devL, dev, 'raaklijn');
 S.inp = { t1: t1.v, y1: y1.v, t2: t2.v, y2: y2.v, s: { t1: t1.toon, y1: y1.toon, t2: t2.toon, y2: y2.toon, dt: sDT, dy: sDY } };
 S.state = 'locked'; ui(); draw();
 $('oordeel').innerHTML = `<h2>Controle per stap</h2><ul class="check">${items.join('')}</ul>
  <table><tr><td>Jouw antwoord</td><td>${ans.toon} ${U.req}</td></tr><tr><td>Exacte waarde</td><td>${fmtSig(ex, 3)} ${U.req}</td></tr><tr><td>Afwijking</td><td>${fmt(dev, 1)}%</td></tr></table>${verdictBox(cls, msg)}`;
 $('uitwerking').innerHTML = modelRaak('Voorbeelduitwerking').html;
 finish('raak', dev, cls === 'good');
}
function checkTimmer() {
 const T = S.task, vg = inp('i_v'), dx = inp('i_x');
 if (!vg || !dx) { $('frmmsg').textContent = 'Vul beide vakjes in met een getal. Een komma mag, en ook 5e3 of 5·10³.'; return; }
 const dY = S.read.dY, ry = 10**-dY, U = T.U, sT = fmt(T.tb - T.ta, T.dT), dTv = T.tb - T.ta, sa = dx.sig;
 const rd = Math.min(Math.abs(vg.v - S.read.vr), Math.abs(vg.v - S.level)) <= ry*1.01, exp = vg.v*dTv*U.facT, devL = Math.abs(S.level - T.vE)/T.vE*100;
 const items = [];
 items.push(li(devL < 5 ? 'ok' : devL <= 15 ? 'tip' : 'bad', `Schatting: je lijn ligt op ${fmtSig(S.level, 3)} ${U.uy}; de exacte gemiddelde snelheid is ${fmtSig(T.vE, 3)} ${U.uy} (${fmt(devL, 1)}% afwijking).`));
 const fl = rd && leesFout(vg, dY, U.uy, VG);
 items.push(!rd ? li('bad', `Aflezen: jij ${vg.toon} ${U.uy}, je lijn ligt bij ≈ ${fmt(S.read.vr, dY)} ${U.uy}.${UL('aflezen', 'Zo lees je af')}`)
  : fl ? li('bad', `Aflezen: jij ${vg.toon} ${U.uy}. De waarde klopt, maar ${fl}${UL('aflezen', 'Zo lees je af')}`)
  : li('ok', `Aflezen: jij ${vg.toon} ${U.uy}.`));
 const cv_ = U.lf !== 1, ct = U.tf !== 1, vSI = cv_ ? fmtSig(vg.v*U.lf, vg.sig) : vg.toon, tSI = ct ? fmtSig(dTv*U.tf, sig(sT)) : sT;
 const work = (cv_ ? `${VG} = ${vg.toon} ${U.uy} = ${vSI} m/s; ` : '') + (ct ? `${D('t')} = ${sT} ${U.ut} = ${tSI} s; ` : '') + `${D('x')} = ${vSI} · ${tSI} = ${dx.toon} m`;
 if (near(dx.v, exp, sa)) items.push(li('ok', `Berekening: ${work}.`));
 else items.push(li('bad', `Berekening: ${work}. Dat klopt niet: ` + (U.conv && near(dx.v, vg.v*dTv, sa) ? `je bent vergeten om te rekenen naar m/s en s (${U.how}).` + UL('omrekenen', 'Eenheden omrekenen')
  : U.conv && U.lf !== 1 && U.tf !== 1 && (near(dx.v, vg.v*U.lf*dTv, sa) || near(dx.v, vg.v*dTv*U.tf, sa)) ? `je hebt maar één van de twee eenheden omgerekend (${U.how}).` + UL('omrekenen', 'Eenheden omrekenen')
  : `met jouw ${VG} kom je op ${fmtSig(exp, 3)} m.`)));
 items.push(sfItem(dx, (rd && leesOk(vg, dY) ? fmt(vg.v, -vg.plaats) : fmt(S.read.vr, dY)).replace('−', ''), sT, VG, D('t'), Math.min(vg.sig, sig(sT))));
 const dev = Math.abs(vg.v - T.vE)/T.vE*100;
 const [cls, msg] = eindOordeel(...timmerMsg(dev, vg.v > T.vE), items, devL, dev, 'lijn');
 S.inp = { v: vg.v, s: vg.toon };
 S.state = 'locked'; ui(); draw();
 $('oordeel').innerHTML = `<h2>Controle per stap</h2><ul class="check">${items.join('')}</ul>
  <table><tr><td>Jouw ${VG}</td><td>${vg.toon} ${U.uy}</td></tr><tr><td>Afwijking</td><td>${fmt(dev, 1)}%</td></tr>${timmerTable()}</table>${verdictBox(cls, msg)}`;
 $('uitwerking').innerHTML = modelTimmer('Voorbeelduitwerking').html;
 finish('timmer', dev, cls === 'good');
}

/* ---------- bediening ---------- */
function ui() {
 const st = S.state, Rr = isR(), self = S.opt.self;
 const pills = Rr ? (self ? [['place', '1 Punt aanklikken'], ['aim', '2 Liniaal richten'], ['pick', '3 Twee punten kiezen'], ['form', '4 Aflezen en berekenen'], ['locked', '5 Controle']]
   : [['place', '1 Punt aanklikken'], ['aim', '2 Liniaal richten'], ['locked', '3 Uitwerking']])
  : (self ? [['aim', '1 Lijn schuiven'], ['form', '2 Aflezen en berekenen'], ['locked', '3 Controle']] : [['aim', '1 Lijn schuiven'], ['locked', '2 Uitwerking']]);
 const nu = pills.findIndex(([k]) => k === st);
 $('steps').innerHTML = pills.map(([k, t], i) => `<span class="${i === nu ? 'on' : i < nu ? 'af' : ''}">${t}</span>`).join('');
 $('min').textContent = Rr ? '↻ −0,5°' : '▼ Omlaag'; $('plus').textContent = Rr ? '↺ +0,5°' : '▲ Omhoog';
 $('min').title = Rr ? 'Met de klok mee draaien' : 'Lijn omlaag'; $('plus').title = Rr ? 'Tegen de klok in draaien' : 'Lijn omhoog';
 $('teken').textContent = Rr ? 'Teken raaklijn' : 'Zet lijn vast';
 const aim = st === 'aim';
 $('min').disabled = $('plus').disabled = $('teken').disabled = !aim;
 const draai = aim || st === 'place';
 for (const id of ['min', 'plus', 'teken']) $(id).hidden = !draai;
 $('terug').hidden = !(Rr || self); $('terug').disabled = !kanTerug();
 document.querySelector('.tools').hidden = st === 'locked';
 $('hoek').hidden = !Rr || !draai; $('hoek').textContent = aim ? `hoek ${fmt(angleOf(S.m), 1)}°` : '';
 $('modelWrap').hidden = !(self && st === 'locked');
 $('herhaal').hidden = !(Rr && st === 'locked') || !!S.anim;
 $('exactlbl').textContent = Rr ? 'Toon de exacte raaklijn' : 'Toon de exacte gemiddelde snelheid';
 const s = $('status'); s.classList.remove('warn');
 const T = S.task;
 s.textContent = Rr ? ({ place: T.start ? `Klik op het beginpunt van de grafiek: bij t = 0 ${TU()}, op de verticale as.` : `Zoek t = ${fmt(T.td, 1)} ${TU()} op de tijdas en klik op het bijbehorende punt van de grafiek.`,
   aim: 'Sleep over de grafiek om de liniaal te draaien (of scrollwiel, knoppen, ← en →; Shift = fijner). Klik of druk op Enter om de raaklijn te tekenen.',
   pick: `Klik ${S.pts.length ? 'nog één punt' : 'twee goed afleesbare punten'} op je raaklijn, zo ver mogelijk uit elkaar. Ze klikken vast op een roosterlijn.`,
   form: 'Lees je twee punten af, bereken de helling en vul alles in.',
   locked: S.anim ? 'De app laat in vier stappen zien hoe je de helling bepaalt. Klik op de grafiek om het over te slaan.' : self ? 'Gecontroleerd. Bekijk de feedback hieronder.' : 'Raaklijn getekend. Bekijk de uitwerking hieronder.' })[st]
  : ({ aim: `Sleep over de grafiek om de horizontale lijn te verschuiven (of scrollwiel, knoppen, ↑ en ↓; Shift = fijner).${S.opt.exam ? ' Schat zelf of de oppervlakte boven en onder de lijn even groot is.' : ' Maak het blauwe en het paarse vlak even groot.'} Klik of druk op Enter om de lijn vast te zetten.`,
   form: 'Lees de hoogte van je lijn af, bereken de afgelegde afstand en vul het in.',
   locked: self ? 'Gecontroleerd. Bekijk de feedback hieronder.' : 'Lijn vastgezet. Bekijk de uitwerking hieronder.' })[st];
 cv.style.cursor = st === 'place' ? (S.hov !== null ? 'pointer' : 'crosshair') : aim ? (Rr ? (S.drag ? 'grabbing' : 'grab') : 'ns-resize') : st === 'pick' ? (S.hov2 ? 'pointer' : 'crosshair') : 'default';
 cv.style.touchAction = aim ? 'none' : 'pan-y';
}
// Stap terug: knop en Ctrl+Z.
function kanTerug() { const st = S.state; return isR() ? (st === 'aim' || st === 'pick' || (st === 'form')) : st === 'form'; }
function stapTerug() {
 const st = S.state;
 if (!kanTerug()) return;
 if (st === 'aim') { S.state = 'place'; S.drag = null; }
 else if (st === 'pick') { if (S.pts.length) S.pts.pop(); else S.state = 'aim'; S.hov2 = null; }
 else if (st === 'form') {
  $('invoer').hidden = true; $('frmmsg').textContent = '';
  if (isR()) { S.pts.pop(); S.state = 'pick'; } else S.state = 'aim';
 }
 ui(); draw();
}
function warn(t) { const s = $('status'); s.textContent = t; s.classList.add('warn'); }
function setQuestion() {
 const T = S.task, U = T.U;
 if (T.mode === 'raak') { const xt = T.k === 'xt';
  $('opdracht').innerHTML = (T.start ? `Bepaal met de raaklijnmethode de <b>beginsnelheid</b>: de snelheid op ${V('t')} = 0 ${U.ut}.`
   : `Bepaal met de raaklijnmethode de <b>${xt ? 'snelheid' : 'versnelling'}</b> op ${V('t')} = ${fmt(T.td, 1)} ${U.ut}.`) + (U.conv ? ` Geef je antwoord in ${U.req}.` : '');
  $('context').textContent = `${T.name} · ${xt ? 'x' : 'v'},t-diagram${T.hard ? ' · eenheden omrekenen' : ''}`;
 } else {
  $('opdracht').innerHTML = `Schat de <b>gemiddelde snelheid</b> ${T.full ? 'over de hele beweging, van' : 'tussen'} ${V('t')} = ${fmt(T.ta, T.dT)} ${U.ut} ${T.full ? 'tot' : 'en'} ${V('t')} = ${fmt(T.tb, T.dT)} ${U.ut}. Bereken daarmee de afgelegde afstand in m.`;
  $('context').textContent = `${T.name} · v,t-diagram${T.hard ? ' · eenheden omrekenen' : ''}`;
 }
}
function reset() {
 const Rr = isR();
 S.anim = null; S.state = Rr ? 'place' : 'aim'; S.m = 0; S.read = null; S.drag = null; S.exact = false; S.hov = null; S.hov2 = null; S.miss = null; S.pts = []; S.inp = null; S.model = false; $('model').checked = false;
 if (!Rr) S.level = pick([S.task.mn, S.task.mx]);
 $('exact').checked = false; $('result').hidden = true; $('invoer').hidden = true; $('velden').innerHTML = '';
 layout(); setQuestion(); ui(); draw(); toonTally();
 $('scroll').scrollTop = 0;
}
function newTask() { S.task = R.makeTask(S.soort, S.opt.self && S.opt.hard); reset(); }
function startAim() { S.state = 'aim'; S.m = 0; S.hov = null; S.miss = null; ui(); draw(); }
function setAngle(th) { th = clampv(th, -89.5, 89.5); S.m = Math.tan(th/DEG)*G.sx/G.sy; ui(); draw(); }
function rotate(d) { if (S.state === 'aim' && isR()) setAngle(Math.round((angleOf(S.m) + d)*10)/10); }
function setLevel(v) { const a = S.task.ax; S.level = clampv(v, a.y0, a.y1); draw(); }
function move(dir, fine) { if (S.state === 'aim' && !isR()) setLevel(S.level + dir*(fine ? G.yMin/5 : G.yMin)); }
function lock() {
 if (S.state !== 'aim') return;
 S.drag = null;
 if (isR()) {
  const Rd = R.readings(S.task, S.m, G.tMin, G.yMin);
  if (!Rd) { warn('Deze lijn valt bijna buiten het rooster. Draai hem iets bij.'); return; }
  S.read = Rd;
  if (S.opt.self) { S.state = 'pick'; S.pts = []; ui(); draw(); return; }
  S.state = 'locked'; ui(); draw(); showRaak();
  // de stappen voordoen: de eerste keer vanzelf, daarna alleen met de instelling of de knop
  if (S.opt.stappen || !S.stappenGezien) { S.stappenGezien = true; startAnim(); }
 } else {
  const ry = leesStap(G.yMin), a = S.task.ax, vr = clampv(+(Math.round(S.level/ry)*ry).toFixed(8), a.y0, a.y1);
  S.read = { dY: decs(ry), vr };
  if (S.opt.self) { S.state = 'form'; ui(); draw(); openForm(); return; }
  S.level = vr; S.state = 'locked'; ui(); draw(); showTimmer();
 }
}
const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function nearCurve(p, tol) { const a = S.task.ax; let t = tOf(p.x); if (t < a.t0 && t > a.t0 - 24/G.sx) t = a.t0; if (t < a.t0 || t > a.t1) return null; return Math.abs(p.y - ty(S.task.f(t))) <= tol ? t : null; }
// Punt op de raaklijn bij een klik: vast op de dichtstbijzijnde verticale fijne roosterlijn,
// of op het snijpunt met de t-as of met de onder- of bovenrand van het rooster.
function onLine(p, tol) {
 const a = S.task.ax, eT = 1e-6*(a.t1 - a.t0), eY = 1e-6*(a.y1 - a.y0), c = [];
 const tg = +(Math.round(tOf(p.x)/G.tMin)*G.tMin).toFixed(8); c.push({ t: tg, y: lineY(tg) });
 // ook de snijpunten met de t-as (y = 0) en met de onder- en bovenrand van het rooster
 if (Math.abs(S.m) > 1e-12) for (const yg of new Set([a.y0, a.y1, clampv(0, a.y0, a.y1)])) c.push({ t: S.task.td + (yg - S.task.f(S.task.td))/S.m, y: yg });
 let best = null, bd = Infinity;
 for (const q of c) {
  if (q.t < a.t0 - eT || q.t > a.t1 + eT) continue;
  const d = Math.hypot(tx(q.t) - p.x, ty(q.y) - p.y);
  if (d < bd) { bd = d; best = q; }
 }
 if (!best || bd > tol) return null;
 best.buiten = best.y < a.y0 - eY || best.y > a.y1 + eY;
 return best;
}
cv.addEventListener('pointerdown', e => {
 const p = pos(e), touch = e.pointerType !== 'mouse';
 if (S.anim) { stopAnim(); return; }
 if (S.state === 'place') {
  const t = nearCurve(p, touch ? 36 : 24);
  if (t === null) { warn(S.task.start ? `Klik óp de grafiek, bij het beginpunt (t = 0 ${TU()}).` : `Klik óp de grafiek, bij t = ${fmt(S.task.td, 1)} ${TU()}.`); return; }
  if (Math.abs(tx(t) - tx(S.task.td)) <= (touch ? 18 : 10)) startAim();
  else { S.miss = { x: tx(t), y: ty(S.task.f(t)) }; draw(); warn(`Je klikte bij t ≈ ${fmt(t, 1)} ${TU()}. Zoek t = ${fmt(S.task.td, 1)} ${TU()} op de tijdas en ga recht omhoog naar de grafiek.`); }
 } else if (S.state === 'aim') {
  S.drag = { x: p.x, y: p.y, moved: false }; cv.setPointerCapture(e.pointerId);
  ui();
 } else if (S.state === 'pick') {
  const q = onLine(p, touch ? 40 : 28), a = S.task.ax;
  if (!q) { warn('Klik op je raaklijn, binnen het rooster.'); return; }
  if (q.buiten) { warn('Dit punt van je raaklijn valt buiten het rooster. Kies een ander punt.'); return; }
  if (S.pts.some(r => Math.abs(r.t - q.t) < 1e-9)) { warn('Kies een ander punt dan het eerste.'); return; }
  S.pts.push(q); S.hov2 = null;
  if (S.pts.length === 2) { S.pts.sort((u, v) => u.t - v.t); S.state = 'form'; ui(); draw(); openForm(); return; }
  ui(); draw();
 }
});
cv.addEventListener('pointermove', e => {
 const p = pos(e);
 if (S.state === 'place') { const t = nearCurve(p, 24); if ((t === null) !== (S.hov === null) || t !== null) { S.hov = t; ui(); draw(); } }
 else if (S.state === 'pick') { const q = onLine(p, 28); if (q || S.hov2) { S.hov2 = q; ui(); draw(); } }
 else if (S.state === 'aim' && S.drag) {
  if (!S.drag.moved && Math.hypot(p.x - S.drag.x, p.y - S.drag.y) < 4) return;
  S.drag.moved = true;
  if (!isR()) { setLevel(yOf(p.y)); return; } const q = pivot(), dx = p.x - q.x, dy = q.y - p.y;
  if (Math.hypot(dx, dy) < 14) return;
  setAngle(dx === 0 ? 89.5 : Math.atan(dy/dx)*DEG);
 }
});
cv.addEventListener('pointerleave', () => { if (S.hov !== null || S.hov2) { S.hov = null; S.hov2 = null; ui(); draw(); } });
cv.addEventListener('pointerup', () => { if (S.state === 'aim' && S.drag) { const click = !S.drag.moved; S.drag = null; if (click) lock(); else ui(); } });
cv.addEventListener('pointercancel', () => { S.drag = null; ui(); });
let acc = 0;
cv.addEventListener('wheel', e => {
 if (S.state !== 'aim') return; e.preventDefault();
 acc += e.deltaY*(e.deltaMode === 1 ? 16 : 1);
 while (Math.abs(acc) >= 40) { const d = acc < 0 ? 1 : -1; isR() ? rotate(d*(e.shiftKey ? 0.1 : 0.5)) : move(d, e.shiftKey); acc -= Math.sign(acc)*40; }
}, { passive: false });
const dlg = $('helpdlg');
document.addEventListener('keydown', e => {
 const doel = e.target instanceof Element ? e.target : document.body;
 if (dlg.open || doel.closest('select,input,textarea,.toolmenu')) return;
 if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); stapTerug(); return; }
 if (S.anim) { stopAnim(); return; }
 if (e.key === 'Enter' && doel.closest('button,a,label')) return;
 if (S.state !== 'aim') return;
 const up = e.key === 'ArrowUp' || e.key === 'ArrowRight', dn = e.key === 'ArrowDown' || e.key === 'ArrowLeft';
 if (up || dn) { e.preventDefault(); const d = up ? 1 : -1; isR() ? rotate(d*(e.shiftKey ? 0.1 : 0.5)) : move(d, e.shiftKey); }
 else if (e.key === 'Enter') { e.preventDefault(); lock(); }
});
$('frm').addEventListener('submit', e => { e.preventDefault(); if (S.state !== 'form') return; isR() ? checkRaak() : checkTimmer(); });
$('andere').onclick = () => { if (!isR()) return; S.pts = []; S.state = 'pick'; $('invoer').hidden = true; ui(); draw(); };
$('terug').onclick = stapTerug;
$('min').onclick = () => isR() ? rotate(-0.5) : move(-1); $('plus').onclick = () => isR() ? rotate(0.5) : move(1); $('teken').onclick = lock;
$('opnieuw').onclick = reset; $('volgende').onclick = newTask; $('nieuw').onclick = newTask;
$('exact').onchange = e => { S.exact = e.target.checked; draw(); legenda(); };
$('herhaal').onclick = () => { if (S.opt.self && !S.model) { S.model = true; $('model').checked = true; legenda(); } startAnim(); };
$('model').onchange = e => { S.model = e.target.checked; legenda(); if (S.model && S.opt.stappen) startAnim(); else stopAnim(); draw(); };

/* ---------- uitleg ---------- */
let terugFocus = null;
function openUitleg(deel) {
 terugFocus = document.activeElement;
 if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
 const h = deel && document.getElementById('u-' + deel);
 const bd = dlg;
 if (h) { h.scrollIntoView({ block: 'start' }); h.classList.add('flits'); setTimeout(() => h.classList.remove('flits'), 1600); }
 else bd.scrollTop = 0;
}
$('helpbtn').onclick = () => openUitleg();
$('helpx').onclick = () => dlg.close();
dlg.addEventListener('close', () => { if (terugFocus && terugFocus.focus) terugFocus.focus({ preventScroll: true }); });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.querySelectorAll('nav a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); openUitleg(a.getAttribute('href').replace('#u-', '')); }));
document.addEventListener('click', e => { const a = e.target.closest('a.ulink'); if (!a) return; e.preventDefault(); openUitleg(a.dataset.uitleg); });
document.addEventListener('toolmenu:uitleg', () => openUitleg());
document.addEventListener('toolmenu:opnieuw', () => { S.tally = { raak: { n: 0, sum: 0, top: 0 }, timmer: { n: 0, sum: 0, top: 0 } }; toonTally(); });

/* ---------- keuzes ---------- */
const OPSLAG = 'nh-raaklijn-opties';
const save = () => { try { localStorage.setItem(OPSLAG, JSON.stringify({ soort: S.soort, ...S.opt })); } catch (_) {} };
function syncOpts() {
 $('o_exam_wrap').hidden = S.soort !== 'timmer';
 $('o_hard_wrap').hidden = !S.opt.self;
 $('o_stap_wrap').hidden = S.soort !== 'raak';
}
document.querySelectorAll('input[name=soort]').forEach(r => r.addEventListener('change', () => {
 S.soort = r.value; save(); syncOpts();
 const u = new URL(location.href); u.searchParams.set('soort', S.soort); history.replaceState(null, '', u);
 newTask();
}));
$('o_stap').onchange = e => { S.opt.stappen = e.target.checked; save(); };
for (const [id, k] of [['o_self', 'self'], ['o_exam', 'exam'], ['o_hard', 'hard']]) $(id).onchange = e => {
 S.opt[k] = e.target.checked; save(); syncOpts();
 if (k === 'exam') { ui(); draw(); } else if (k === 'self') { if (S.opt.hard) newTask(); else { reset(); } } else newTask();
};
try { const o = JSON.parse(localStorage.getItem(OPSLAG) || '{}'); for (const k of ['self', 'exam', 'hard', 'stappen']) S.opt[k] = !!o[k]; if (o.soort === 'raak' || o.soort === 'timmer') S.soort = o.soort; } catch (_) {}
const qs = new URLSearchParams(location.search).get('soort');
if (qs === 'raak' || qs === 'timmer') S.soort = qs;
document.querySelector(`input[name=soort][value=${S.soort}]`).checked = true;
$('o_self').checked = S.opt.self; $('o_exam').checked = S.opt.exam; $('o_hard').checked = S.opt.hard; $('o_stap').checked = S.opt.stappen; syncOpts();

leesKleuren();
new MutationObserver(() => { leesKleuren(); if (S.task) { layout(); draw(); } }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
const ro = new ResizeObserver(() => { if (S.task) { leesKleuren(); layout(); draw(); } }); ro.observe(fig);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw());
newTask();
if (location.hash.startsWith('#u-')) openUitleg(location.hash.slice(3));
// Demostand voor schermafbeeldingen (homepage, previewplaatje): ?demo=raak of ?demo=timmer
// tekent meteen een nette raaklijn of zet de lijn op de exacte gemiddelde snelheid.
const demo = new URLSearchParams(location.search).get('demo');
if (demo) {
 for (let i = 0; i < 200; i++) { if (isR() ? !S.task.start && S.task.k === 'xt' && !S.task.hard : !S.task.full && !S.task.hard) break; newTask(); }
 if (isR()) { startAim(); S.m = S.task.df(S.task.td)*1.02; lock(); }
 else { S.level = S.task.vE; lock(); }
}
})();
