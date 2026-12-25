// Bediening van Krachten tekenen: reeks van zes, twee pogingen, grootte berekenen, punten en scoreblad.
(function () {
'use strict';
const $ = i => document.getElementById(i), T = window.Tekenvlak;
const ISG = '<svg class="isg" viewBox="0 0 12 13" role="img" aria-label="komt overeen met"><path d="M1 8h10M1 12h10M3 5l3-4 3 4"/></svg>';
let keuze = 'mix', reeks = [], nr = 0, op, fase, poging, laatst, uitslag, eigen, rekenpoging;
const net = s => s.replace(/(\d) (k?N|cm)\b/g, '$1\u00a0$2');   // getal en eenheid op één regel
const uitslagen = () => reeks.map(r => r.uitslag);
const lijst = regels => '<ul>' + regels.map(r => `<li class="${r.goed ? 'ok' : 'mis'}"><b>${r.kop}.</b> ${r.tekst}</li>`).join('') + '</ul>';
const blok = (soort, kop, tekst) => `<div class="oordeel ${soort}"><p><b>${kop}</b></p>${tekst}</div>`;

function nieuweReeks(k) {
  keuze = k; document.querySelectorAll('input[name=soort]').forEach(i => { i.checked = i.value === k; });
  reeks = KT.reeksVoor(k).map(soort => ({soort, uitslag: {soort, cat: {}, fouten: []}, af: false})); nr = 0;
  $('blad').hidden = true; $('stage').hidden = false; toon();
}
function toon() {
  op = KT.maakOpgave(reeks[nr].soort); uitslag = reeks[nr].uitslag; fase = 'teken'; poging = 0; laatst = null; eigen = null; rekenpoging = 0;
  $('titel').textContent = `Opgave ${nr + 1} van ${reeks.length} · ${op.naam}`;
  $('tekst').innerHTML = `${net(op.tekst)} <b class="nb">1 cm ${ISG} ${op.N} ${op.eh}</b>`;
  $('opdracht').innerHTML = op.vraag; $('feedback').innerHTML = ''; $('melding').textContent = '';
  $('controleer').hidden = false; $('overslaan').hidden = false; $('volgende').hidden = true; $('volgende').textContent = nr + 1 < reeks.length ? 'Volgende opgave' : 'Naar het scoreblad';
  T.nieuw(op); stippen(); $('scroll').scrollTop = 0;
}
function stippen() {
  $('stippen').innerHTML = reeks.map((r, i) => { const s = r.af ? KT.telOp([r.uitslag]).procent : -1; return `<i class="${i === nr && !r.af ? 'nu' : s < 0 ? '' : s === 100 ? 'goed' : s >= 50 ? 'half' : 'laag'}"></i>`; }).join('');
  const af = reeks.filter(r => r.af).map(r => r.uitslag), t = KT.telOp(af); $('score').innerHTML = af.length ? `<b>${KT.fmt(t.punten)}</b> van ${t.max} punten` : '';
}
function noteer(cat, goed, pog) { if (goed && uitslag.cat[cat] == null) uitslag.cat[cat] = pog === 1 ? 1 : pog === 2 ? 0.5 : 0; }
function afronden() { fase = 'klaar'; reeks[nr].af = true; $('controleer').hidden = true; $('overslaan').hidden = true; $('volgende').hidden = false; stippen(); }

$('controleer').onclick = () => {
  const items = T.items(), nu = JSON.stringify(items), u = KT.kijk(op, items); $('melding').textContent = '';
  if (!items.some(i => i.t === 'pijl')) { $('melding').textContent = 'Teken eerst een pijl.'; return; }
  if (u.alleenNaam) { $('feedback').innerHTML = blok('info', 'Je tekening klopt. Zet de naam er nog bij.', lijst(u.regels)); return; }
  if (!u.ok && nu === laatst) { $('melding').textContent = 'Verander eerst iets aan je tekening.'; return; }
  laatst = nu; poging++;
  if (poging <= 2) {
    // hulplijnen tellen in punten alleen mee als de soort dat vraagt; telOp kijkt daarnaar
    for (const c of ['richting', 'lengte', 'hulplijn']) noteer(c, u.cat[c], poging);
    if (!u.ok) uitslag.fouten.push(...u.soorten);
  }
  if (u.ok) {
    T.toonFouten([]); T.toonVoorbeeld(false); eigen = u.eigen;
    if (op.grootte) return vraagGrootte();
    $('feedback').innerHTML = blok('goed', poging === 1 ? 'Goed, in één keer.' : 'Goed.', `<p>${net(slotRichting())}</p>`); return afronden();
  }
  T.toonFouten(u.fout);
  if (poging >= 2) {
    T.toonVoorbeeld(true);
    $('feedback').innerHTML = blok('fout', 'Nog niet goed. Het voorbeeld staat nu over je tekening.', lijst(u.regels)) + '<p class="na">Vergelijk en verbeter je eigen tekening. Dat levert geen punten meer op voor dit deel, maar wel inzicht.</p>';
    if (!op.grootte) afronden(), $('controleer').hidden = false; else $('volgende').hidden = false, $('overslaan').hidden = true;
  } else $('feedback').innerHTML = blok('hint', 'Nog niet helemaal. Je hebt nog één poging.', lijst(u.regels));
  $('scroll').scrollTop = 0;
};
function slotRichting() {
  const d = op.doel[0]; return `${KT.fmt(d.l*op.N)} ${op.eh} : ${op.N} ${op.eh} per cm = ${KT.fmt(d.l, 1)} cm, ${d.plek}.` + (d.touw ? ` ${d.touw < d.l ? 'De pijl steekt voorbij het touw. Dat mag: ' : 'Hoe lang het touw is, maakt niet uit: '}de lengte van de pijl volgt alleen uit de schaal.` : '');
}

/* ---------- grootte berekenen met de schaal ---------- */
function vraagGrootte() {
  fase = 'reken'; $('controleer').hidden = true; $('volgende').hidden = true; $('overslaan').hidden = false; T.zetTool('loep');
  $('feedback').innerHTML = blok('goed', poging === 1 ? 'Je tekening klopt, in één keer.' : 'Je tekening klopt.', '') +
    `<form id="reken" autocomplete="off" novalidate><p><b>Hoe groot ${op.doel.length > 1 ? 'zijn de spankrachten' : 'is de resultante'}?</b> Meet op met de geo en gebruik de schaal.</p>` +
    op.doel.map((d, i) => `<label for="r${i}"><span>${KT.F(d.naam)} =</span><input id="r${i}" type="text" spellcheck="false"><span>${op.eh}</span></label>`).join('') +
    '<button class="knop hoofd" type="submit">Kijk na</button><div id="ruit" aria-live="polite"></div></form>';
  $('scroll').scrollTop = 0;
}
$('feedback').addEventListener('submit', e => {
  e.preventDefault(); if (fase !== 'reken') return;
  const w = op.doel.map((d, i) => KT.leesGetal($('r' + i).value, op.eh));
  if (w.some(x => x === null)) { $('ruit').innerHTML = '<p class="na">Vul een getal in, bijvoorbeeld 25 of 2,5*10^2.</p>'; return; }
  const u = KT.kijkGrootte(op, eigen, w); rekenpoging++; noteer('grootte', u.ok, rekenpoging); if (!u.ok) uitslag.fouten.push(...u.soorten);
  if (u.ok) $('ruit').innerHTML = blok('goed', 'Goed.', `<p>${net(op.slot(w))}</p>`);
  else if (rekenpoging === 1) { $('ruit').innerHTML = blok('hint', 'Nog niet goed. Je hebt nog één poging.', lijst(u.regels)); $('ruit').scrollIntoView({block: 'nearest'}); return; }
  else { const g = eigen.map(q => ({n: q.doel.naam, l: q.l})); $('ruit').innerHTML = blok('fout', 'Zo had het gemoeten.', '<ul>' + op.doel.map(d => { const q = g.find(q => q.n === d.naam); return `<li>${KT.F(d.naam)}: ${KT.fmt(q.l, 1)} cm × ${op.N} ${op.eh} per cm = ${KT.fmt(Math.round(q.l*10)/10*op.N)} ${op.eh}</li>`; }).join('') + '</ul>'); }
  $('feedback').querySelectorAll('input,button').forEach(x => { x.disabled = true; }); afronden(); $('ruit').scrollIntoView({block: 'nearest'});
});

$('volgende').onclick = () => { reeks[nr].af = true; if (++nr < reeks.length) toon(); else scoreblad(); };
$('overslaan').onclick = () => { reeks[nr].af = true; if (++nr < reeks.length) toon(); else scoreblad(); };

/* ---------- scoreblad ---------- */
function scoreblad() {
  nr = reeks.length; stippen(); const t = KT.telOp(uitslagen()), f = t.fout && KT.FOUTEN[t.fout.id];
  $('stage').hidden = true; $('blad').hidden = false;
  $('blad').innerHTML = `<div class="blad-kop"><p class="groot">${t.procent}%</p><div><h2>Je scoreblad</h2><p>${KT.fmt(t.punten)} van de ${t.max} punten. Moeilijke opgaven tellen zwaarder, een tweede poging telt half.</p></div></div>
    <div class="blad-vak"><section><h3>Per onderdeel</h3>${Object.keys(KT.ONDERDEEL).filter(c => t.per[c]).map(c => { const p = t.per[c], q = Math.round(100*p.punten/p.max); return `<div class="staaf"><span>${KT.ONDERDEEL[c]}</span><i><b style="width:${q}%"></b></i><em>${q}%</em></div>`; }).join('')}</section>
    <section><h3>Per opgave</h3>${reeks.map((r, i) => { const p = KT.telOp([r.uitslag]); return `<div class="rij"><span>${i + 1}. ${KT.SOORTEN[r.soort].naam}</span><em>${KT.fmt(p.punten)} van ${p.max}</em></div>`; }).join('')}</section></div>
    ${f ? `<div class="oordeel hint"><p><b>Dit ging het vaakst mis: ${f[0].charAt(0).toLowerCase() + f[0].slice(1)}</b> (bij ${t.fout.n} ${t.fout.n === 1 ? 'opgave' : 'opgaven'}).</p><p>${f[1]}</p></div>` : t.procent === 100 ? '<div class="oordeel goed"><p><b>Alles in één keer goed.</b></p></div>' : ''}
    <div class="acties">${f ? `<button class="knop hoofd" type="button" data-reeks="${t.fout.soort}">Oefen dit: ${KT.SOORTEN[t.fout.soort].naam.toLowerCase()}</button>` : ''}<button class="knop${f ? '' : ' hoofd'}" type="button" data-reeks="${keuze}">Nieuwe reeks</button></div>`;
}
$('blad').addEventListener('click', e => { const b = e.target.closest('[data-reeks]'); if (b) nieuweReeks(b.dataset.reeks); });

/* ---------- keuze, uitleg, menu ---------- */
document.querySelectorAll('input[name=soort]').forEach(i => i.addEventListener('change', () => { i.blur(); nieuweReeks(i.value); }));
const TIP = {pijl: 'Trek een pijl langs de lange rand. Schuiven: pak het midden. Draaien: pak de gradenboog.', lijn: 'Trek een hulplijn langs de lange rand. Leg de geo eerst langs de kracht en schuif hem dan evenwijdig.', gum: 'Klik op een pijl of hulplijn om die weg te halen.', loep: 'Leg de geo langs je pijl en ga over de lange rand om af te lezen.'};
T.opTool((t, weg) => { $('tip').textContent = weg && t !== 'gum' ? 'De geo ligt even aan de kant.' : TIP[t]; });
T.opWijziging(() => { $('melding').textContent = ''; });
const dlg = $('helpdlg'), help = () => dlg.showModal();
$('helpbtn').onclick = help; $('helpx').onclick = () => dlg.close(); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
document.addEventListener('toolmenu:uitleg', help); $('overUitleg').onclick = e => { e.preventDefault(); help(); };
document.addEventListener('toolmenu:over', () => { const o = $('over'); o.querySelector('details').open = true; o.scrollIntoView({behavior: 'smooth'}); });
document.addEventListener('toolmenu:opnieuw', () => nieuweReeks(keuze));
nieuweReeks('mix');
})();
