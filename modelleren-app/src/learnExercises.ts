import type { SvRow } from "./engine";

export interface LearnExercise {
  title: string;
  context: string;
  uitleg: string;
  /** Stap 1: wat de leerling instelt of typt om een werkend model te krijgen. */
  bouwen: string[];
  bouwTips: string[];
  /** Stap 2: wat de leerling met het werkende model onderzoekt en beantwoordt. */
  onderzoek: string[];
  onderzoekTips: string[];
  hints: { label: string; text: string }[];
  startSv: SvRow[];
  startModel: string;
  startIter: number;
  solSv: SvRow[];
  solModel: string;
  solIter: number;
}

// Geport (programmatisch geextraheerd) uit de vanilla modelleren/index.html.
export const LEARN_EXERCISES: LearnExercise[] = [
  {
    "title": "Je eerste model",
    "context": "Welkom bij het numeriek modelleren. In deze eerste oefening bouw je je eerste model: een object dat met constante snelheid beweegt.",
    "uitleg": "<strong>Wat is modelleren?</strong><br>Bij modelleren deel je een berekening op in kleine stapjes. Bij elke stap worden grootheden zoals positie en snelheid bijgewerkt. Door dit heel vaak te herhalen kun je complexe bewegingen en processen nabootsen die je niet met één formule kunt uitrekenen. Dit noemen we itereren.<br><br><strong>Waarom modelleren?</strong><br>Veel situaties in de natuur zijn te ingewikkeld voor een exacte formule, zoals luchtweerstand, botsingen of planetenbanen. Met een model kun je die situaties toch doorrekenen en grafisch maken. En je kunt makkelijk dingen aanpassen en kijken wat er verandert.<br><br><strong>Hoe werkt het?</strong><br>Elke modelregel beschrijft hoe één grootheid verandert per tijdstap dt:<br><code>x = x + v*dt</code><br>Dit heet de Euler-methode. Je kiest startwaarden en laat de computer de rest berekenen, stap voor stap.<br><br>Een modelregel heeft altijd de vorm: <code>variabele = nieuwe waarde</code>. Het =-teken betekent hier niet \"is gelijk aan\" maar \"wordt de nieuwe waarde van\".",
    "bouwen": [
      "Typ in het vak Modelregels een regel voor <var>x</var> en een regel voor <var>t</var>."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Zet <var>t</var> op de x-as en <var>x</var> op de y-as.",
      "Wat voor grafiek krijg je?"
    ],
    "onderzoekTips": [
      "→ Na het simuleren verschijnt de grafiek eronder. Boven de grafiek staan twee keuzelijsten voor de x-as en de y-as."
    ],
    "hints": [
      {
        "label": "Hint: welke regels?",
        "text": "Je hebt twee regels nodig. De nieuwe positie hangt af van de oude positie, de snelheid en dt."
      },
      {
        "label": "Hint: de formules",
        "text": "<code>x = x + v*dt</code> berekent de nieuwe positie. Voeg daarna <code>t = t + dt</code> toe zodat de tijd bijgehouden wordt."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "20",
        "unit": "m/s"
      }
    ],
    "startModel": "",
    "startIter": 100,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "20",
        "unit": "m/s"
      }
    ],
    "solModel": "x = x + v*dt\nt = t + dt",
    "solIter": 100
  },
  {
    "title": "Van tabel naar grafiek",
    "context": "Na het simuleren berekent de computer honderden waarden. Je kunt ze lezen als tabel of bekijken als grafiek.",
    "uitleg": "Na het simuleren berekent de computer honderden waarden. Al die getallen staan in de tabel. Een tabel geeft exacte waarden maar je ziet geen patroon. Een grafiek laat het patroon zien maar je verliest precisie. Beide hebben hun waarde: gebruik de tabel voor exacte aflezing en de grafiek voor begrip.",
    "bouwen": [
      "Je begint met een kant-en-klaar model voor een vallend voorwerp. Je hoeft niets in te stellen."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Open de tabel. Lees <var>x</var> en <var>v</var> af op <var>t</var> = 1 s, <var>t</var> = 2 s en <var>t</var> = 3 s.",
      "Sluit de tabel en maak een grafiek van <var>x</var> tegen <var>t</var> en een tweede grafiek van <var>v</var> tegen <var>t</var>.",
      "Zoom in op de eerste 2 seconden. Gebruik de pijltjestoetsen om precies bij <var>t</var> = 1,5 s uit te komen.",
      "Controleer de waarde in de grafiek met de tabel. Komen ze overeen?"
    ],
    "onderzoekTips": [
      "→ Open de tabel via de knop \"Toon tabel\" onder de grafieken.",
      "→ Kies bij \"Indeling\" de knop \"▮▮ 2 naast\" voor een tweede grafiek. Zet daar <var>v</var> op de y-as.",
      "→ Zoom in door met het muiswiel over de grafiek te scrollen. Klik op een punt om het te selecteren, gebruik daarna ← → om door datapunten te navigeren."
    ],
    "hints": [
      {
        "label": "Hint: tabel lezen",
        "text": "Elke rij in de tabel is één iteratie. Bij dt = 0,1 s is t = 1 s na 10 rijen."
      },
      {
        "label": "Hint: verwachte waarden",
        "text": "v = a·t = 9,8 m/s² × t. Op t = 1 s: v ≈ 9,8 m/s, x ≈ 4,9 m. Op t = 2 s: v ≈ 19,6 m/s, x ≈ 19,6 m."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 100,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 100
  },
  {
    "title": "Versnelling",
    "context": "Tot nu toe was de snelheid constant. Maar wat als er een kracht werkt? Dan verandert de snelheid elke tijdstap.",
    "uitleg": "Tot nu toe was de snelheid constant. Maar wat als er een kracht werkt op een object? Volgens Newton geldt F = m·a, dus a = F/m. Bij vrije val is de enige kracht de zwaartekracht: F = m·g. Dus a = g = 9,8 m/s².<br><br>De snelheid verandert elke tijdstap: <code>v = v + a*dt</code>. En de positie verandert op basis van de nieuwe snelheid: <code>x = x + v*dt</code>.<br><br>Let op de volgorde: bereken eerst de nieuwe snelheid, dan pas de nieuwe positie. Anders gebruik je een verouderde snelheidswaarde.",
    "bouwen": [
      "Je begint met de regels voor <var>x</var> en <var>t</var> uit oefening 1.",
      "Voeg de regel voor <var>v</var> toe, bóven die twee regels."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>x</var> tegen <var>t</var>.",
      "Wat voor vorm heeft de grafiek?",
      "Is dat wat je verwacht bij een versnelde beweging?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: welke regels?",
        "text": "Je hebt één regel extra nodig: die voor v, met de versnelling. Zet hem boven de regel voor x."
      },
      {
        "label": "Hint: volgorde",
        "text": "Bereken eerst v met de versnelling, dan pas x met de nieuwe v. De volgorde is belangrijk."
      },
      {
        "label": "Hint: richting",
        "text": "De versnelling bij vrije val is 9,8 m/s² naar beneden. Als omlaag positief is, is a positief."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "x = x + v*dt\nt = t + dt",
    "startIter": 100,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 100
  },
  {
    "title": "Omhoog gooien",
    "context": "Nu gooien we een bal omhoog. We kiezen een richtingsafspraak en passen de startwaarden zelf aan.",
    "uitleg": "In oefening 3 viel de bal naar beneden. Nu gooien we de bal omhoog. We moeten afspreken welke richting positief is.<br><br>Afspraak: omhoog is positief. Dan is de beginsnelheid v = +20 m/s en de versnelling a = -9,8 m/s² want de zwaartekracht werkt naar beneden.<br><br>De modelregels zijn hetzelfde als bij oefening 3 maar nu met een negatieve versnelling. Pas de startwaarden zelf aan: wat is de beginpositie? Wat is de beginsnelheid?",
    "bouwen": [
      "Je begint met het model van oefening 3.",
      "Pas de startwaarden aan: de bal wordt vanaf de grond met 20 m/s omhoog gegooid. Let op het teken van <var>v</var> en <var>a</var>."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>x</var> tegen <var>t</var> én <var>v</var> tegen <var>t</var>.",
      "Op welk tijdstip is de bal op zijn hoogste punt?",
      "Hoe hoog komt de bal?",
      "Wanneer raakt hij de grond?"
    ],
    "onderzoekTips": [
      "→ Op het hoogste punt is <var>v</var> = 0. Gebruik de pijltjestoetsen op de v-t grafiek om het exacte tijdstip te vinden."
    ],
    "hints": [
      {
        "label": "Hint: modelregels",
        "text": "De modelregels zijn identiek aan oefening 3. Alleen de startwaarden zijn anders."
      },
      {
        "label": "Hint: hoogste punt",
        "text": "Op het hoogste punt is v = 0. Gebruik de pijltjestoetsen op de v-t grafiek om het exacte tijdstip te vinden."
      },
      {
        "label": "Hint: stopconditie",
        "text": "Voeg toe: <code>als x &lt; 0 dan STOP</code> zodat de simulatie stopt als de bal de grond raakt."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 200,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "20",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "-9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 200
  },
  {
    "title": "Hoe nauwkeurig is je model?",
    "context": "De numerieke methode maakt een fout bij elke iteratie. Hoe kleiner dt, hoe nauwkeuriger, maar hoe meer stappen je nodig hebt.",
    "uitleg": "De numerieke methode maakt een fout bij elke iteratie. Hoe kleiner dt, hoe kleiner de fout per stap maar hoe meer stappen je nodig hebt.<br><br>Belangrijk: als je dt kleiner maakt moet je ook het aantal iteraties verhogen om dezelfde totale tijd te simuleren. Bij dt = 1 s en 100 iteraties simuleer je 100 seconden. Bij dt = 0,1 s heb je 1000 iteraties nodig voor dezelfde 100 seconden.<br><br>Bij constante snelheid maakt dt geen verschil want de verandering per stap is altijd exact. Bij versnelling stapelen kleine fouten op en zie je bij grote dt duidelijk dat het model afwijkt.",
    "bouwen": [
      "Je begint met de startwaarden en modelregels van de vrije val, met <var>dt</var> = 1 s.",
      "Stel Max. iteraties zo in dat je 10 s simuleert."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Lees <var>x</var> af op <var>t</var> = 10 s.",
      "Verander <var>dt</var> naar 0,1 s, pas het aantal iteraties aan en simuleer opnieuw. Doe dit nog een keer met <var>dt</var> = 0,01 s.",
      "Vergelijk <var>x</var> na <var>t</var> = 10 s bij elke <var>dt</var> met de exacte formule x = ½·a·t² = 490 m. Hoe groot is de afwijking?"
    ],
    "onderzoekTips": [
      "→ Elke simulatie wordt automatisch een genummerde run in de lijst onder de grafiek, zodat je de runs naast elkaar kunt vergelijken."
    ],
    "hints": [
      {
        "label": "Hint: iteraties aanpassen",
        "text": "Als je dt 10 keer kleiner maakt moet je het aantal iteraties 10 keer groter maken. Voor 10 s bij dt = 0,1 s heb je 100 iteraties nodig."
      },
      {
        "label": "Hint: exacte uitkomst",
        "text": "De exacte uitkomst na 10 s is x = ½ × 9,8 × 100 = 490 m. Hoe groot is de afwijking bij dt = 1 s?"
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 10,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 1000
  },
  {
    "title": "Een kracht die verandert",
    "context": "Luchtweerstand is niet constant: F_w = k·v². Hoe sneller je valt, hoe groter de rem. Er is een eindsnelheid waarbij de krachten in evenwicht zijn.",
    "uitleg": "Tot nu toe was de versnelling constant. Bij een vallend object door lucht is er luchtweerstand. Deze kracht is niet constant maar hangt af van de snelheid:<br><code>Fw = k*v*v</code><br><br>Hoe sneller je beweegt, hoe groter de tegenwerkende kracht. De resulterende kracht is:<br><code>Fres = m*g - Fw</code><br><br>De versnelling is dan: <code>a = Fres/m</code><br><br>Naarmate de snelheid toeneemt neemt Fw toe en neemt Fres af. Er is een punt waarop Fz = Fw en de resulterende kracht nul is. Op dat moment is a = 0 en bereik je de eindsnelheid.<br><br>Let op: Fw, Fres en a zijn tussenvariabelen. Je berekent ze in de modelregels maar ze staan niet in de startwaarden.",
    "bouwen": [
      "Je begint met de startwaarden <var>t</var>, <var>dt</var>, <var>x</var> en <var>v</var>. Voeg <var>m</var> = 1 kg, <var>k</var> = 0,1 kg/m en <var>g</var> = 9,8 m/s² toe.",
      "Voeg de modelregels voor <var>Fw</var>, <var>Fres</var> en <var>a</var> toe, vóór de bestaande regels voor <var>v</var>, <var>x</var> en <var>t</var>."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>v</var> tegen <var>t</var>.",
      "Wat is de eindsnelheid?",
      "Controleer dit met de formule m·g = k·v², opgelost naar <var>v</var>."
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: drie regels toevoegen",
        "text": "Je hebt drie extra regels nodig vóór de bestaande: Fw, Fres en a."
      },
      {
        "label": "Hint: Fres richting",
        "text": "Fw werkt tegen de beweging in (naar boven), dus Fres = m*g - Fw."
      },
      {
        "label": "Hint: eindsnelheid",
        "text": "De eindsnelheid bereik je als a = 0. Dan geldt m·g = k·v², dus v = √(m·g/k) = √(1×9,8/0,1) ≈ 9,9 m/s."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 500,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "0.1",
        "unit": "kg/m"
      },
      {
        "name": "g",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "Fw = k*v*v\nFres = m*g - Fw\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 500
  },
  {
    "title": "De raaklijn",
    "context": "De helling van de raaklijn aan een grafiek geeft de momentane veranderingssnelheid: de afgeleide.",
    "uitleg": "De helling van de raaklijn aan een grafiek geeft de momentane veranderingssnelheid van de y-variabele ten opzichte van de x-variabele. Dit is de afgeleide.<br><br>Voorbeelden:<br>Helling van x-t grafiek = snelheid (dx/dt = v)<br>Helling van v-t grafiek = versnelling (dv/dt = a)<br><br>De raaklijn verbindt dus je grafiek direct met de bijbehorende modelregel.",
    "bouwen": [
      "Je begint met het model van oefening 6. Je hoeft niets in te stellen."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Maak twee grafieken: <var>x</var> tegen <var>t</var> en <var>v</var> tegen <var>t</var>.",
      "Zet de raaklijn op de x-t grafiek op <var>t</var> = 5 s en lees de helling af.",
      "Vergelijk de helling met de waarde van <var>v</var> in de v-t grafiek op hetzelfde tijdstip.",
      "Doe dit ook bij <var>t</var> = 20 s en <var>t</var> = 50 s. Wat valt op bij de eindsnelheid?"
    ],
    "onderzoekTips": [
      "→ Activeer de raaklijn via de knop \"Raaklijn\" boven de grafiek. Selecteer eerst een punt door erop te klikken."
    ],
    "hints": [
      {
        "label": "Hint: helling bij t=0",
        "text": "Bij t = 0 is v = 0, dus Fw = 0. De versnelling is dan a = g = 9,8 m/s². De raaklijn op de v-t grafiek heeft helling 9,8."
      },
      {
        "label": "Hint: helling bij eindsnelheid",
        "text": "Bij de eindsnelheid is de resulterende kracht nul: a = 0. De raaklijn op de v-t grafiek is horizontaal (helling ≈ 0)."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "0.1",
        "unit": "kg/m"
      },
      {
        "name": "g",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "Fw = k*v*v\nFres = m*g - Fw\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 1000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.1",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "0.1",
        "unit": "kg/m"
      },
      {
        "name": "g",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "Fw = k*v*v\nFres = m*g - Fw\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 1000
  },
  {
    "title": "Als ... dan",
    "context": "Met een conditie kun je het gedrag van het model aanpassen als aan een voorwaarde is voldaan.",
    "uitleg": "Soms moet het model een beslissing nemen. Als een bal de grond raakt keert zijn snelheid om. Met als...dan kun je dit aanpakken:<br><code>als x &lt;= 0 dan v = -b*v</code><br><br>Hierbij is b de bouncefactor: een getal tussen 0 en 1 dat aangeeft hoeveel energie behouden blijft. Bij b = 1 verliest de bal geen energie. Bij b = 0 blijft de bal direct liggen.<br><br>Voeg b toe als startwaarde zodat je hem makkelijk kunt aanpassen zonder de modelregels te wijzigen.",
    "bouwen": [
      "Een bal valt van 10 m hoogte. Je begint met de startwaarden en de regels voor <var>v</var>, <var>x</var> en <var>t</var>.",
      "Voeg de startwaarde <var>b</var> = 0,8 toe.",
      "Voeg de als...dan-regel toe: na de snelheidsberekening maar vóór de positieberekening."
    ],
    "bouwTips": [
      "→ Een als...dan regel schrijf je zo: <code>als voorwaarde dan variabele = waarde</code>."
    ],
    "onderzoek": [
      "Plot <var>x</var> tegen <var>t</var>.",
      "Experimenteer met <var>b</var> in de startwaarden. Wat gebeurt er bij <var>b</var> = 1? En bij <var>b</var> = 0,5?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: welke regels?",
        "text": "Je begint met de regels voor v, x en t. Je voegt de als...dan-regel toe tussen de regel voor v en de regel voor x."
      },
      {
        "label": "Hint: volgorde",
        "text": "Bereken eerst de nieuwe v, controleer dan of de bal de grond raakt, bereken dan pas de nieuwe x. Zo: v = v + a*dt, als x &lt;= 0 dan v = -b*v, x = x + v*dt."
      },
      {
        "label": "Hint: bal zakt door grond",
        "text": "Voeg een tweede regel toe om de bal boven de grond te houden: <code>als x &lt;= 0 dan x = 0</code>."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "10",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "-9.8",
        "unit": "m/s²"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 2000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "10",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "-9.8",
        "unit": "m/s²"
      },
      {
        "name": "b",
        "value": "0.8",
        "unit": ""
      }
    ],
    "solModel": "v = v + a*dt\nals x <= 0 dan v = -b*v\nx = x + v*dt\nals x <= 0 dan x = 0\nt = t + dt",
    "solIter": 2000
  },
  {
    "title": "De veer",
    "context": "Een massa aan een veer trilt heen en weer. De kracht is proportioneel aan de uitwijking maar werkt altijd terug naar het midden.",
    "uitleg": "Een massa aan een veer is een van de meest fundamentele systemen in de natuurkunde. De veerkracht trekt het object altijd terug naar de evenwichtspositie:<br><code>F = -k*x</code><br><br>Het minteken is cruciaal: als x positief is (uitgetrokken) werkt de kracht negatief (terug naar midden). Als x negatief is (ingedrukt) werkt de kracht positief.<br><br>De versnelling volgt uit Newton: <code>a = F/m = -k*x/m</code><br><br>Dit leidt tot een periodieke beweging: de harmonische oscillator. De periode hangt alleen af van m en k, niet van de beginuitwijking.",
    "bouwen": [
      "Voeg de startwaarden toe: <var>m</var> = 1 kg, <var>k</var> = 10 N/m, <var>x</var> = 1 m, <var>v</var> = 0 m/s.",
      "Voeg de modelregels voor <var>Fres</var> en <var>a</var> toe, vóór de bestaande regels. Let op het minteken bij de veerkracht."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>x</var> tegen <var>t</var>.",
      "Hoe lang duurt één periode? Vergelijk met T = 2π√(m/k).",
      "Wat gebeurt er als je de beginuitwijking verdubbelt?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: veerkracht",
        "text": "De veerkracht heeft een minteken want hij werkt terug naar de evenwichtspositie: Fres = -k*x."
      },
      {
        "label": "Hint: periode",
        "text": "T = 2π·√(m/k) = 2π·√(1/10) ≈ 2,0 s. Zoom in op de grafiek en klik op twee opeenvolgende pieken om de periode af te lezen."
      },
      {
        "label": "Hint: amplitude",
        "text": "De amplitude verandert als je de beginuitwijking aanpast maar de periode blijft hetzelfde."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 2000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "1",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "10",
        "unit": "N/m"
      }
    ],
    "solModel": "Fres = -k*x\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 2000
  },
  {
    "title": "Demping",
    "context": "In de praktijk verliest een veer energie door wrijving. De dempingskracht is: F_d = -b·v. Het systeem trilt dan steeds minder ver uit.",
    "uitleg": "Hetzelfde veersysteem maar nu met wrijving. De dempingskracht werkt altijd tegen de bewegingsrichting in:<br><code>Fd = -b*v</code><br><br>De resulterende kracht is de som van veerkracht en demping:<br><code>Fres = -k*x - b*v</code><br><br>Bij kleine b trilt het systeem langzaam uit. Bij grote b keert het object terug zonder te trillen: overdemping. De kritische demping ligt bij b = 2·√(m·k). Boven die waarde is er overdemping.",
    "bouwen": [
      "Je begint met het veermodel van oefening 9.",
      "Voeg de startwaarde <var>b</var> = 0,5 toe en pas de regel voor <var>Fres</var> aan zodat de demping meetelt."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Simuleer met demping en daarna zonder (<var>b</var> = 0). Vergelijk de twee runs onder de grafiek.",
      "Verhoog <var>b</var> totdat de trilling verdwijnt. Bij welke waarde van <var>b</var> treedt overdemping op?",
      "Klopt dit met de formule?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: amplitude aflezen",
        "text": "Zoek de eerste piek in x vs t en noteer de waarde. Zoek daarna de piek waarbij x nog maar de helft is."
      },
      {
        "label": "Hint: overdemping ontdekken",
        "text": "Verhoog b geleidelijk (probeer b = 2, 4, 6...). Op een bepaald moment verdwijnt de oscillatie en kruist x de nul niet meer. Die grenswaarde heet de kritische demping; voor een massa-veersysteem is dat b_krit = 2·√(k·m)."
      },
      {
        "label": "Hint: kritische dempingswaarde",
        "text": "Met k = 10 en m = 1 is b_krit = 2·√10 ≈ 6,32. Boven deze waarde is het systeem overgedempt."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "1",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "10",
        "unit": "N/m"
      }
    ],
    "startModel": "Fres = -k*x\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 2000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "1",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "1",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "10",
        "unit": "N/m"
      },
      {
        "name": "b",
        "value": "0.5",
        "unit": ""
      }
    ],
    "solModel": "Fres = -k*x - b*v\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 2000
  },
  {
    "title": "Stopconditie",
    "context": "Met het sleutelwoord STOP kun je de simulatie automatisch beëindigen als aan een conditie is voldaan.",
    "uitleg": "Met STOP kun je de simulatie vroegtijdig beëindigen. Combineer dit met een als...dan:<br><code>als abs(v) &lt; 0.001 dan STOP</code><br><br>We gebruiken abs(v) in plaats van gewoon v omdat de snelheid bij de stuiterende bal van teken wisselt. Als je <code>v &lt; 0.001</code> zou gebruiken zou de conditie altijd waar zijn wanneer de bal omhoog beweegt. Met abs(v) controleer je de absolute waarde ongeacht de richting.<br><br>Let op: kies een kleine drempelwaarde zoals 0,001. Als de drempel te groot is stopt de simulatie direct bij de eerste stuit voordat je iets ziet.",
    "bouwen": [
      "Bouw het stuiterende balmodel van oefening 8 opnieuw op vanuit de basisregels.",
      "Voeg daarna een stopconditie toe."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Experimenteer met de drempelwaarde.",
      "Wanneer stopt het model te vroeg?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: STOP-conditie",
        "text": "Voeg toe: <code>als abs(v) &lt; 0.001 dan STOP</code> vlak voor de tijdstap. Het aantal iteraties staat in de statusbalk."
      },
      {
        "label": "Hint: waarom abs(v)?",
        "text": "Na een stuit is v negatief (de bal beweegt omhoog). Zonder abs zou <code>v &lt; 0.001</code> altijd waar zijn als v negatief is, en stopt de simulatie te vroeg."
      },
      {
        "label": "Hint: drempelwaarde",
        "text": "Een kleinere drempel (0.0001) laat de simulatie langer doorlopen; groter (0.01) stopt eerder. Maar pas op: bij een te grote drempel stopt de simulatie al bij de eerste stuit."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      }
    ],
    "startModel": "v = v + a*dt\nx = x + v*dt\nt = t + dt",
    "startIter": 5000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "10",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "a",
        "value": "-9.8",
        "unit": "m/s²"
      },
      {
        "name": "b",
        "value": "0.8",
        "unit": ""
      }
    ],
    "solModel": "v = v + a*dt\nals x <= 0 dan v = -b*v\nx = x + v*dt\nals x <= 0 dan x = 0\nals abs(v) < 0.001 dan STOP\nt = t + dt",
    "solIter": 5000
  },
  {
    "title": "Bouw je eigen model",
    "context": "Je gaat nu zelf een volledig model bouwen zonder hulp. De bungee jumper valt naar beneden vanaf een brug.",
    "uitleg": "Je gaat nu zelf een volledig model bouwen zonder hulp. De bungee jumper valt naar beneden vanaf hoogte x = 0. Positieve richting is naar beneden.<br><br>Er werken drie krachten:<br>Zwaartekracht: Fz = m·g (naar beneden, positief)<br>Elastische kracht van het touw: Fe = k·(x-L) maar alleen als x &gt; L (naar boven)<br>Luchtweerstand: Fw = b·v² maar de richting hangt af van de beweging. Bij vallen (v &gt; 0) werkt Fw omhoog: Fw = +b·v². Bij stijgen (v &lt; 0) werkt Fw omlaag: Fw = -b·v². Gebruik twee als...dan regels voor Fw.<br><br>Bouw het model op in stappen: begin met alleen de zwaartekracht. Voeg dan de elastische kracht toe. Voeg als laatste de luchtweerstand toe.",
    "bouwen": [
      "Voeg alle startwaarden toe: <var>m</var> = 80 kg, <var>g</var> = 9,8 m/s², <var>k</var> = 20 N/m, <var>L</var> = 10 m, <var>b</var> = 0,5, <var>x</var> = 0 m, <var>v</var> = 0 m/s, <var>dt</var> = 0,01 s.",
      "Schrijf alle modelregels zelf. Er zijn geen standaardregels voorgeladen."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>x</var> tegen <var>t</var>. Hoe diep valt de springer?",
      "Plot <var>v</var> tegen <var>t</var>. Wat is de grootste snelheid, en waar is de springer dan? Waarom juist daar?"
    ],
    "onderzoekTips": [],
    "hints": [
      {
        "label": "Hint: begin simpel",
        "text": "Begin met alleen Fz = m*g en a = Fz/m. Voeg dan de elastische kracht toe met een als...dan."
      },
      {
        "label": "Hint: luchtweerstand richting",
        "text": "Luchtweerstand werkt altijd tegen de beweging in. Bij v &gt; 0 (vallen) werkt Fw omhoog (negatief in Fres), bij v &lt; 0 (stijgen) werkt Fw omlaag (positief in Fres). Gebruik twee als...dan regels:<br><code>als v &gt; 0 dan Fw = b*v*v</code><br><code>als v &lt;= 0 dan Fw = -b*v*v</code>"
      },
      {
        "label": "Hint: tekens controleren",
        "text": "Fres = Fz - Fe - Fw. Fz is altijd positief (naar beneden). Fe is positief als x &gt; L. Fw wisselt van teken afhankelijk van de bewegingsrichting — dat is precies de bedoeling."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      }
    ],
    "startModel": "",
    "startIter": 2000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "v",
        "value": "0",
        "unit": "m/s"
      },
      {
        "name": "m",
        "value": "80",
        "unit": "kg"
      },
      {
        "name": "k",
        "value": "20",
        "unit": "N/m"
      },
      {
        "name": "L",
        "value": "10",
        "unit": "m"
      },
      {
        "name": "b",
        "value": "0.5",
        "unit": ""
      },
      {
        "name": "g",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "Fz = m*g\nals x > L dan Fe = k*(x-L)\nals x <= L dan Fe = 0\nals v > 0 dan Fw = b*v*v\nals v <= 0 dan Fw = -b*v*v\nFres = Fz - Fe - Fw\na = Fres/m\nv = v + a*dt\nx = x + v*dt\nt = t + dt",
    "solIter": 2000
  },
  {
    "title": "Twee dimensies",
    "context": "Tot nu toe bewoog alles in één richting. In twee dimensies heb je twee posities en twee snelheden.",
    "uitleg": "Tot nu toe bewoog alles in één richting. In twee dimensies heb je twee posities (x en y) en twee snelheden (vx en vy). De zwaartekracht werkt alleen in de y-richting.<br><br>Afspraak: omhoog is positief voor y. De beginsnelheid vy is positief (omhoog) en de zwaartekracht is negatief: <code>vy = vy - g*dt</code>.<br><br>De horizontale snelheid vx verandert niet want er is geen horizontale kracht. Dat betekent dat vx constant blijft en je er geen modelregel voor nodig hebt.",
    "bouwen": [
      "Voeg de startwaarden toe: <var>vx</var> = 20 m/s, <var>vy</var> = 30 m/s, <var>g</var> = 9,8 m/s², <var>x</var> = 0 m, <var>y</var> = 0 m, <var>dt</var> = 0,01 s.",
      "Voeg de modelregel voor <var>vy</var> toe.",
      "Voeg een stopconditie toe."
    ],
    "bouwTips": [],
    "onderzoek": [
      "Plot <var>y</var> tegen <var>x</var> voor de baan.",
      "Hoe ver komt de bal?",
      "Wat is de maximale hoogte?"
    ],
    "onderzoekTips": [
      "→ Kies bij x-as: <var>x</var> en bij y-as: <var>y</var> om de parabolische baan te zien."
    ],
    "hints": [
      {
        "label": "Hint: vy regel",
        "text": "vx verandert niet, dus je hebt geen modelregel voor vx nodig. Wel een regel voor vy: vy = vy - g*dt."
      },
      {
        "label": "Hint: stopconditie",
        "text": "De stopconditie is <code>als y &lt;= 0 dan STOP</code>. Zet die na de positieberekening."
      },
      {
        "label": "Hint: bereik en hoogte",
        "text": "Vluchttijd ≈ 2×30/9,8 ≈ 6,1 s. Bereik ≈ 20×6,1 ≈ 122 m. Maximale hoogte ≈ 30²/(2×9,8) ≈ 45,9 m."
      }
    ],
    "startSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      }
    ],
    "startModel": "x = x + vx*dt\ny = y + vy*dt\nt = t + dt",
    "startIter": 1000,
    "solSv": [
      {
        "name": "t",
        "value": "0",
        "unit": "s"
      },
      {
        "name": "dt",
        "value": "0.01",
        "unit": "s"
      },
      {
        "name": "x",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "y",
        "value": "0",
        "unit": "m"
      },
      {
        "name": "vx",
        "value": "20",
        "unit": "m/s"
      },
      {
        "name": "vy",
        "value": "30",
        "unit": "m/s"
      },
      {
        "name": "g",
        "value": "9.8",
        "unit": "m/s²"
      }
    ],
    "solModel": "vy = vy - g*dt\nx = x + vx*dt\ny = y + vy*dt\nals y <= 0 dan STOP\nt = t + dt",
    "solIter": 1000
  }
];
