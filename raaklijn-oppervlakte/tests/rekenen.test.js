// Tests voor de rekenkern van Raaklijn en oppervlakte.
// Draaien met: npm run test:raaklijn
const test = require('node:test');
const assert = require('node:assert');
const R = require('../js/rekenen.js');

// Herhaalbare toevalsgenerator, zodat een falende test opnieuw te draaien is.
function zaad(n) {
  let s = n >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}

test('invoer: vaste testreeks uit WORKFLOW.md', () => {
  for (const s of ['5000', '5e3', '5*10^3', '5·10³', '5 000', '5E3', '5×10^3']) assert.equal(R.leesGetal(s).v, 5000, s);
  assert.ok(Math.abs(R.leesGetal('4,5·10⁻³').v - 0.0045) < 1e-15);
  assert.equal(R.leesGetal('10³').v, 1000);
  assert.equal(R.leesGetal('−2,5').v, -2.5);
  assert.equal(R.leesGetal('–2,5').v, -2.5);
  assert.equal(R.leesGetal('abc'), null);
  assert.equal(R.leesGetal(''), null);
});

test('invoer: significante cijfers en afleesplaats', () => {
  const g = s => R.leesGetal(s);
  assert.deepEqual([g('2').sig, g('2').plaats], [1, 0]);
  assert.deepEqual([g('2,0').sig, g('2,0').plaats], [2, -1]);
  assert.deepEqual([g('0,050').sig, g('0,050').plaats], [2, -3]);
  assert.deepEqual([g('1200').sig, g('1200').plaats], [4, 0]);
  assert.deepEqual([g('1,2e3').sig, g('1,2e3').plaats], [2, 2]);
  assert.deepEqual([g('1,20·10³').sig, g('1,20·10³').plaats], [3, 1]);
});

test('fmtSig schrijft precies n significante cijfers', () => {
  const rng = zaad(7);
  for (let i = 0; i < 3000; i++) {
    const v = (rng() - 0.3) * 10 ** Math.floor(rng() * 10 - 4), n = 1 + Math.floor(rng() * 4);
    if (!v) continue;
    const s = R.fmtSig(v, n);
    assert.equal(R.sig(s), n, `${v} met ${n} cijfers gaf ${s}`);
    const terug = R.leesGetal(s);
    assert.ok(terug, `${s} is niet terug te lezen`);
    assert.ok(Math.abs(terug.v - R.roundSig(v, n)) <= 1e-9 * Math.abs(v), `${s} ≠ ${R.roundSig(v, n)}`);
  }
  assert.equal(R.fmtSig(2.95, 2), '3,0');
  assert.equal(R.fmtSig(27.3 / 8.0, 2), '3,4');
  assert.equal(R.fmtSig(1234, 2), '1,2·10³');
});

// Een plot van 800 × 400 px, zoals op een laptop; de fijne roosterlijnen volgen daaruit.
function rooster(ax, W = 800, H = 400) {
  const sx = W / (ax.t1 - ax.t0), sy = H / (ax.y1 - ax.y0);
  return { tMin: R.subStep(ax.tM, sx), yMin: R.subStep(ax.yM, sy) };
}

for (const hard of [false, true]) {
  test(`raaklijn${hard ? ' met eenheden omrekenen' : ''}: aflezing van de app is consistent`, () => {
    R.zetToeval(zaad(hard ? 11 : 3));
    for (let i = 0; i < 400; i++) {
      const T = R.makeTask('raak', hard);
      assert.ok(T, 'geen opgave');
      const { tMin, yMin } = rooster(T.ax), m = T.df(T.td);
      const Rd = R.readings(T, m, tMin, yMin);
      if (!Rd) continue;
      // de punten liggen op de afleesnauwkeurigheid
      const rt = 10 ** -Rd.dT, ry = 10 ** -Rd.dY;
      for (const [v, r] of [[Rd.t1, rt], [Rd.t2, rt], [Rd.y1, ry], [Rd.y2, ry]]) assert.ok(Math.abs(v / r - Math.round(v / r)) < 1e-6, `${v} niet op ${r}`);
      assert.ok(Rd.t2 > Rd.t1);
      // significante cijfers: het antwoord krijgt het kleinste aantal van Δy en Δt
      const H = R.hellingSig(Rd.y2 - Rd.y1, Rd.t2 - Rd.t1, Rd.dY, Rd.dT);
      assert.equal(H.n, Math.min(R.sig(H.sY), R.sig(H.sT)));
      assert.ok(H.n >= 2, `antwoord met ${H.n} cijfer: Δy = ${H.sY}, Δt = ${H.sT}`);
      const val = R.roundSig((Rd.y2 - Rd.y1) * T.U.lf, H.nY) / R.roundSig((Rd.t2 - Rd.t1) * T.U.tf, H.nT);
      assert.ok(isFinite(val));
      assert.equal(R.sig(R.fmtSig(val, H.n)), H.n);
    }
    R.zetToeval();
  });
}

test('gelijke oppervlakken: opgave en exacte gemiddelde snelheid', () => {
  R.zetToeval(zaad(5));
  for (let i = 0; i < 300; i++) {
    const T = R.makeTask('timmer', i % 2 === 1);
    assert.ok(T, 'geen opgave');
    assert.ok(T.tb > T.ta && T.vE > 0 && isFinite(T.vE));
    assert.ok(T.vE >= T.mn - 1e-9 && T.vE <= T.mx + 1e-9, 'v_gem ligt tussen kleinste en grootste waarde');
    // Δt staat in de opgave met minstens één decimaal
    assert.ok(R.sig(R.fmt(T.tb - T.ta, T.dT)) >= 2);
  }
  R.zetToeval();
});

test('afleesstap: decimaal van de fijnste roosterlijn', () => {
  assert.equal(R.leesStap(0.2), 0.1);
  assert.equal(R.leesStap(0.5), 0.1);
  assert.equal(R.leesStap(0.1), 0.1);
  assert.equal(R.leesStap(1), 1);
  assert.equal(R.leesStap(2), 1);
  assert.equal(R.leesStap(20), 10);
});
