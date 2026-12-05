import { useEffect, useState, type ReactNode } from "react";

import type { LearnExercise } from "../learnExercises";

interface Props {
  exercise: LearnExercise;
  /**
   * Compact (opdrachtkaart): alleen de stap die aan de beurt is staat open, de andere
   * is ingeklapt tot één regel die je kunt openklikken. Zonder `active` staan beide open.
   */
  active?: 1 | 2;
  /** Stap 1 is af (er is gesimuleerd): vinkje in de kop. */
  stap1Klaar?: boolean;
  /** Extra onder de lijst van stap 1 (in de kaart: de knop "Opnieuw beginnen"). */
  stap1Extra?: ReactNode;
}

function Tips({ tips, inklapbaar }: { tips: string[]; inklapbaar: boolean }) {
  const [open, setOpen] = useState(false);
  if (tips.length === 0) return null;
  const lijst = tips.map((tip, i) => (
    <div key={i} className="learn-tip" dangerouslySetInnerHTML={{ __html: tip }} />
  ));
  if (!inklapbaar) return <>{lijst}</>;
  return (
    <>
      <button className="opdracht-tips-knop" onClick={() => setOpen((o) => !o)}>
        {open ? "▾" : "▸"} {tips.length === 1 ? "Tip: hoe doe je dat?" : "Tips: hoe doe je dat?"}
      </button>
      {open && lijst}
    </>
  );
}

/** Opdracht in twee stappen: eerst het model bouwen, dan het werkende model onderzoeken. */
export function OpdrachtBlok({ exercise, active, stap1Klaar, stap1Extra }: Props) {
  const [openStap, setOpenStap] = useState<1 | 2 | null>(active ?? null);
  useEffect(() => setOpenStap(active ?? null), [active, exercise]);

  const stappen = [
    { nr: 1 as const, kop: "Bouw je model", items: exercise.bouwen, tips: exercise.bouwTips },
    { nr: 2 as const, kop: "Onderzoek je model", items: exercise.onderzoek, tips: exercise.onderzoekTips },
  ];

  return (
    <>
      {stappen.map((s) => {
        const compact = active !== undefined;
        const open = !compact || openStap === s.nr;
        const cls =
          "opdracht-stap" + (compact && active === s.nr ? " active" : "") + (compact && !open ? " dicht" : "");
        const kop = (
          <>
            <span className="opdracht-stap-nr">{s.nr === 1 && stap1Klaar ? "✓" : s.nr}</span>
            <span>{s.kop}</span>
            {compact && !open && (
              <span className="opdracht-stap-samenvatting">
                {s.nr === 1
                  ? stap1Klaar
                    ? "gesimuleerd"
                    : s.items.length + (s.items.length === 1 ? " stap" : " stappen")
                  : s.items.length + (s.items.length === 1 ? " opdracht" : " opdrachten") +
                    (stap1Klaar ? "" : ", na het simuleren")}
              </span>
            )}
            {compact && <span className="opdracht-stap-pijl">{open ? "▲" : "▼"}</span>}
          </>
        );
        return (
          <div key={s.nr} className={cls}>
            {compact ? (
              <button className="opdracht-stap-kop" onClick={() => setOpenStap(open ? null : s.nr)}>
                {kop}
              </button>
            ) : (
              <div className="opdracht-stap-kop">{kop}</div>
            )}
            {open && (
              <>
                <ol>
                  {s.items.map((item, i) => (
                    <li key={i} dangerouslySetInnerHTML={{ __html: item }} />
                  ))}
                </ol>
                <Tips tips={s.tips} inklapbaar={compact} />
                {s.nr === 1 && stap1Extra}
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
