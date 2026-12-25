// Tests voor de rekenkern van Krachten tekenen.
// Draaien met: npm run test:tekenen
const test = require('node:test');
const assert = require('node:assert');
const K = require('../js/opgaven.js');
const R = Math.PI/180;
function zaad(n) { let s = n >>> 0; return () => { s = (s*1664525 + 1013904223) >>> 0; return s/2**32; }; }
function alle(f, soorten = Object.keys(K.SOORTEN)) {
  K.zetToeval(zaad(11));
  for (const s of soorten) for (let i = 0; i < 400; i++) f(K.maakOpgave(s), s);
  K.zetToeval(null);
}
const vec = p => [Math.cos(p.a)*p.l, Math.sin(p.a)*p.l];
const wijzig = (items, i, w) => items.map((x, j) => j === i ? {...x, ...w} : x);
const doelIndex = (o, n = 0) => (o.om ? 1 : 0) + n;

test('natuurkunde: krachten kloppen, los van de formules nagerekend', () => {
  alle(o => {
    if (o.soort === 'touwen') {   // evenwicht: spankrachten + zwaartekracht = 0
      const v = [...o.doel, ...o.gegeven].map(vec);
      assert.ok(Math.abs(v.reduce((s, q) => s + q[0], 0)) < 1e-9 && Math.abs(v.reduce((s, q) => s + q[1], 0)) < 1e-9, o.naam);
      assert.ok(o.doel.every(d => Math.sin(d.a) < 1e-9), 'een touw trekt nooit naar beneden');
    }
    if (o.soort === 'optellen') {
      const [p, q] = o.gegeven.map(vec), r = vec(o.doel[0]);
      assert.ok(Math.abs(p[0] + q[0] - r[0]) < 1e-9 && Math.abs(p[1] + q[1] - r[1]) < 1e-9);
    }
    if (o.decor.type === 'helling') {   // F_n loodrecht op de helling, F_z recht omlaag
      const h = (o.decor.m ? 1 : -1)*o.decor.w*R, d = o.doel[0];
      if (d.naam === 'n') assert.ok(Math.abs(Math.cos(d.a - h)) < 1e-9 && Math.sin(d.a) < 0);
      else assert.ok(Math.abs(d.a - Math.PI/2) < 1e-9);
    }
  });
});

test('elke opgave: het voorbeeld is goed, met beide of met één hulplijn', () => {
  alle(o => {
    const v = K.voorbeeld(o), u = K.kijk(o, v);
    assert.ok(u.ok, o.naam + ' ' + JSON.stringify(u.regels));
    if (o.hulp.length) {
      const l = v.filter(i => i.t === 'lijn');
      for (const weg of l) assert.ok(K.kijk(o, v.filter(i => i !== weg)).ok, 'kop-staart met één hulplijn');
      const zonder = K.kijk(o, v.filter(i => i.t !== 'lijn'));
      assert.ok(!zonder.ok && !zonder.cat.hulplijn && zonder.soorten.includes('hulplijn'));
    }
    assert.ok(!K.kijk(o, []).ok);
    assert.doesNotMatch(o.tekst + o.vraag + JSON.stringify(u.regels), /NaN|undefined|Infinity/);
  });
});

test('elke pijl past langs de geo: hoogstens 7 cm vanaf de 0', () => {
  alle(o => { for (const p of [...o.doel, ...o.gegeven, ...(o.om ? [o.om] : [])]) assert.ok(p.l <= 7 + 1e-9, o.naam + ' ' + p.l); });
});

test('getallen op het scherm horen precies bij de getekende lengte', () => {
  alle(o => {
    for (const p of o.gegeven) assert.ok(Math.abs(p.l*o.N - Math.round(p.l*o.N)) < 1e-9);
    if (o.soort === 'richting') assert.ok(o.tekst.includes(' ' + K.fmt(o.doel[0].l*o.N) + ' '), o.tekst);
  });
});

test('een bekende denkfout wordt nooit goed gerekend en krijgt de juiste melding', () => {
  alle(o => {
    const v = K.voorbeeld(o);
    o.doel.forEach((d, n) => {
      const i = doelIndex(o, n);
      for (const m of d.misL) {
        const u = K.kijk(o, wijzig(v, i, {l: m.l}));
        assert.ok(!u.ok && !u.cat.lengte && u.cat.richting, o.naam + ' ' + m.soort);
      }
      if (d.touw) assert.ok(K.kijk(o, wijzig(v, i, {l: d.touw})).soorten.includes('touwlengte'), 'touwlengte');
      for (const m of d.misR) {
        const u = K.kijk(o, wijzig(v, i, {a: m.a}));
        assert.ok(!u.ok && !u.cat.richting && u.regels.some(r => r.tekst.includes(m.msg)), o.naam + ' ' + m.msg);
      }
    });
  });
});

test('marges: 1,5° en 1 mm mag, 3° en 3 mm niet', () => {
  alle(o => {
    const v = K.voorbeeld(o), i = doelIndex(o), {a, l} = v[i];
    assert.ok(K.kijk(o, wijzig(v, i, {a: a + 1.5*R, l: l + 0.1})).ok);
    assert.ok(!K.kijk(o, wijzig(v, i, {a: a + 3*R})).cat.richting);
    assert.ok(!K.kijk(o, wijzig(v, i, {l: l - 0.3})).cat.lengte);
  });
});

