// Krachten tekenen: opgaven maken en nakijken. Geen DOM, ook in node te testen.
//
// Alles is in centimeters "op papier": x naar rechts, y naar beneden, hoeken in radialen met de klok mee
// vanaf de x-as (zoals op een canvas). Het vel is 18 bij 11,6 cm.
//
// Een opgave:
//   soort      'richting' | 'optellen' | 'touwen'
//   K          aangrijpingspunt
//   N, eh      1 cm komt overeen met N (eh)
//   gegeven    pijlen die er al staan  {a, l, naam, soort, kant}
//   doel       pijlen die de leerling tekent {a, l, naam, plek, touw, misR, misL}
//   om         hulppijl die mag (de omgeklapte zwaartekracht)
//   hulp       hulplijnen {a, door, naam}; één goede is genoeg
//   grootte    true als de grootte daarna met de schaal wordt uitgerekend
//   decor      gegevens voor de tekening
(function (root) {
'use strict';
const PI = Math.PI, R = PI/180, BREED = 18, HOOG = 11.6;
const MARGE = {hoek: 2, cm: 0.15, begin: 0.2};
let toeval = Math.random;
const zetToeval = f => { toeval = f || Math.random; };
const rnd = (a, b) => a + toeval()*(b - a);
const heel = (a, b) => Math.floor(rnd(a, b + 1));
const kies = l => l[Math.floor(toeval()*l.length)];
const pt = (p, a, l) => ({x: p.x + Math.cos(a)*l, y: p.y + Math.sin(a)*l});
const afst = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const dwars = (p, o, a) => -(p.x - o.x)*Math.sin(a) + (p.y - o.y)*Math.cos(a);
const langs = (p, o, a) => (p.x - o.x)*Math.cos(a) + (p.y - o.y)*Math.sin(a);
const verschil = (a, b) => { let d = ((a - b)/R) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
const som = (p, q) => { const x = Math.cos(p.a)*p.l + Math.cos(q.a)*q.l, y = Math.sin(p.a)*p.l + Math.sin(q.a)*q.l; return {a: Math.atan2(y, x), l: Math.hypot(x, y)}; };
const fmt = (x, d) => { const s = d == null ? String(Math.round(x*100)/100) : x.toFixed(d); return s.replace('.', ',').replace('-', '−'); };
const F = n => `F<sub>${n}</sub>`;
const opVel = (p, m = 0.7) => p.x > m && p.x < BREED - m && p.y > m && p.y < HOOG - m;

/* ---------- opgaven ---------- */
// Lengte die bij een andere, vaak gebruikte schaal hoort: wie de schaal niet leest, neemt 1 cm = 10 N.
function schaalFout(l, N) {
  const w = N === 10 ? [] : [l*N/10];
  return w.filter(x => x > 0.4 && x < 16).map(x => ({l: x, soort: 'schaal', msg: `Je lengte past bij een schaal van 10 per cm. Kijk nog eens naar de schaal in de tekening.`}));
}
function lengte(min, max, N) {      // lengte op een hele millimeter, met een net getal in newton
  for (;;) { const l = heel(min*10, max*10)/10, f = l*N; if (Math.abs(f - Math.round(f)) < 1e-9) return l; }
}
const touwMis = l => ({l, soort: 'touwlengte', msg: 'Je pijl is precies zo lang als het touw. Het touw geeft alleen de richting. De lengte volgt uit de kracht en de schaal.'});

const RICHTING = {
  krat(m) {
    const N = kies([5, 10, 20, 50]), l = lengte(3, 6.5, N), w = heel(15, 50), touw = rnd(2, 7.5);
    const K = {x: m ? 12.5 : 5.5, y: 8.2}, a = m ? -PI + w*R : -w*R;
    return {naam: 'Kist aan een touw', N, eh: 'N', K, decor: {type: 'krat', touw, a, m},
      tekst: `Iemand trekt met een touw aan een kist. De trekkracht is ${fmt(l*N)} N.`,
      vraag: `Teken de trekkracht ${F('trek')} op de kist.`,
      doel: [{a, l, naam: 'trek', plek: 'langs het touw', touw,
        misR: [{a: a + PI, msg: 'Je pijl wijst de verkeerde kant op. Een touw kan alleen trekken, niet duwen.'}, {a: m ? PI : 0, msg: 'Je pijl loopt horizontaal. De trekkracht werkt langs het touw.'}]}]};
  },
  boot(m) {
    const N = kies([2, 5, 10]), l = lengte(3, 6.5, N), w = heel(12, 48)*kies([1, -1]), touw = rnd(2, 7);
    const K = {x: m ? 12.2 : 5.8, y: 5.8}, a = m ? PI + w*R : w*R;
    return {naam: 'Schip aan een sleepkabel', N, eh: 'kN', K, decor: {type: 'boot', touw, a, m},
      tekst: `Een sleepboot trekt aan een schip (bovenaanzicht). De trekkracht is ${fmt(l*N)} kN.`,
      vraag: `Teken de trekkracht ${F('trek')} op het schip.`,
      doel: [{a, l, naam: 'trek', plek: 'langs de kabel', touw,
        misR: [{a: a + PI, msg: 'Je pijl wijst de verkeerde kant op. Een kabel kan alleen trekken, niet duwen.'}, {a: m ? PI : 0, msg: 'Je pijl loopt recht vooruit. De trekkracht werkt langs de kabel.'}]}]};
  },
  zwaarte(m) {
    const N = kies([5, 10, 20, 50]), l = lengte(3, 5.5, N), w = heel(15, 35), K = {x: 9, y: 4.4}, loodrecht = m ? PI/2 + w*R : PI/2 - w*R;
    return {naam: 'Kist op een helling', N, eh: 'N', K, decor: {type: 'helling', w, m, punt: 'midden'},
      tekst: `Een kist staat stil op een helling. De zwaartekracht op de kist is ${fmt(l*N)} N.`,
      vraag: `Teken de zwaartekracht ${F('z')}, vanuit het zwaartepunt.`,
      doel: [{a: PI/2, l, naam: 'z', plek: 'recht naar beneden',
        misR: [{a: PI - loodrecht, msg: 'Je pijl staat loodrecht op de helling. De zwaartekracht wijst altijd recht naar beneden, ook op een helling.'}, {a: loodrecht, msg: 'De zwaartekracht wijst altijd recht naar beneden, ook op een helling.'}, {a: -PI/2, msg: 'Je pijl wijst omhoog. De aarde trekt de kist naar beneden.'}]}]};
  },
  normaal(m) {
    const N = kies([5, 10, 20, 50]), l = lengte(3, 5.5, N), w = heel(15, 35), K = {x: 9, y: 7.2}, a = m ? -PI/2 + w*R : -PI/2 - w*R;
    return {naam: 'Kist op een helling', N, eh: 'N', K, decor: {type: 'helling', w, m, punt: 'onder'},
      tekst: `Een kist staat stil op een helling. De normaalkracht op de kist is ${fmt(l*N)} N.`,
      vraag: `Teken de normaalkracht ${F('n')}, vanuit het contactvlak.`,
      doel: [{a, l, naam: 'n', plek: 'loodrecht op de helling',
        misR: [{a: -PI/2, msg: 'Je pijl staat recht omhoog. De normaalkracht staat loodrecht op het oppervlak, dus hier schuin.'}, {a: a + PI, msg: 'Je pijl wijst de helling in. De helling duwt de kist juist van zich af.'}]}]};
  }
};
function maakRichting() {
  const o = RICHTING[kies(Object.keys(RICHTING))](toeval() < 0.5);
  o.namen = ['trek', 'z', 'n'];
  return o;
}

function maakOptellen() {
  const recht = toeval() < 0.35, water = toeval() < 0.5;
  const N = water ? kies([2, 5, 10]) : kies([5, 10, 20, 50]), eh = water ? 'kN' : 'N', K = {x: rnd(4.5, 7), y: rnd(4.5, 7.5)};
  const a1 = -heel(5, 65)*R, a2 = a1 + (recht ? 90 : heel(35, 115))*R;
  const p1 = {a: a1, l: lengte(2, 5.5, N)}, p2 = {a: a2, l: lengte(2, 5.5, N)}, r = som(p1, p2);
  const t1 = pt(K, p1.a, p1.l), t2 = pt(K, p2.a, p2.l);
  return {naam: water ? 'Twee sleepboten' : 'Twee touwen aan een ring', N, eh, K, recht,
    decor: {type: water ? 'schip2' : 'ring', a: [p1.a, p2.a], touw: [rnd(p1.l + 0.5, p1.l + 2), rnd(p2.l + 0.5, p2.l + 2)]},
    tekst: water ? 'Twee sleepboten trekken aan een schip (bovenaanzicht). Beide krachten zijn op schaal getekend.' : 'Aan een ring trekken twee touwen. Beide krachten zijn op schaal getekend.',
    vraag: `Teken de resultante ${F('res')} met het parallellogram of kop-staart. Je hulplijnen tellen mee.`,
    gegeven: [{...p1, naam: '1', soort: 't', kant: -1}, {...p2, naam: '2', soort: 't', kant: 1}],
    doel: [{...r, naam: 'res', plek: 'langs de diagonaal van het parallellogram',
      misR: [{a: Math.atan2(t2.y - t1.y, t2.x - t1.x), msg: 'Je pijl volgt de verkeerde diagonaal. Dat is het verschil van de krachten, niet de som.'}, {a: Math.atan2(t1.y - t2.y, t1.x - t2.x), msg: 'Je pijl volgt de verkeerde diagonaal. Dat is het verschil van de krachten, niet de som.'}],
      misL: [{l: p1.l + p2.l, soort: 'opgeteld', msg: 'Je hebt de lengtes gewoon opgeteld. Dat mag alleen als de krachten dezelfde kant op wijzen.'}, {l: r.l/2, soort: 'lengte', msg: 'Je pijl stopt halverwege de diagonaal.'}]}],
    hulp: [{a: p1.a, door: t2, naam: `evenwijdig aan ${F('1')}, door de punt van ${F('2')}`}, {a: p2.a, door: t1, naam: `evenwijdig aan ${F('2')}, door de punt van ${F('1')}`}],
    namen: ['res', '1', '2'], grootte: true,
    slot: w => `${F('1')} en ${F('2')} zijn bij elkaar opgeteld ${fmt((p1.l + p2.l)*N)} ${eh}, maar de resultante is kleiner: ongeveer ${fmt(w[0])} ${eh}. De krachten wijzen niet dezelfde kant op.`};
}

function maakTouwen() {
  const v = kies(['lamp', 'lamp', 'bord', 'danser', 'muur']), N = v === 'danser' ? 200 : kies(v === 'bord' ? [20, 50] : [5, 10, 20]), K = {x: 9, y: rnd(5.8, 6.4)};
  let L, Re, h, fz;
  if (v === 'danser') { L = heel(60, 68); Re = L; h = rnd(1.4, 2.4); fz = lengte(2.5, 3.4, N); }
  else if (v === 'muur') { L = heel(25, 50); Re = 90; h = rnd(2.2, 5); fz = lengte(2.5, 4, N); }
  else { L = heel(22, 58); Re = heel(22, 58); h = rnd(1.8, 5.2); fz = lengte(3, 4.4, N); }
  const spiegel = toeval() < 0.5; if (spiegel) [L, Re] = [Re, L];
  const sin = Math.sin((L + Re)*R), wand = 6.5;
  const lang = w => w === 90 ? wand : h/Math.cos(w*R);
  const t = [{a: -PI/2 - L*R, l: fz*Math.sin(Re*R)/sin, touw: lang(L)}, {a: -PI/2 + Re*R, l: fz*Math.sin(L*R)/sin, touw: lang(Re)}];
  const T = pt(K, -PI/2, fz), wat = {lamp: 'Een lamp', bord: 'Een reclamebord', danser: 'Een koorddanser', muur: 'Een lamp'}[v];
  return {naam: {lamp: 'Lamp aan twee touwen', bord: 'Reclamebord aan twee kabels', danser: 'Koorddanser', muur: 'Lamp opzij getrokken'}[v], N, eh: 'N', K,
    decor: {type: 'touwen', wat: v === 'muur' ? 'lamp' : v, muur: v === 'muur', palen: v === 'danser', h, a: t.map(q => q.a), touw: t.map(q => q.touw)},
    tekst: v === 'danser' ? `${wat} staat stil op een koord. Zie het koord als twee touwen. De zwaartekracht is ${fmt(fz*N)} N.` : `${wat} hangt stil. De zwaartekracht is ${fmt(fz*N)} N.`,
    vraag: 'Teken de spankracht in elk touw, met het parallellogram of kop-staart. Je hulplijnen tellen mee.',
    gegeven: [{a: PI/2, l: fz, naam: 'z', soort: 'z', kant: -1}],
    om: {a: -PI/2, l: fz, naam: 'z′'},
    doel: t.map((q, i) => ({a: q.a, l: q.l, naam: 's' + (i + 1), plek: 'langs touw ' + (i + 1), touw: q.touw, misR: [],
      misL: [{l: fz, soort: 'lengte', msg: `Deze pijl is even lang als ${F('z')}. Alleen de resultante van de twee spankrachten is even groot als ${F('z')}.`}, {l: fz/2, soort: 'lengte', msg: `Je hebt ${F('z')} gewoon gehalveerd. Gebruik het parallellogram.`}]})),
    hulp: t.map((q, i) => ({a: q.a, door: T, naam: `evenwijdig aan touw ${i + 1}, door de punt van de omgeklapte ${F('z')}`})),
    namen: ['z′', 's1', 's2'], grootte: true,
    slot: w => `Samen is dat ${fmt(w[0] + w[1])} N, terwijl ${F('z')} = ${fmt(fz*N)} N. Dat klopt: de spankrachten wijzen niet dezelfde kant op, dus je mag de groottes niet gewoon optellen.`};
}

const SOORTEN = {
  richting: {naam: 'Eén kracht', punten: {richting: 1, lengte: 1}, maak: maakRichting},
  optellen: {naam: 'Optellen', punten: {richting: 1, lengte: 1, grootte: 1}, maak: maakOptellen},
  touwen: {naam: 'Twee touwen', punten: {richting: 1, lengte: 1, hulplijn: 1, grootte: 1}, maak: maakTouwen}
};
const ONDERDEEL = {richting: 'Richting', lengte: 'Lengte en schaal', hulplijn: 'Hulplijnen', grootte: 'Grootte berekenen'};

// Deugt de opgave: alles op het vel, en geen foute aanpak die toevallig goed uitkomt?
function deugt(o) {
  for (const p of [...o.gegeven, ...o.doel, ...(o.om ? [o.om] : [])]) if (!opVel(pt(o.K, p.a, p.l))) return false;
  if (o.soort === 'optellen' && !o.decor.touw.every((l, i) => opVel(pt(o.K, o.decor.a[i], l), 0.5))) return false;
  if (o.soort !== 'optellen' && o.doel.some(d => d.touw && !opVel(pt(o.K, d.a, d.touw), 0.5))) return false;
  for (const d of o.doel) {
    if (d.l < 1.2 || d.l > 7) return false;   // de geo is vanaf de 0 tot 7 cm genummerd
    if (d.misL.some(m => Math.abs(m.l - d.l) < 0.45)) return false;
    if (d.misR.some(m => Math.abs(verschil(m.a, d.a)) < 8)) return false;
  }
  return true;
}
function maakOpgave(soort) {
  for (let i = 0; i < 5000; i++) {
    const o = SOORTEN[soort].maak();
    o.soort = soort; o.gegeven = o.gegeven || []; o.hulp = o.hulp || [];
    for (const d of o.doel) d.misL = [...(d.touw ? [touwMis(d.touw)] : []), ...(soort === 'richting' ? schaalFout(d.l, o.N) : []), ...(d.misL || [])];
    if (deugt(o)) return o;
  }
  throw new Error('geen opgave voor ' + soort);
}

/* ---------- nakijken van de tekening ---------- */
// items: {t:'pijl', x, y, a, l, n} en {t:'lijn', x, y, a, l}
// Geeft terug: ok, alleenNaam (constructie goed, naam ontbreekt), cat (per onderdeel goed of niet),
// regels (feedback), fout (items met een fout), soorten (foutsoorten voor het scoreblad), eigen (getekende doelpijlen).
function kijk(o, items) {
  const u = {regels: [], fout: [], soorten: [], cat: {richting: true, lengte: true, hulplijn: true}, eigen: []};
  let naamMis = 0, mis = false;
  const meld = (kop, tekst, goed) => u.regels.push({kop, tekst, goed: !!goed});
  const foutje = (i, soort) => { mis = true; if (i && !u.fout.includes(i)) u.fout.push(i); if (soort && !u.soorten.includes(soort)) u.soorten.push(soort); };
  const pijlen = items.filter(i => i.t === 'pijl');
  let over = pijlen.filter(i => afst(i, o.K) <= MARGE.begin);
  const elders = pijlen.filter(i => !over.includes(i));
  const past = (i, p) => Math.abs(verschil(i.a, p.a)) <= MARGE.hoek && Math.abs(i.l - p.l) <= MARGE.cm;

  // hulppijl: de omgeklapte zwaartekracht
  if (o.om) {
    const i = over.filter(i => Math.abs(verschil(i.a, o.om.a)) <= 15).sort((p, q) => Math.abs(verschil(p.a, o.om.a)) - Math.abs(verschil(q.a, o.om.a)))[0];
    if (i) {
      over = over.filter(x => x !== i);
      const kop = `Omgeklapte ${F('z')}`;
      if (Math.abs(verschil(i.a, o.om.a)) > MARGE.hoek) { foutje(i, 'richting'); u.cat.hulplijn = false; meld(kop, 'Moet recht omhoog wijzen.'); }
      else if (Math.abs(i.l - o.om.l) > MARGE.cm) { foutje(i, 'lengte'); u.cat.hulplijn = false; meld(kop, `Moet even lang zijn als ${F('z')}.`); }
      else if (i.n && i.n !== o.om.naam) { foutje(i, 'naam'); meld(kop, 'De naam klopt niet: welke kracht is dit?'); }
      else if (!i.n) naamMis++;
    }
  } else over = over.filter(i => !o.gegeven.some(p => past(i, p)));   // een gegeven kracht overtrekken mag

  // de gevraagde pijlen
  for (const d of o.doel) {
    const kop = F(d.naam);
    const k = over.map(i => ({i, r: verschil(i.a, d.a)})).sort((p, q) => Math.abs(p.r) - Math.abs(q.r) || Math.abs(p.i.l - d.l) - Math.abs(q.i.l - d.l))
      .filter(x => o.doel.length === 1 || Math.abs(x.r) <= 15)[0];
    if (!k) {
      u.cat.richting = u.cat.lengte = false; mis = true;
      const t = elders.length && o.doel.length === 1 ? elders[elders.length - 1] : null;
      if (t && o.soort === 'optellen') {
        const [p, q] = o.gegeven.map(g => pt(o.K, g.a, g.l)), e = pt(t, t.a, t.l);
        if ((afst(t, p) < 0.35 && afst(e, q) < 0.35) || (afst(t, q) < 0.35 && afst(e, p) < 0.35)) {
          foutje(t, 'verschil'); meld(kop, 'Je pijl loopt van punt naar punt. Dat is het verschil van de krachten, niet de som.'); continue;
        }
      }
      if (t && o.soort === 'richting') { foutje(t, 'begin'); meld(kop, 'Je pijl begint niet in het aangrijpingspunt, de zwarte stip.'); }
      else { foutje(null, o.doel.length > 1 && over.length ? 'richting' : 'begin'); meld(kop, `Ik zie nog geen pijl ${d.plek} die begint in het aangrijpingspunt.`); }
      continue;
    }
    over = over.filter(x => x !== k.i);
    u.eigen.push({doel: d, l: k.i.l});
    const rOk = Math.abs(k.r) <= MARGE.hoek, dl = k.i.l - d.l, lOk = Math.abs(dl) <= MARGE.cm, zin = [];
    if (rOk) zin.push('Richting goed.');
    else {
      u.cat.richting = false; foutje(k.i, 'richting');
      const m = d.misR.find(m => Math.abs(verschil(k.i.a, m.a)) <= 5);
      zin.push(m && Math.abs(k.r) > 5 ? m.msg : Math.abs(k.r) <= 15 ? `Richting: ${fmt(Math.abs(k.r), 0)}° ernaast. Hij moet ${d.plek} lopen.` : `De richting klopt niet. Hij moet ${d.plek} lopen.`);
    }
    if (lOk) zin.push('Lengte goed.');
    else {
      u.cat.lengte = false;
      const m = d.misL.map(m => ({m, e: Math.abs(k.i.l - m.l)})).filter(x => x.e <= (x.m.soort === 'touwlengte' ? 0.25 : MARGE.cm)).sort((p, q) => p.e - q.e)[0];
      foutje(k.i, m ? m.m.soort : 'lengte');
      zin.push(m ? m.m.msg : `Je pijl is te ${dl > 0 ? 'lang' : 'kort'}.` + (o.soort === 'richting' ? ' Hoeveel cm hoort er bij deze kracht?' : o.soort === 'touwen' ? ' De punt ligt waar je hulplijn het touw snijdt (of het verlengde ervan).' : ' De punt ligt waar je hulplijnen elkaar snijden.'));
    }
    if (k.i.n && k.i.n !== d.naam) { foutje(k.i, 'naam'); zin.push('De naam klopt niet: welke kracht is dit?'); }
    else if (!k.i.n) { naamMis++; if (rOk && lOk) zin.push('Zet er nog een naam bij: klik op het vraagteken.'); }
    meld(kop, zin.join(' '), rOk && lOk && k.i.n === d.naam);
  }
  if (over.length) { over.forEach(i => foutje(i, 'extra')); meld('Pijl te veel', o.doel.length > 1 ? 'Deze pijl hoort niet bij een van de touwen. Gum hem weg.' : 'Er staat meer dan één pijl. Gum weg wat je niet bedoelt.'); }

  // hulplijnen: een lijn, of een verschoven pijl bij kop-staart
  if (o.hulp.length) {
    const lijnen = items.filter(i => i.t === 'lijn' || elders.includes(i));
    let goed = 0, fout = 0;
    for (const h of o.hulp) {
      const kand = lijnen.map(i => { let r = verschil(i.a, h.a); if (r > 90) r -= 180; if (r < -90) r += 180; return {i, r, e: Math.abs(dwars(h.door, i, i.a))}; })
        .filter(x => Math.abs(x.r) <= 15).sort((p, q) => Math.abs(p.r) - Math.abs(q.r));
      const b = kand.filter(x => Math.abs(x.r) <= MARGE.hoek).sort((p, q) => p.e - q.e)[0] || kand[0], kop = `Hulplijn ${h.naam}`;
      if (!b) continue;
      if (Math.abs(b.r) > MARGE.hoek) { fout++; foutje(b.i, 'hulplijn'); meld(kop, 'Loopt niet precies evenwijdig.'); }
      else if (b.e > MARGE.cm) { fout++; foutje(b.i, 'hulplijn'); meld(kop, 'Evenwijdig, maar hij gaat niet door die punt.'); }
      else { goed++; meld(kop, 'Goed.', true); }
    }
    if (!goed || fout) u.cat.hulplijn = false;
    if (!goed && !fout) { foutje(null, 'hulplijn'); meld('Hulplijn', `Die ontbreekt nog. Zonder hulplijn weet je niet waar je pijl moet stoppen. Teken er een ${o.hulp[0].naam}.`); }
  }
  u.ok = !mis && !naamMis;
  u.alleenNaam = !mis && naamMis > 0;
  if (u.alleenNaam && !u.regels.some(r => /vraagteken/.test(r.tekst))) meld('Naam', 'Er mist nog een naam: klik op het vraagteken.');
  return u;
}

// De goede constructie als items, om over de tekening te leggen.
function voorbeeld(o) {
  const uit = o.doel.map(d => ({t: 'pijl', ...o.K, a: d.a, l: d.l, n: d.naam}));
  if (o.om) uit.unshift({t: 'pijl', ...o.K, a: o.om.a, l: o.om.l, n: o.om.naam});
  const lijn = (p, q) => uit.push({t: 'lijn', ...p, a: Math.atan2(q.y - p.y, q.x - p.x), l: afst(p, q)});
  if (o.soort === 'touwen') for (const d of o.doel) lijn(o.hulp[0].door, pt(o.K, d.a, d.l));
  if (o.soort === 'optellen') { const T = pt(o.K, o.doel[0].a, o.doel[0].l); for (const h of o.hulp) lijn(h.door, T); }
  return uit;
}

/* ---------- invoer en nakijken van de grootte ---------- */
const SUP = {'⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9','⁺':'+','⁻':'-'};
function leesGetal(raw, eh) {      // getal of null; eh is de eenheid van het vak (N of kN)
  let s = String(raw == null ? '' : raw).replace(/[−‐-―]/g, '-').replace(/\s+/g, '').replace(/^F[a-z0-9]*=/i, '');
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, m => '^' + [...m].map(c => SUP[c]).join(''));
  s = s.replace(/\^\(([^)]*)\)/, '^$1').replace(/[·⋅×xX*]/g, '*').replace(/,/g, '.');
  let f = 1;
  s = s.replace(/(kN|newton|N)$/i, m => { const k = /^kn$/i.test(m); f = k === (eh === 'kN') ? 1 : k ? 1000 : 0.001; return ''; });
  let m, v;
  if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:e([+-]?\d+))?$/i))) v = Number(m[1])*10**(m[2] ? +m[2] : 0);
  else if ((m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\*10\^([+-]?\d+)$/))) v = Number(m[1])*10**(+m[2]);
  else if ((m = s.match(/^([+-]?)10\^([+-]?\d+)$/))) v = Number((m[1] || '') + '1')*10**(+m[2]);
  else return null;
  return isFinite(v) ? v*f : null;
}
// Nakijken tegen de eigen tekening, met 1,5 mm afleesruimte. waarden: één per doel.
function kijkGrootte(o, eigen, waarden) {
  const bij = (w, cm) => Math.abs(w - cm*o.N) <= MARGE.cm*o.N + 1e-9, regels = [], soorten = [];
  let ok = true;
  o.doel.forEach((d, i) => {
    const w = waarden[i], e = eigen.find(q => q.doel === d), l = e ? e.l : d.l;
    let z, s = null;
    if (bij(w, l) || bij(w, d.l)) z = 'Goed.';
    else {
      ok = false; s = 'schaal';
      if (Math.abs(w - l) <= 0.2) { z = `Dit is de lengte in cm. Reken die met de schaal om naar ${o.eh === 'N' ? 'newton' : 'kilonewton'}.`; }
      else if (o.soort === 'optellen' && Math.abs(w - (o.gegeven[0].l + o.gegeven[1].l)*o.N) < 0.02*w) { s = 'opgeteld'; z = `Je hebt ${F('1')} en ${F('2')} opgeteld. Meet de lengte van je resultante op.`; }
      else if (o.doel.length > 1 && eigen.some(q => q.doel !== d && bij(w, q.l))) { s = 'verwisseld'; z = 'Dit hoort bij de andere pijl.'; }
      else z = 'Klopt niet met je tekening. Meet van het aangrijpingspunt tot de punt en vermenigvuldig met de schaal.';
      soorten.push(s);
    }
    regels.push({kop: F(d.naam), tekst: z, goed: !s});
  });
  return {ok, regels, soorten};
}

