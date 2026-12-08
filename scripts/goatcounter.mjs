// Voegt de GoatCounter-regel (bezoekersstatistieken) toe aan elke .html in dist/,
// vlak vóór </head>. Draait vanuit build.sh, zodat statische pagina's, Vite-apps
// en nieuwe tools hem vanzelf krijgen. Admin-pagina's tellen niet mee.
// Het script zelf staat in assets/lib/goatcounter/ (geen CDN). Wat GoatCounter
// verzamelt staat in de privacyverklaring (/privacy/): pas die eerst aan als je
// hier of in de instellingen van GoatCounter iets verandert.
import fs from 'node:fs';
import path from 'node:path';

const DIST = 'dist';
const TAG = '<script data-goatcounter="https://natuurkundehub.goatcounter.com/count" async src="/assets/lib/goatcounter/count.v5.js"></script>';

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name.endsWith('.html')) yield p;
  }
}

let toegevoegd = 0;
let overgeslagen = 0;
for (const file of walk(DIST)) {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  if (rel.split('/').includes('admin')) { overgeslagen++; continue; }
  if (rel.startsWith('wnd-2026/')) { overgeslagen++; continue; } // werkgroep WND 2026, tijdelijk
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('data-goatcounter=')) continue;
  const i = html.search(/<\/head>/i);
  if (i === -1) {
    console.error(`goatcounter: geen </head> in ${rel}`);
    process.exit(1);
  }
  fs.writeFileSync(file, html.slice(0, i) + TAG + '\n' + html.slice(i));
  toegevoegd++;
}
console.log(`goatcounter: ${toegevoegd} pagina's, ${overgeslagen} admin overgeslagen`);
