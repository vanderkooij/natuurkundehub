// Tests voor de rekenkern van Krachten ontbinden.
// Draaien met: npm run test:krachten
const test = require('node:test');
const assert = require('node:assert');
const K = require('../js/opgaven.js');

// Herhaalbare toevalsgenerator, zodat een falende test opnieuw te draaien is.
function zaad(n) {
  let s = n >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const N = 400;
function alle(f) {
  K.zetToeval(zaad(7));
  for (const sc of K.SCEN) for (let i = 0; i < N; i++) f(K.maakOpgave(sc.id), sc);
  K.zetToeval(null);
}

test('invoer: vaste testreeks uit WORKFLOW.md', () => {
  const v = (s, e = 'N') => K.leesAntwoord(s, e).v;
  for (const s of ['5000', '5e3', '5*10^3', '5*10³', '5·10³', '5 000', '5E3', '5×10^3', '5x10^(3)']) assert.equal(v(s), 5000, s);
  assert.ok(Math.abs(v('4,5·10⁻³') - 0.0045) < 1e-15);
  assert.equal(v('10³'), 1000);
  assert.equal(v('10^3'), 1000);
  assert.equal(v('−2,5'), -2.5);
  assert.equal(v('–2,5'), -2.5);
  for (const s of ['abc', '', '12,3,4', '5+3', 'kN']) assert.equal(K.leesAntwoord(s, 'N'), null, s);
});

test('invoer: eenheid erachter wordt omgerekend', () => {
  const v = (s, e) => K.leesAntwoord(s, e).v;
  assert.equal(v('1,2 kN', 'N'), 1200);
  assert.equal(v('1200 N', 'kN'), 1.2);
  assert.equal(v('12 mN', 'mN'), 12);
  assert.ok(Math.abs(v('0,012 N', 'mN') - 12) < 1e-12);
  assert.equal(v('150 cm', 'm'), 1.5);
  assert.equal(v('35°', '°'), 35);
  assert.equal(v('5,2 m/s', 'm/s'), 5.2);
  assert.equal(v('F = 12 N', 'N'), 12);
  assert.ok(K.leesAntwoord('12 m', 'N').fout);
  assert.ok(K.leesAntwoord('12 N', '°').fout);
});

test('nakijken: typfouten kosten geen poging', () => {
  const o = { ans: 1234, unit: 'N', errs: [] };
  assert.equal(K.kijkNa('1234', o).soort, 'goed');
  assert.equal(K.kijkNa('-1234', o).soort, 'opnieuw');
  assert.equal(K.kijkNa('1.234', o).soort, 'opnieuw');
  assert.equal(K.kijkNa('', o).soort, 'opnieuw');
  assert.equal(K.kijkNa('900', o).soort, 'fout');
  assert.match(K.kijkNa('1234000', o).diag, /factor 1000/);
});

test('elke opgave: het getoonde antwoord wordt goedgekeurd en staat vet in de uitwerking', () => {
  alle((o, sc) => {
    const kaal = K.toonAntwoord(o.ans, o).replace('<sup>', '^').replace('</sup>', '');
    assert.equal(K.kijkNa(kaal, o).soort, 'goed', sc.id + ' ' + o.v + ' ' + kaal);
    const vet = o.steps.join(' ').match(/<b>[^<]*?(?:<sub>[^<]*<\/sub>[^<]*)?<\/b>/g).join(' ');
    assert.ok(vet.includes(K.toonAntwoord(o.ans, o)), sc.id + ' ' + o.v + ': ' + vet);
    assert.doesNotMatch(o.steps.join() + o.ask + JSON.stringify(o.given), /NaN|undefined|Infinity|\?\s*N\b/);
  });
});

test('een bekende fout valt nooit binnen de marge van het goede antwoord', () => {
  alle((o, sc) => {
    for (const er of o.errs) if (isFinite(er.v)) {
      assert.ok(!K.teDicht(er.v, o), `${sc.id} ${o.v}: ${er.v} bij ${o.ans}`);
      if (er.v > 0) assert.equal(K.kijkNa(String(er.v), o).soort, 'fout', sc.id + ' ' + o.v);
    }
  });
});

test('elke vraagvariant komt voor, ook na uitsluiten van de vorige', () => {
  const n = {};
  alle((o, sc) => { (n[sc.id] = n[sc.id] || new Set()).add(o.v); });
  const verwacht = { loodrecht: 3, ontbinden: 5, lamp: 3, sleep: 4, opzij: 4, helling: 5, slee: 5, koord: 3, zweef: 4, lading: 3, ongelijk: 2, kabel: 3, heltrek: 3, muur: 3 };
  for (const id in verwacht) assert.equal(n[id].size, verwacht[id], id);
});

test('niveau 2 rekent met een gegeven zwaartekracht, zonder massastap', () => {
  alle((o, sc) => {
    if (sc.lvl === 2) assert.doesNotMatch(o.steps.join(), /· 9,81/, sc.id + ' ' + o.v);
    if (sc.lvl === 3) {
      assert.match(o.steps.join(), /· 9,81/, sc.id + ' ' + o.v);
      assert.ok(!o.known.includes('z'), sc.id + ': F_z staat al in de tekening');
    }
  });
});

/* ---------- natuurkunde: onafhankelijk nagerekend vanuit de lijst "gegeven" ----------
   Hier staan bewust de evenwichtsvoorwaarden zelf, los van de formules in opgaven.js. */
const r = Math.PI / 180;
function gegeven(o) {
  const g = {};
  for (const [k, w] of o.given) {
    const naam = k.replace(/ \(.*\)/, '').replace(/<\/?sub>/g, '').replace(/[,]/g, '');
    const t = w.replace(/,/g, '.').replace('<sup>', '^').replace('</sup>', '');
    const m = t.match(/^([\d.]+)(?:·10\^(\d+))?/);
    g[naam] = +m[1] * 10 ** (m[2] || 0);
  }
  return g;
}
// zoekt de waarde waarvoor f van teken wisselt
function nul(f, a, b) { let fa = f(a); for (let i = 0; i < 200; i++) { const m = (a + b) / 2, fm = f(m); if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
const g9 = 9.81, H = [0.01, 89.99];
const CHECK = {
  loodrecht: { tan: g => Math.atan2(g.F2, g.F1) / r, cos: g => nul(a => g.Fres * Math.cos(a * r) - g.F1, ...H), sin: g => nul(a => g.Fres * Math.sin(a * r) - g.F2, ...H) },
  ontbinden: { Fx: g => g.F * Math.cos(g.α * r), Fy: g => g.F * Math.cos((90 - g.α) * r), alpha: g => Math.atan2(g.Fy, g.Fx) / r, alpha2: g => nul(a => g.F * Math.cos(a * r) - g.Fx, ...H), F: g => Math.hypot(g.Fx, g.Fy) },
  // twee touwen: som van de verticale componenten = Fz
  lamp: { Fs: g => nul(F => 2 * F * Math.cos(g.α * r) - g.Fz, 0, 1e5), alpha: g => nul(a => 2 * g.Fs * Math.cos(a * r) - g.Fz, ...H), Fsx: g => Math.sqrt(g.Fs ** 2 - (g.Fs * Math.cos(g.α * r)) ** 2) },
  sleep: { Fres: g => Math.hypot(g.F * Math.cos(g.α * r) * 2, 0), F: g => nul(F => 2 * F * Math.cos(g.α * r) - g.Fres, 0, 1e4), alpha: g => nul(a => 2 * g.F * Math.cos(a * r) - g.Fres, ...H), Fperp: g => Math.sqrt(g.F ** 2 - (g.F * Math.cos(g.α * r)) ** 2) },
  // spankracht (langs het touw) + trekkracht (horizontaal) + Fz = 0
  opzij: { Ft: g => { const Fs = g.Fz / Math.cos(g.α * r); return Math.sqrt(Fs ** 2 - g.Fz ** 2); }, alpha: g => Math.atan2(g.Ftrek, g.Fz) / r, Fs: g => nul(F => F * Math.cos(g.α * r) - g.Fz, 0, 1e5), Fs2: g => nul(F => F * Math.sin(g.α * r) - g.Ftrek, 0, 1e5) },
  // projectie van (0, -Fz) op de richting van de helling en de normaal
  helling: { Fpar: g => g.Fz * Math.cos((90 - g.α) * r), Fw: g => g.Fz * Math.cos((90 - g.α) * r), Fn: g => g.Fz * Math.cos(g.α * r), alpha: g => nul(a => g.Fz * Math.sin(a * r) - g.Fw, ...H), Fz: g => nul(Z => Z * Math.cos(g.α * r) - g.Fn, 0, 1e5) },
  slee: { Fx: g => g.F * Math.cos(g.α * r), Fy: g => g.F * Math.sin(g.α * r), F: g => nul(F => F * Math.cos(g.α * r) - g.Fx, 0, 1e5), alpha: g => nul(a => g.F * Math.cos(a * r) - g.Fx, ...H), Fn: g => nul(n => n + g.F * Math.sin(g.α * r) - g.Fz, 0, 1e5) },
  koord: { Fs: g => nul(F => 2 * F * Math.sin(g.α * r) - g.Fz, 0, 1e6), alpha: g => nul(a => 2 * g.Fs * Math.sin(a * r) - g.Fz, ...H), Fsy: g => g.Fz / 2 },
  zweef: { Fmpz: g => Math.tan(g.α * r) * g.Fz, alpha: g => Math.atan2(g.Fmpz, g.Fz) / r, Fs: g => g.Fz / Math.cos(g.α * r), v: g => nul(v => g.m * v * v / g.r - g.Fz * Math.tan(g.α * r), 0, 100) },
  lading: { Fel: g => Math.sqrt((g.Fz / Math.cos(g.α * r)) ** 2 - g.Fz ** 2), alpha: g => Math.atan2(g.Fel, g.Fz) / r, Fs: g => g.Fz / Math.cos(g.α * r) },
  // 2x2-stelsel met determinant
  ongelijk: { F1: g => stelsel(g)[0], F2: g => stelsel(g)[1] },
  kabel: {
    Fs: g => { const l = Math.hypot(g.L / 2, g.h); return g.m * g9 / 2 * l / g.h; }, Fh: g => g.m * g9 / 2 * (g.L / 2) / g.h,
    h: g => nul(h => 2 * g.Fs * h / Math.hypot(h, g.L / 2) - g.m * g9, 1e-6, 1e3),
  },
  heltrek: {
    Ft: g => trek(g)[0], Ftb: g => trek(g)[0], Fn: g => trek(g)[1],
  },
  muur: { Fk: g => g.m * g9 * Math.hypot(g.b, g.h) / g.h, Fst: g => g.m * g9 * g.b / g.h, h: g => nul(h => g.Fk * h / Math.hypot(h, g.b) - g.m * g9, 1e-6, 1e3) },
};
function stelsel(g) {
  const a = g.α * r, b = g.β * r, det = Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(a), Z = g.m * g9;
  return [Math.sin(b) * Z / det, Math.sin(a) * Z / det];
}
function trek(g) {   // onbekenden: trekkracht en normaalkracht, evenwicht in x en y (niet langs de helling)
  const a = g.l ? Math.asin(g.h / g.l) : Math.atan2(g.h, g.b), t = a + g.β * r, Z = g.m * g9;
  // T cos t - N sin a = 0 ; T sin t + N cos a = Z
  const det = Math.cos(t) * Math.cos(a) + Math.sin(t) * Math.sin(a);
  return [Z * Math.sin(a) / det, Z * Math.cos(t) / det];
}

test('natuurkunde: elk antwoord volgt ook uit het evenwicht met de gegeven waarden', () => {
  alle((o, sc) => {
    const g = gegeven(o), ref = CHECK[sc.id][o.v](g);
    assert.ok(Math.abs(o.ans - ref) <= 1e-6 * Math.abs(ref), `${sc.id} ${o.v}: tool ${o.ans}, nagerekend ${ref}, gegeven ${JSON.stringify(g)}`);
  });
});

test('tekening: geldig in elke stand, geen vaste rode kracht', () => {
  alle((o, sc) => {
    for (const s of [false, 'c', true]) {
      const d = o.draw(s);
      assert.doesNotMatch(d.fig + d.tri, /NaN|undefined|Infinity/, sc.id);
      assert.equal(!!d.tri, s === 'c', sc.id + ' ' + s);
    }
  });
});
