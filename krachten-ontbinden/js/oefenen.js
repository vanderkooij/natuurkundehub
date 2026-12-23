/* Krachten ontbinden: bediening van het oefenscherm. Opgaven en nakijken staan in opgaven.js.
   Oorspronkelijke tool: Gijs Koetsenruijter. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const gekozen = new Set(KO.SCEN.map(s => s.id));
const score = { goed: 0, totaal: 0, reeks: 0 };
let niveau = 1, op = null, klaar = false, pogingen = 0, vorige = '', klaarOp = 0;

const situaties = () => KO.SCEN.filter(s => s.lvl === niveau);
const actief = () => situaties().filter(s => gekozen.has(s.id));

/* ---------- keuze van situaties ---------- */
function tekenSituaties() {
  const alle = situaties(), aan = actief();
  $('sitknop').textContent = 'Situaties: ' + (aan.length === alle.length ? 'alle ' + alle.length : aan.length + ' van ' + alle.length);
  $('sitlijst').innerHTML = alle.map(s => `<label class="chip"><input type="checkbox" value="${s.id}"${gekozen.has(s.id) ? ' checked' : ''}><span class="vink"></span>${s.name}</label>`).join('')
    + '<button class="knop" type="button" id="sitalle">Alles aanzetten</button>';
}
function sitOpen(open) {
  $('sitlijst').hidden = !open;
  $('sitknop').setAttribute('aria-expanded', String(open));
}
$('sitknop').addEventListener('click', () => sitOpen($('sitlijst').hidden));
document.addEventListener('click', e => { if (!e.target.closest('.sit')) sitOpen(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('sitlijst').hidden) { sitOpen(false); $('sitknop').focus(); } });
$('sitlijst').addEventListener('change', e => {
  const id = e.target.value;
  if (e.target.checked) gekozen.add(id);
  else if (actief().length > 1) gekozen.delete(id);
  else e.target.checked = true;   // er blijft altijd één situatie aan
  naSituaties(id);
});
$('sitlijst').addEventListener('click', e => {
  if (!e.target.closest('#sitalle')) return;
  e.stopPropagation();
  situaties().forEach(s => gekozen.add(s.id)); tekenSituaties(); $('sitalle').focus();
});
function naSituaties(id) {
  tekenSituaties();
  const vak = $('sitlijst').querySelector(`input[value="${id}"]`); if (vak) vak.focus();
  if (!gekozen.has(op.id) && !klaar) nieuw(false, false);
}

/* ---------- opgave ---------- */
function nieuw(zelfde, focus) {
  if (!klaar && pogingen > 0) { score.totaal++; score.reeks = 0; }   // overgeslagen na een foute poging
  let id = op && op.id;
  if (!zelfde) {
    const lijst = actief(), anders = lijst.filter(s => s.id !== id);
    const keus = anders.length ? anders : lijst;
    id = keus[Math.floor(Math.random() * keus.length)].id;
  }
  op = KO.maakOpgave(id, op && op.id === id ? op.v : null);
  klaar = false; pogingen = 0; vorige = '';
  toon();
  if (focus !== false) $('ans').focus({ preventScroll: true });
}

function toon() {
  $('titel').textContent = op.title;
  $('intro').innerHTML = op.intro; $('intro').hidden = !op.intro;
  $('gegeven').innerHTML = op.given.map(([k, v]) => `<li><span class="m">${k}</span> = ${v}</li>`).join('');
  $('gegeven').hidden = op.lvl < 3;   // op niveau 1 en 2 staat alles in de tekening
  $('vraag').innerHTML = op.ask;
  $('sym').innerHTML = op.sym; $('eenheid').textContent = op.unit;
  $('ans').value = '';
  $('frm').hidden = false; $('na').hidden = true; $('voor').hidden = false;
  $('uitwerkingknop').hidden = true;
  $('melding').textContent = ''; $('feedback').innerHTML = '';
  $('papier').textContent = op.lvl === 1 ? 'Tip: schets de driehoek op papier en zet de gegevens erbij.'
    : 'Tip: werk het uit op papier. Een schets met alleen de krachten en de hoek is genoeg.';
  $('papier').hidden = false;
  $('rechts').classList.remove('klaar');
  tekenFiguur(); tekenScore();
}

function tekenFiguur() {
  const c = $('constructie').checked, hoofd = op.draw(klaar ? true : c ? 'c' : false);
  $('fig').innerHTML = hoofd.fig;
  const tri = c ? (klaar ? op.draw('c').tri : hoofd.tri) : '';
  $('tri').innerHTML = tri; $('tri').hidden = !tri;
  $('figvak').classList.toggle('met-tri', !!tri);
  const uitleg = c && !klaar && op.capC;
  $('constructieuitleg').innerHTML = uitleg ? op.capC.replace(/<br>$/, '') : ''; $('constructieuitleg').hidden = !uitleg;
}
function tekenScore() {
  $('score').innerHTML = `Goed <b>${score.goed}</b> van <b>${score.totaal}</b> · reeks <b>${score.reeks}</b>`;
}

