// Tekenvlak van Krachten tekenen: ruitjespapier, geodriehoek, loep en het tekenen zelf (canvas).
// Waar je de geo vastpakt bepaalt wat er gebeurt: midden = schuiven, gradenboog = draaien, lange rand = tekenen.
// Alleen het aangrijpingspunt en de 0 van de geo klikken vast. Er staat bewust nergens een lengte of hoek in beeld.
(function () {
'use strict';
const {BREED, HOOG, pt, afst, dwars, langs, voorbeeld} = KT, PI = Math.PI, R = PI/180;
const $ = i => document.getElementById(i), cv = $('vel'), vlak = $('vlak'), g = cv.getContext('2d');
let op = null, items = [], oud = [], nieuw = [], bezig = null, sleep = null, hover = null, tool = 'pijl', weg = false;
let geo = {x: 13, y: 7, a: 0, m: 1}, k = 40, ox = 0, oy = 0, fouten = [], toonVb = false, C = {};
let naWijziging = () => {}, naTool = () => {};

/* ---------- kleuren uit de CSS, zodat licht en donker vanzelf kloppen ---------- */
function leesKleuren() {
  const s = getComputedStyle(document.documentElement);
  for (const n of ['tekenvlak', 't-tekst', 't-lijn', 't-touw', 't-grijs', 't-hulp', 't-water', 't-grond', 't-grondrand', 't-schip', 't-kist', 'k-z', 'k-t', 'k-eigen', 'rooster', 'geo-vlak', 'geo-rand', 'geo-streep', 'geo-boog', 'geo-boog-aan', 'red', 'k-vb', 'k-hulp', 'naamvlak']) C[n] = s.getPropertyValue('--' + n).trim();
}
new MutationObserver(() => { leesKleuren(); teken(); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

/* ---------- tekenhulpjes (alles in cm) ---------- */
function lijn(p, q, kleur, dik, streep = []) {
  g.strokeStyle = kleur; g.lineWidth = dik/k; g.setLineDash(streep.map(x => x/k));
  g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke(); g.setLineDash([]);
}
function vorm(punten, vul, rand, dik = 2) {
  g.beginPath(); punten.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (vul) { g.fillStyle = vul; g.fill(); } if (rand) { g.strokeStyle = rand; g.lineWidth = dik/k; g.stroke(); }
}
function rond(x, y, r, vul, rand, dik = 2) { g.beginPath(); g.arc(x, y, r, 0, 2*PI); if (vul) { g.fillStyle = vul; g.fill(); } if (rand) { g.strokeStyle = rand; g.lineWidth = dik/k; g.stroke(); } }
function pijl(p, a, l, kleur, dik) {
  const q = pt(p, a, l), kop = Math.min(.32, l*.6), b = pt(q, a, -kop);
  g.lineCap = 'butt'; lijn(p, b, kleur, dik);
  const e = pt(b, a + PI/2, .13), f = pt(b, a - PI/2, .13); vorm([[q.x, q.y], [e.x, e.y], [f.x, f.y]], kleur);
}
// Tekst wordt groot gezet en verkleind: canvas rekent slecht met lettergroottes onder 1.
function tekst(s, x, y, kleur, m = .4, lijnuit = 'center', font = "'Space Grotesk',sans-serif") {
  g.save(); g.translate(x, y); g.scale(.01, .01); g.font = `600 ${m*100}px ${font}`; g.textAlign = lijnuit; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = C.tekenvlak; g.strokeText(s, 0, 0); g.fillStyle = kleur; g.fillText(s, 0, 0);
  const b = g.measureText(s).width/100; g.restore(); return b;
}
function label(p, n, rest, kleur, rechts) {      // F met index, eventueel "= 40 N"
  const m = .44, breed = .27 + n.length*.155 + (rest ? .15 + rest.length*.225 : 0); let x = rechts ? p.x : p.x - breed;
  x += tekst('F', x, p.y, kleur, m, 'left') + .02; x += tekst(n, x, p.y + .14, kleur, .29, 'left');
  if (rest) tekst(rest, x + .12, p.y, kleur, .4, 'left');
}
// plaats van de naam: naast de punt, aan de kant met de meeste ruimte
function naamPlek(i, kant) {
  const q = pt(pt(i, i.a, i.l), i.a, -.25);
  const n = kant ? i.a + kant*PI/2 : [i.a + PI/2, i.a - PI/2].sort((a, b) => Math.abs(Math.sin(a) - Math.sin(b)) < .3 ? Math.cos(b) - Math.cos(a) : Math.sin(b) - Math.sin(a))[0];
  return {...pt(q, n, .6), rechts: Math.cos(n) >= -.05};
}

/* ---------- de situatie ---------- */
function plafond(y, x0 = 1, x1 = 17) { for (let x = x0; x < x1 - .1; x += .5) lijn({x, y}, {x: x + .3, y: y - .3}, C['t-hulp'], 1.5); lijn({x: x0, y}, {x: x1, y}, C['t-lijn'], 4); }
function schip(x, y, l, b, kleur, a = 0) {        // bovenaanzicht, boeg naar rechts
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-l, -b); g.lineTo(-b*1.4, -b); g.quadraticCurveTo(-b*.3, -b*.8, 0, 0); g.quadraticCurveTo(-b*.3, b*.8, -b*1.4, b); g.lineTo(-l, b); g.closePath();
  g.fillStyle = kleur; g.fill(); g.strokeStyle = C['t-lijn']; g.lineWidth = 1.5/k; g.stroke(); g.restore();
}
const DECOR = {
  krat(d, K) {
    const s = d.m ? 1 : -1, y = K.y + .9; vorm([[.6, y], [17.4, y], [17.4, y + .45], [.6, y + .45]], C['t-grond']); lijn({x: .6, y}, {x: 17.4, y}, C['t-grondrand'], 2.5);
    vorm([[K.x, K.y - .9], [K.x + s*2.4, K.y - .9], [K.x + s*2.4, y], [K.x, y]], C['t-kist'], C['t-grondrand']);
    const e = pt(K, d.a, d.touw); lijn(K, e, C['t-touw'], 2.5); rond(e.x, e.y, .16, C.tekenvlak, C['t-touw'], 2.5);
  },
  boot(d, K) {
    vorm([[-9, -9], [27, -9], [27, 21], [-9, 21]], C['t-water']); rooster();
    schip(K.x, K.y, 3.6, .9, C['t-schip'], d.m ? PI : 0); const e = pt(K, d.a, d.touw); lijn(K, e, C['t-touw'], 2.5); schip(e.x + Math.cos(d.a)*1.3, e.y + Math.sin(d.a)*1.3, 1.3, .38, C['k-t'], d.a);
  },
  schip2(d, K) {
    vorm([[-9, -9], [27, -9], [27, 21], [-9, 21]], C['t-water']); rooster(); schip(K.x, K.y, 3.4, .9, C['t-schip'], (d.a[0] + d.a[1])/2);
    d.a.forEach((a, i) => { const e = pt(K, a, d.touw[i]); lijn(K, e, C['t-touw'], 2); });
  },
  ring(d, K) { d.a.forEach((a, i) => lijn(K, pt(K, a, d.touw[i]), C['t-touw'], 2)); rond(K.x, K.y, .3, null, C['t-lijn'], 4); },
  helling(d, K) {
    const h = (d.m ? 1 : -1)*d.w*R, o = d.punt === 'onder' ? K : pt(K, h + PI/2, .8), a = pt(o, h, -5), b = pt(o, h, 5), y = Math.max(a.y, b.y);
    vorm([[a.x, a.y], [b.x, b.y], a.y < b.y ? [a.x, y] : [b.x, y]], C['t-grond'], C['t-grondrand'], 2.5);
    g.save(); g.translate(o.x, o.y); g.rotate(h); vorm([[-1.2, -1.6], [1.2, -1.6], [1.2, 0], [-1.2, 0]], C['t-kist'], C['t-grondrand']); g.restore();
  },
  touwen(d, K) {
    const top = K.y - d.h;
    if (d.palen) { const e = d.a.map((a, i) => pt(K, a, d.touw[i])); for (const p of e) vorm([[p.x - .12, p.y - .2], [p.x + .12, p.y - .2], [p.x + .12, 11], [p.x - .12, 11]], C['t-grijs']); for (const p of e) lijn({x: p.x - .6, y: 11}, {x: p.x + .6, y: 11}, C['t-grondrand'], 4); }
    else plafond(top);
    d.a.forEach((a, i) => {
      const e = pt(K, a, d.touw[i]); lijn(K, e, C['t-touw'], 2.5);
      if (d.muur && Math.abs(Math.sin(a)) < .01) { const s = Math.cos(a) > 0 ? 1 : -1; for (let y = top; y < 9.4; y += .5) lijn({x: e.x, y: y + .3}, {x: e.x + s*.3, y}, C['t-hulp'], 1.5); lijn({x: e.x, y: top}, {x: e.x, y: 9.6}, C['t-lijn'], 4); }
    });
    if (d.wat === 'lamp') { rond(K.x, K.y + .5, .33, '#ffd34d'); vorm([[K.x - .5, K.y + .4], [K.x + .5, K.y + .4], [K.x + .18, K.y], [K.x - .18, K.y]], C['t-lijn']); }
    if (d.wat === 'bord') { vorm([[K.x - 1.5, K.y + .35], [K.x + 1.5, K.y + .35], [K.x + 1.5, K.y + 1.35], [K.x - 1.5, K.y + 1.35]], C['t-kist'], C['t-grondrand']); vorm([[K.x - .5, K.y + .35], [K.x, K.y], [K.x + .5, K.y + .35]], null, C['t-lijn'], 2); }
    if (d.wat === 'danser') { rond(K.x, K.y - 1.75, .24, C['t-lijn']); for (const [x, y, u, v] of [[0, -1.5, 0, -.75], [0, -.75, -.2, 0], [0, -.75, .2, 0], [-1.1, -1.15, 1.1, -1.25]]) lijn({x: K.x + x, y: K.y + y}, {x: K.x + u, y: K.y + v}, C['t-lijn'], 5); }
    d.a.forEach((a, i) => {
      const vlakbij = Math.abs(Math.sin(a)) < .01, e = pt(K, a, d.touw[i]*(vlakbij ? .8 : 1)), s = Math.cos(a) < 0 ? -1 : 1;
      tekst('touw ' + (i + 1), vlakbij ? e.x : e.x + s*.9, vlakbij ? e.y - .4 : e.y + .42, C['t-tekst'], .36);
    });
  }
};
function rooster() {
  const x0 = -ox/k, y0 = -oy/k, x1 = BREED - x0, y1 = HOOG - y0;
  for (let x = Math.ceil(x0*2)/2; x < x1; x += .5) lijn({x, y: y0}, {x, y: y1}, C.rooster, 1);
  for (let y = Math.ceil(y0*2)/2; y < y1; y += .5) lijn({x: x0, y}, {x: x1, y}, C.rooster, 1);
}
function schaal() {
  const y = 11.15, w = op.N >= 100 ? .3 : 0; lijn({x: .6, y}, {x: 1.6, y}, C['t-tekst'], 3.5); lijn({x: .6, y: y - .1}, {x: .6, y: y + .1}, C['t-tekst'], 2); lijn({x: 1.6, y: y - .1}, {x: 1.6, y: y + .1}, C['t-tekst'], 2);
  tekst('1 cm', .6, y - .42, C['t-tekst'], .4, 'left'); tekst(op.N + ' ' + op.eh, 2.05, y - .42, C['t-tekst'], .4, 'left');
  for (const [a, b, c, e] of [[0, 0, .26, 0], [0, .11, .26, .11], [.04, -.09, .13, -.21], [.13, -.21, .22, -.09]]) lijn({x: 1.65 + a, y: y - .44 + b}, {x: 1.65 + c, y: y - .44 + e}, C['t-tekst'], 1.8);
}

/* ---------- geodriehoek ---------- */
function tekenGeo() {
  const o = geo, s = o.m, spleet = 3/k, h = hover && hover.z;
  g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.scale(1, s); g.translate(0, spleet);   // de lijn komt langs de geo, niet eronder
  vorm([[-8, 0], [8, 0], [0, 8]], C['geo-vlak'], C['geo-rand'], 1.5);
  g.strokeStyle = C['geo-streep'];
  for (let i = -70; i <= 70; i++) { g.lineWidth = (i % 10 ? .8 : 1.4)/k; g.beginPath(); g.moveTo(i/10, 0); g.lineTo(i/10, i % 10 ? i % 5 ? .14 : .22 : .32); g.stroke(); }
  g.strokeStyle = h === 'draai' ? C['geo-boog-aan'] : C['geo-boog']; g.lineWidth = .85; g.beginPath(); g.arc(0, 0, 3.35, .02, PI - .02); g.stroke();
  for (let d = 10; d <= 170; d += 10) lijn(pt({x: 0, y: 0}, d*R, 3.15), pt({x: 0, y: 0}, d*R, 3.55), C['geo-streep'], 1);
  lijn({x: 0, y: 0}, {x: 0, y: 2.9}, C['geo-boog-aan'], 1);
  for (let i = -7; i <= 7; i++) { g.save(); g.translate(i, .55); g.scale(1, s); if (Math.cos(o.a) < -.01) g.rotate(PI);
    g.scale(.01, .01); g.font = "600 34px 'Space Grotesk',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C['geo-streep']; g.fillText(Math.abs(i), 0, 0); g.restore(); }
  if (h === 'rand') { const kl = tool === 'lijn' ? C['k-hulp'] : C['k-eigen']; lijn({x: -8, y: -spleet}, {x: 8, y: -spleet}, kl, 3); rond(hover.x, -spleet, .12, kl); }
  g.restore();
}

/* ---------- het hele beeld ---------- */
function teken() {
  if (!op) return;
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width) return;
  const w = Math.round(r.width*d), h = Math.round(r.height*d); if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
  k = Math.min(r.width/BREED, r.height/HOOG); ox = (r.width - BREED*k)/2; oy = (r.height - HOOG*k)/2;
  g.setTransform(d*k, 0, 0, d*k, d*ox, d*oy); beeld(); loep();
}
function beeld() {
  const x0 = -ox/k, y0 = -oy/k, K = op.K; g.fillStyle = C.tekenvlak; g.fillRect(x0, y0, BREED - 2*x0, HOOG - 2*y0);
  rooster(); DECOR[op.decor.type](op.decor, K); schaal();
  for (const p of op.gegeven) {
    const kl = C['k-' + p.soort], q = {...K, ...p}, l = naamPlek(q, p.kant); pijl(K, p.a, p.l, kl, 4);
    label(l, p.naam, p.naam === 'z' ? `= ${KT.fmt(p.l*op.N)} ${op.eh}` : '', kl, l.rechts);
  }
  g.lineCap = 'round'; g.globalAlpha = .3; for (const i of fouten) if (items.includes(i)) lijn(i, pt(i, i.a, i.l), C.red, 18); g.globalAlpha = 1; g.lineCap = 'butt';
  if (toonVb) { g.globalAlpha = .55; for (const i of voorbeeld(op)) i.t === 'pijl' ? pijl(i, i.a, i.l, C['k-vb'], 8) : lijn(i, pt(i, i.a, i.l), C['k-vb'], 3, [7, 6]); g.globalAlpha = 1; }
  const gum = i => hover && hover.z === 'gum' && hover.i === i;
  for (const i of items) i.t === 'pijl' ? pijl(i, i.a, i.l, gum(i) ? C.red : C['k-eigen'], 4) : lijn(i, pt(i, i.a, i.l), gum(i) ? C.red : C['k-hulp'], gum(i) ? 4 : 2, [7, 6]);
  for (const i of items) if (i.t === 'pijl') { const q = naamPlek(i); if (i.n) label(q, i.n, '', C['k-eigen'], q.rechts); else { rond(q.x, q.y, .27, C.naamvlak, C['k-eigen'], 1.5); g.save(); g.translate(q.x, q.y + .02); g.scale(.01, .01); g.font = "700 36px 'Space Grotesk',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C['k-eigen']; g.fillText('?', 0, 0); g.restore(); } }
  if (!weg) tekenGeo();
  if (bezig) bezig.t === 'lijn' ? lijn(bezig, pt(bezig, bezig.a, bezig.l), C['k-hulp'], 2.5) : pijl(bezig, bezig.a, Math.max(.05, bezig.l), C['k-eigen'], 4);
  rond(K.x, K.y, .1, C['t-tekst']);
  const q = bezig ? pt(bezig, bezig.a, bezig.l) : hover && hover.streep ? hover.q : null;   // streepje over de schaalverdeling
  if (q) lijn(q, pt(q, geo.a + geo.m*PI/2, .42), C.meet || C['k-eigen'], 1.5);
}
// Loep bij de pijlpunt en bij het aflezen: vergroot, maar noemt geen getal.
function loep() {
  if (bezig ? bezig.l < .1 : !(hover && hover.z === 'loep')) return;
  const q = bezig ? pt(bezig, bezig.a, bezig.l) : hover.q, r = 1.5, z = 3, x0 = -ox/k + r + .1, x1 = BREED + ox/k - r - .1, y0 = -oy/k + r + .1, y1 = HOOG + oy/k - r - .1;
  const plek = h => { const c = pt(q, h, 2.3); return {x: Math.max(x0, Math.min(x1, c.x)), y: Math.max(y0, Math.min(y1, c.y))}; };
  let c = null; for (const h of [-PI/2, -PI/4, -PI*3/4, PI/2]) { const p = plek(geo.a + h*geo.m); if (!c || afst(p, q) > afst(c, q) + .05) c = p; if (afst(c, q) > r + .3) break; }
  g.save(); g.beginPath(); g.arc(c.x, c.y, r, 0, 2*PI); g.clip(); g.translate(c.x, c.y); g.scale(z, z); g.translate(-q.x, -q.y); beeld(); g.restore(); rond(c.x, c.y, r, null, C['t-tekst'], 3);
}

/* ---------- bewerken ---------- */
const bewaar = () => { oud.push(items); nieuw = []; };
function gewijzigd() { fouten = []; $('naam').hidden = true; knoppen(); teken(); naWijziging(); }
function terug() { if (bezig) { bezig = null; teken(); return; } if (!oud.length) return; nieuw.push(items); items = oud.pop(); gewijzigd(); }
function vooruit() { if (!nieuw.length) return; oud.push(items); items = nieuw.pop(); gewijzigd(); }
function wis() { if (!items.length) return; bewaar(); items = []; gewijzigd(); }
function klaar() {
  const b = bezig; bezig = null; if (b.l < .2) { teken(); return; }
  const i = {t: b.t, x: b.x, y: b.y, a: b.a, l: b.l}; bewaar(); items = [...items, i]; gewijzigd(); if (i.t === 'pijl') vraagNaam(i);
}
function zetTool(t) { tool = t; hover = null; bezig = null; $('naam').hidden = true; knoppen(); teken(); naTool(t, weg); }
function zetWeg(w) { weg = w; hover = null; knoppen(); teken(); naTool(tool, weg); }
function klap() { geo.m *= -1; zetWeg(false); }
function knoppen() {
  document.querySelectorAll('#strip [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tool));
  $('terug').disabled = !oud.length; $('vooruit').disabled = !nieuw.length; $('wis').disabled = !items.length;
  $('geoweg').setAttribute('aria-pressed', weg); $('geoweg').querySelector('span').textContent = weg ? 'Geo terug' : 'Geo weg';
}
function vraagNaam(i) {
  const e = $('naam'), q = naamPlek(i), r = vlak.getBoundingClientRect();
  e.innerHTML = op.namen.map(n => `<button type="button" data-n="${n}">F<sub>${n}</sub></button>`).join(''); e.hidden = false; e.item = i;
  e.style.left = Math.max(6, Math.min(r.width - e.offsetWidth - 6, ox + q.x*k - e.offsetWidth/2)) + 'px';
  const onder = oy + q.y*k + .4*k; e.style.top = (onder + e.offsetHeight > r.height - 6 ? oy + q.y*k - .4*k - e.offsetHeight : onder) + 'px';
}
$('naam').addEventListener('click', e => { const b = e.target.closest('button'), i = $('naam').item; if (!b || !items.includes(i)) return; bewaar(); items = items.map(x => x === i ? {...i, n: b.dataset.n} : x); gewijzigd(); });

/* ---------- waar pak je iets vast? minstens 40 px voor grepen, 28 px voor lijnen ---------- */
function zone(p, pak) {
  if (tool === 'gum') {
    let b = null; const m = Math.max(.3, 14/k);
    for (const i of items) { const s = langs(p, i, i.a), d = s < 0 ? afst(p, i) : s > i.l ? afst(p, pt(i, i.a, i.l)) : Math.abs(dwars(p, i, i.a)); if (d < m && (!b || d < b.d)) b = {z: 'gum', i, d}; }
    if (b) return b;
  } else { const i = items.find(i => i.t === 'pijl' && afst(p, naamPlek(i)) < Math.max(.36, 20/k)); if (i) return {z: 'naam', i}; }
  const x = langs(p, geo, geo.a), y = dwars(p, geo, geo.a)*geo.m, m = Math.max(0, 20/k - .48), rand = y > -.6 - m && y < .35 + m && Math.abs(x) < 8;
  // met de muis vergroot de loep al bij aanwijzen; vastpakken gaat dan over de geo die eronder ligt
  if (tool === 'loep' && !(pak && !rand)) {
    if (!weg && rand) return {z: 'loep', q: pt(geo, geo.a, x), streep: true};
    const q = [...op.gegeven.map(v => pt(op.K, v.a, v.l)), ...items.filter(i => i.t === 'pijl').map(i => pt(i, i.a, i.l))].find(q => afst(p, q) < .5); if (q) return {z: 'loep', q};
  }
  if (weg) return null;
  if (rand && (tool === 'pijl' || tool === 'lijn')) return {z: 'rand', x: Math.abs(x) < .3 ? 0 : x};
  const r = Math.hypot(x, y), n = Math.max(0, 20/k - .48);
  if (y > .35 && r > 2.87 - n && r < 3.83 + n) return {z: 'draai'};
  return y > -.3 && y < 8 - Math.abs(x) ? {z: 'schuif'} : null;
}
function zetGeo(x, y) { geo.x = Math.max(0, Math.min(BREED, x)); geo.y = Math.max(0, Math.min(HOOG, y)); }   // de 0 blijft in beeld

/* ---------- muis, vinger, trackpad ---------- */
const pos = e => { const r = cv.getBoundingClientRect(); return {x: (e.clientX - r.left - ox)/k, y: (e.clientY - r.top - oy)/k}; };
let vinger = null;
cv.addEventListener('pointerdown', e => {
  if (!op || e.button || vinger !== null) return; vinger = e.pointerId; cv.setPointerCapture(e.pointerId); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  $('naam').hidden = true; const p = pos(e), z = zone(p, e.pointerType === 'mouse') || zone(p); if (!z) return;
  if (z.z === 'naam') return vraagNaam(z.i);
  if (z.z === 'gum') { bewaar(); items = items.filter(i => i !== z.i); hover = null; return gewijzigd(); }
  if (z.z === 'loep') { hover = z; sleep = {loep: true}; }
  else if (z.z === 'rand') { bezig = {t: tool, ...pt(geo, geo.a, z.x), a: geo.a, l: 0}; hover = null; cv.style.cursor = 'none'; }
  else if (z.z === 'draai') { sleep = {draai: Math.atan2(p.y - geo.y, p.x - geo.x) - geo.a}; hover = z; }
  else { sleep = {dx: geo.x - p.x, dy: geo.y - p.y}; cv.style.cursor = 'grabbing'; }
  teken();
});
cv.addEventListener('pointermove', e => {
  if (!op) return; const p = pos(e);
  if (vinger === null) { hover = zone(p); cv.style.cursor = !hover ? 'default' : {schuif: 'grab', draai: 'ew-resize', gum: 'pointer', naam: 'pointer'}[hover.z] || 'crosshair'; return teken(); }
  if (e.pointerId !== vinger) return;
  if (sleep) {
    if (sleep.loep) { const z = zone(p); if (z && z.z === 'loep') hover = z; }
    else if ('draai' in sleep) geo.a = Math.atan2(p.y - geo.y, p.x - geo.x) - sleep.draai;
    else { zetGeo(p.x + sleep.dx, p.y + sleep.dy); if (afst(geo, op.K) < .25) { geo.x = op.K.x; geo.y = op.K.y; } }
  } else if (bezig) { const s = Math.max(-8, Math.min(8, langs(p, geo, geo.a))) - langs(bezig, geo, geo.a); bezig.l = Math.abs(s); bezig.a = s < 0 ? geo.a + PI : geo.a; }
  else return;
  teken();
});
function los(e) { if (e.pointerId !== vinger) return; vinger = null; cv.style.cursor = 'default'; if (sleep && !sleep.loep) hover = null; sleep = null; if (e.type === 'pointercancel') bezig = null; if (bezig) klaar(); else teken(); }
cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
cv.addEventListener('pointerleave', e => { if (hover && e.pointerType === 'mouse' && vinger === null) { hover = null; teken(); } });
// Geen veeggebaren van de browser: die slikken anders de volgende tik op een knop in.
for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, e => e.preventDefault(), {passive: false});
// Twee vingers op het trackpad (of het scrollwiel) draait de geo.
cv.addEventListener('wheel', e => { if (!op || weg || bezig) return; e.preventDefault(); if (!e.ctrlKey) { geo.a += Math.max(-3, Math.min(3, e.deltaY*.04))*R; teken(); } }, {passive: false});

/* ---------- knoppen en toetsen ---------- */
$('strip').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) zetTool(b.dataset.t); });
$('terug').onclick = terug; $('vooruit').onclick = vooruit; $('wis').onclick = wis; $('klap').onclick = klap; $('geoweg').onclick = () => zetWeg(!weg);
addEventListener('keydown', e => {
  if (!op || cv.offsetParent === null || e.altKey || e.target.closest('input,dialog,.toolmenu')) return;
  const t = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) { if (t === 'z' || t === 'y') { e.preventDefault(); t === 'y' || e.shiftKey ? vooruit() : terug(); } return; }
  if (t === 'escape') { bezig = null; $('naam').hidden = true; return teken(); }
  if (bezig) return;
  const d = e.shiftKey ? .02 : .1, w = {arrowleft: [-d, 0], arrowright: [d, 0], arrowup: [0, -d], arrowdown: [0, d]}[t], n = {p: 'pijl', h: 'lijn', g: 'gum', l: 'loep'}[t];
  if (w && !weg) { zetGeo(geo.x + w[0], geo.y + w[1]); teken(); } else if ((t === 'q' || t === 'e') && !weg) { geo.a += (t === 'q' ? -1 : 1)*(e.shiftKey ? .2 : 1)*R; teken(); }
  else if (n) zetTool(n); else if (t === 'f') klap(); else if (t === 'v') zetWeg(!weg); else return;
  e.preventDefault();
});
new ResizeObserver(teken).observe(vlak);
if (document.fonts) document.fonts.ready.then(teken);
leesKleuren();

window.Tekenvlak = {
  nieuw(o) { op = o; items = []; oud = []; nieuw = []; bezig = sleep = hover = null; fouten = []; toonVb = false; weg = false; geo = {x: o.K.x < 8 ? 13 : 5, y: 3.6, a: 0, m: -1}; zetTool('pijl'); },
  items: () => items, zetTool, opWijziging(f) { naWijziging = f; }, opTool(f) { naTool = f; },
  toonFouten(l) { fouten = l; teken(); }, toonVoorbeeld(j) { toonVb = j; teken(); },
  _test: {pos: p => { const r = cv.getBoundingClientRect(); return [r.left + ox + p.x*k, r.top + oy + p.y*k]; }, geo: v => { if (v) { Object.assign(geo, v); teken(); } return {...geo}; }, zet(l) { bewaar(); items = l; gewijzigd(); }, k: () => k, op: () => op}
};
})();