/* ---------- punten en scoreblad ---------- */
const FOUTEN = {
  touwlengte: ['Pijl zo lang als het touw', 'Het touw geeft alleen de richting. De lengte volgt uit de kracht en de schaal.'],
  richting: ['Verkeerde richting', 'Een kracht in een touw werkt precies langs dat touw. Leg de geodriehoek er goed langs.'],
  schaal: ['De schaal', 'Kijk elke keer hoeveel newton 1 cm is. Van newton naar cm is delen, van cm naar newton is vermenigvuldigen.'],
  lengte: ['Verkeerde lengte', 'Lees de punt van je pijl af met de loep. Bij een constructie ligt de punt op je hulplijn.'],
  hulplijn: ['Hulplijnen', 'Leg de geo langs de kracht of het touw en schuif hem evenwijdig naar de punt van de andere pijl.'],
  opgeteld: ['Groottes gewoon opgeteld', 'Dat mag alleen als krachten dezelfde kant op wijzen.'],
  verschil: ['Van punt naar punt getekend', 'De resultante begint in het aangrijpingspunt.'],
  begin: ['Niet begonnen in het aangrijpingspunt', 'Leg de 0 van de geodriehoek op de zwarte stip.'],
  naam: ['Verkeerde naam', 'Bedenk bij elke pijl welke kracht het is.'],
  extra: ['Pijlen te veel', 'Gum weg wat je niet meer nodig hebt.'],
  verwisseld: ['Krachten verwisseld', 'Kijk welke pijl bij welk touw hoort.']
};
// Een uitslag: {soort, cat: {onderdeel: 1 | 0,5 | 0}, fouten: [foutsoort]}
function telOp(uitslagen) {
  const per = {}, tel = {};
  let punten = 0, max = 0;
  for (const u of uitslagen) {
    for (const [c, p] of Object.entries(SOORTEN[u.soort].punten)) {
      const w = (u.cat[c] || 0)*p; per[c] = per[c] || {punten: 0, max: 0};
      per[c].punten += w; per[c].max += p; punten += w; max += p;
    }
    for (const f of new Set(u.fouten)) { tel[f] = tel[f] || {n: 0, soorten: {}}; tel[f].n++; tel[f].soorten[u.soort] = (tel[f].soorten[u.soort] || 0) + 1; }
  }
  const top = Object.entries(tel).sort((a, b) => b[1].n - a[1].n)[0];
  return {punten, max, procent: max ? Math.round(100*punten/max) : 0, per,
    fout: top ? {id: top[0], n: top[1].n, soort: Object.entries(top[1].soorten).sort((a, b) => b[1] - a[1])[0][0]} : null};
}
const reeksVoor = keuze => keuze === 'mix' ? ['richting', 'richting', 'optellen', 'optellen', 'touwen', 'touwen'] : Array(6).fill(keuze);

const KT = {zetToeval, BREED, HOOG, MARGE, SOORTEN, ONDERDEEL, FOUTEN, maakOpgave, kijk, voorbeeld, leesGetal, kijkGrootte, telOp, reeksVoor, pt, afst, dwars, langs, verschil, som, fmt, F};
if (typeof module !== 'undefined' && module.exports) module.exports = KT; else root.KT = KT;
})(typeof window !== 'undefined' ? window : globalThis);
