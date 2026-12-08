#!/bin/bash
set -e

# Installeer alle workspaces in één keer (videometen, modelleren-app, @nh/shared).
# npm linkt @nh/shared als symlink in node_modules; het package wordt NIET
# gebouwd — Vite + tsc consumeren de TS-bron direct in elke consumer.
npm install

# Build de CircuitSketch Vite app (standalone — geen workspace)
cd circuitsketch
npm install
npm run build
cd ..

# Build de Videometen Vite app (workspace)
cd videometen
npm run build
cd ..

# Build de Modelleren Vite app (workspace)
cd modelleren-app
npm run build
cd ..

# Build de CircuitFlow Vite app (workspace)
cd circuitflow
npm run build
cd ..

# Build de Systeembord Vite app (workspace)
cd systeembord
npm run build
cd ..

# Maak de output map aan
rm -rf dist
mkdir -p dist

# Kopieer de hub en statische bestanden
cp index.html dist/
cp 404.html dist/
cp robots.txt dist/
cp -r assets dist/assets

# Kopieer Grootheden en eenheden (statische HTML, voorheen Overhoor)
cp -r grootheden-eenheden dist/grootheden-eenheden

# Kopieer de gebouwde Modelleren app
cp -r modelleren-app/dist dist/modelleren

# Kopieer Formules omschrijven (statische HTML)
cp -r formules-omschrijven dist/formules-omschrijven

# Kopieer Significantie (statische HTML)
cp -r significantie dist/significantie

# Kopieer Voorvoegsels (statische HTML)
cp -r voorvoegsels dist/voorvoegsels

# Kopieer Bewegingsgrafieken (statische HTML)
cp -r bewegingsgrafieken dist/bewegingsgrafieken

# Kopieer Raaklijn en oppervlakte (statische HTML, gemaakt door Gijs Koetsenruijter; tests/ hoort niet op de site)
cp -r raaklijn-oppervlakte dist/raaklijn-oppervlakte
rm -rf dist/raaklijn-oppervlakte/tests

# Kopieer de EM-spectrumverkenner (statische HTML, met infopagina in over/)
cp -r em-spectrum dist/em-spectrum

# Kopieer Lorentzkracht (statische HTML, gemaakt door Gijs Koetsenruijter)
cp -r lorentzkracht dist/lorentzkracht

# Kopieer het HR-diagram (statische HTML met infopagina in over/, gemaakt door Gijs Koetsenruijter)
cp -r hr-diagram dist/hr-diagram

# Kopieer de Contactpagina (statische HTML)
cp -r contact dist/contact

# Kopieer de Privacyverklaring (statische HTML)
cp -r privacy dist/privacy

# Kopieer de WND 2026-werkgroep (verborgen: niet gelinkt, noindex, geen GoatCounter).
# Na de werkgroep (december 2026) weer verwijderen. Reservekopieën en _to_delete gaan niet mee.
cp -r wnd-2026 dist/wnd-2026
rm -rf dist/wnd-2026/_to_delete
find dist/wnd-2026 -name '*.backup-*' -delete

# Kopieer de gebouwde CircuitSketch app
cp -r circuitsketch/dist dist/circuitsketch

# Kopieer de gebouwde Videometen app
cp -r videometen/dist dist/videometen

# Kopieer de gebouwde CircuitFlow app
cp -r circuitflow/dist dist/circuitflow

# Kopieer de gebouwde Systeembord app
cp -r systeembord/dist dist/systeembord

# Voeg GoatCounter (bezoekersstatistieken) toe aan elke .html in dist/, behalve admin
node scripts/goatcounter.mjs

# Genereer de sitemap uit alle pagina's in dist/ (moet als laatste)
node scripts/sitemap.mjs