test('hulplijnen: scheef of naast de punt is fout', () => {
  alle(o => {
    const v = K.voorbeeld(o), i = v.findIndex(x => x.t === 'lijn');
    assert.ok(!K.kijk(o, wijzig(v, i, {a: v[i].a + 4*R})).cat.hulplijn);
    const p = K.pt(v[i], v[i].a + Math.PI/2, 0.4);
    assert.ok(!K.kijk(o, wijzig(v, i, p)).cat.hulplijn);
  }, ['optellen', 'touwen']);
});

test('kop-staart met een verschoven pijl telt als hulplijn; van punt naar punt is het verschil', () => {
  alle(o => {
    const [p, q] = o.gegeven, t1 = K.pt(o.K, p.a, p.l), t2 = K.pt(o.K, q.a, q.l), res = K.voorbeeld(o)[0];
    assert.ok(K.kijk(o, [res, {t: 'pijl', ...t1, a: q.a, l: q.l, n: '2'}]).ok);
    const u = K.kijk(o, [{t: 'pijl', ...t1, a: Math.atan2(t2.y - t1.y, t2.x - t1.x), l: K.afst(t1, t2)}]);
    assert.ok(!u.ok && u.soorten.includes('verschil'));
  }, ['optellen']);
});

test('namen: vergeten is geen fout, verkeerd wel; een pijl te veel ook', () => {
  alle(o => {
    const v = K.voorbeeld(o), i = doelIndex(o);
    const zonder = K.kijk(o, wijzig(v, i, {n: undefined}));
    assert.ok(zonder.alleenNaam && !zonder.ok && zonder.regels.some(r => /vraagteken/.test(r.tekst)));
    assert.ok(K.kijk(o, wijzig(v, i, {n: o.namen.find(n => n !== v[i].n)})).soorten.includes('naam'));
    const d = o.doel[0], extra = K.kijk(o, [...v, {t: 'pijl', ...o.K, a: d.a + 1.2*R, l: d.l + 1, n: d.naam}]);
    assert.ok(!extra.ok && extra.soorten.includes('extra'));
    if (o.om) assert.ok(!K.kijk(o, wijzig(v, 0, {l: o.om.l + 0.5})).ok);
  });
});

test('invoer: vaste testreeks uit WORKFLOW.md en eenheden', () => {
  for (const s of ['5000', '5e3', '5*10^3', '5*10³', '5·10³', '5 000', '5000 N', '5 kN', 'F=5000']) assert.equal(K.leesGetal(s, 'N'), 5000, s);
  assert.ok(Math.abs(K.leesGetal('4,5·10⁻³', 'N') - 0.0045) < 1e-15);
  assert.equal(K.leesGetal('10³', 'N'), 1000);
  assert.equal(K.leesGetal('12 kN', 'kN'), 12);
  assert.equal(K.leesGetal('12000 N', 'kN'), 12);
  for (const s of ['', 'abc', '5+3', 'N', null]) assert.equal(K.leesGetal(s, 'N'), null);
});

test('grootte: nagekeken tegen de eigen tekening, met herkenning van fouten', () => {
  alle(o => {
    const eigen = o.doel.map(d => ({doel: d, l: d.l + 0.1})), w = eigen.map(e => e.l*o.N);
    assert.ok(K.kijkGrootte(o, eigen, w).ok);
    assert.ok(K.kijkGrootte(o, eigen, o.doel.map(d => Math.round(d.l*10)/10*o.N)).ok);
    const cm = K.kijkGrootte(o, eigen, eigen.map(e => e.l));
    if (o.N >= 2) assert.ok(!cm.ok && /cm/.test(cm.regels[0].tekst), o.N + ' ' + cm.regels[0].tekst);
    if (o.soort === 'optellen') assert.ok(!K.kijkGrootte(o, eigen, [(o.gegeven[0].l + o.gegeven[1].l)*o.N]).ok);
    assert.doesNotMatch(o.slot(w), /NaN|undefined/);
  }, ['optellen', 'touwen']);
});

test('scoreblad: punten naar moeilijkheid, tweede poging half, meest gemaakte fout', () => {
  const goed = {richting: 1, lengte: 1, hulplijn: 1, grootte: 1};
  assert.equal(K.telOp(K.reeksVoor('mix').map(soort => ({soort, cat: goed, fouten: []}))).procent, 100);
  const u = K.telOp([{soort: 'richting', cat: {richting: 1, lengte: 0.5}, fouten: ['touwlengte']}, {soort: 'touwen', cat: {richting: 1, lengte: 0, hulplijn: 1, grootte: 0}, fouten: ['touwlengte', 'schaal', 'schaal']}]);
  assert.equal(u.max, 6); assert.equal(u.punten, 3.5); assert.equal(u.procent, 58);
  assert.equal(u.fout.id, 'touwlengte'); assert.equal(u.fout.n, 2);
  assert.deepEqual(u.per.richting, {punten: 2, max: 2});
  assert.equal(K.telOp([]).procent, 0);
  for (const f of Object.keys(K.FOUTEN)) assert.equal(K.FOUTEN[f].length, 2);
});

test('variatie: alle situaties komen voor', () => {
  const n = new Set(); alle(o => n.add(o.naam + o.doel[0].naam));
  assert.equal(n.size, 10, [...n].join());
});