/* ---------- nakijken: eerst alleen een hint, na de tweede fout de uitwerking ---------- */
$('frm').addEventListener('submit', e => {
  e.preventDefault();
  if (klaar) return;
  const ruw = $('ans').value, r = KO.kijkNa(ruw, op);
  $('melding').textContent = '';
  if (r.soort === 'opnieuw') { $('melding').textContent = r.msg; $('ans').focus(); return; }
  if (r.soort === 'goed') return rondAf('goed', r);
  if (pogingen === 1 && ruw.trim() === vorige) { $('melding').textContent = 'Dit heb je net al ingevuld. Verander eerst iets in je berekening.'; $('ans').focus(); return; }
  pogingen++; vorige = ruw.trim();
  if (pogingen >= 2) return rondAf('fout', r);
  $('feedback').innerHTML = `<div class="oordeel hint"><b>Nog niet goed. Je hebt nog één poging.</b><p>${r.diag || op.hint}</p><p>Kijk je berekening op papier na, of maak alsnog een schets.</p></div>`;
  $('papier').hidden = true;   // de tip staat nu in de hint
  $('scroll').scrollTop = 0;
  $('uitwerkingknop').hidden = false;
  $('ans').focus(); $('ans').select();
});

function rondAf(soort, r) {
  klaar = true; klaarOp = Date.now();
  score.totaal++;
  if (soort === 'goed') { score.goed++; if (!pogingen) score.reeks++; } else score.reeks = 0;
  const goed = `${op.sym} = ${KO.toonAntwoord(op.ans, op)} ${op.unit}`;
  const jouw = r && `Jouw antwoord: ${KO.toonAntwoord(r.u, op)} ${op.unit}.`;
  let h;
  if (soort === 'goed') h = `<div class="oordeel goed"><b>${pogingen ? 'Goed, in je tweede poging.' : 'Goed!'}</b> <span class="uitkomst">${goed}</span></div>`;
  else if (soort === 'fout') h = `<div class="oordeel fout"><b>Niet goed.</b> ${jouw} Het moet zijn: <span class="uitkomst">${goed}</span>${r.diag ? `<p>${r.diag}</p>` : ''}</div>`;
  else h = `<div class="oordeel hint"><b>De uitwerking.</b> <span class="uitkomst">${goed}</span></div>`;
  h += `<h3>Uitwerking</h3><ol>${op.steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
  h += `<p class="weetje${soort === 'goed' ? '' : ' tip'}"><b>${soort === 'goed' ? 'Om over na te denken' : 'Onthoud'}:</b> ${soort === 'goed' ? op.insight : op.hint}</p>`;
  $('feedback').innerHTML = h; $('scroll').scrollTop = 0;
  $('frm').hidden = true; $('papier').hidden = true; $('voor').hidden = true; $('na').hidden = false; $('intro').hidden = true;
  $('melding').textContent = '';
  $('rechts').classList.add('klaar');
  tekenFiguur(); tekenScore();
  $('volgende').focus({ preventScroll: true });
}

const STAPPEN = `<ol>
  <li>Welke kracht is de <b>schuine zijde</b>? Dat is altijd de kracht zelf, nooit een component.</li>
  <li>Schets de krachten en de hoek op papier. Zoek de rechthoekige driehoek met de hoek die je kent of zoekt.</li>
  <li>Ligt de component <b>tegen</b> de hoek aan (aanliggend) of <b>tegenover</b> de hoek (overstaand)?</li>
  <li>Overstaand en schuin: sin. Aanliggend en schuin: cos. Overstaand en aanliggend: tan.</li>
  <li>Schrijf de formule op en vul dan pas in. Rekenmachine op DEG.</li></ol>`;
$('stappenplan').addEventListener('click', () => {
  $('feedback').innerHTML = `<div class="oordeel info"><b>Stappenplan</b>${STAPPEN}<p><b>Bij deze opgave:</b> ${op.hint}</p></div>`;
  $('scroll').scrollTop = 0; $('ans').focus({ preventScroll: true });
});
$('uitwerkingknop').addEventListener('click', () => { if (!klaar) rondAf('gezien'); });
$('overslaan').addEventListener('click', () => nieuw(false));
// een ingehouden Enter bij het nakijken mag niet meteen doorklikken naar de volgende opgave
$('volgende').addEventListener('click', () => { if (Date.now() - klaarOp > 350) nieuw(false); });
$('zelfde').addEventListener('click', () => { if (Date.now() - klaarOp > 350) nieuw(true); });
$('constructie').addEventListener('change', tekenFiguur);
document.querySelectorAll('input[name=niveau]').forEach(i => i.addEventListener('change', () => { niveau = +i.value; tekenSituaties(); nieuw(false, false); }));

/* ---------- uitleg, menu ---------- */
const dlg = $('helpdlg');
const open = () => dlg.showModal();
$('helpbtn').addEventListener('click', open);
document.addEventListener('toolmenu:uitleg', open);
$('helpx').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
$('overUitleg').addEventListener('click', e => { e.preventDefault(); open(); });
document.addEventListener('toolmenu:over', () => { const o = $('over'); o.querySelector('details').open = true; o.scrollIntoView({ behavior: 'smooth' }); });
document.addEventListener('toolmenu:opnieuw', () => { score.goed = score.totaal = score.reeks = 0; tekenScore(); });

// de browser kan na herladen een ander niveau aangevinkt laten staan
const aan = document.querySelector('input[name=niveau]:checked'); if (aan) niveau = +aan.value;
tekenSituaties();
nieuw(false, matchMedia('(pointer:fine)').matches);
})();
