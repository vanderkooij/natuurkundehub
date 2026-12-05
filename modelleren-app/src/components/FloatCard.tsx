import { useEffect, useRef, useState } from "react";

import type { LearnExercise } from "../learnExercises";
import { OpdrachtBlok } from "./OpdrachtBlok";

interface Props {
  exercise: LearnExercise;
  index: number; // 0-based
  total: number;
  /** Is er sinds het starten van deze oefening al gesimuleerd? */
  simulated: boolean;
  onClose: () => void;
  onNext: () => void;
  onReadUitleg: () => void;
  onSimulate: () => void;
  /** Foutmelding van de laatste simulatie (staat anders mogelijk onder de kaart). */
  error: string;
  /** Gestart met het eigen model van vorige keer: melding met terugzetknop tot de eerste simulatie. */
  resumedOwnWork: boolean;
  /** Wijkt het model af van het startmodel? Dan kan de leerling opnieuw beginnen. */
  hasOwnWork: boolean;
  onRestart: () => void;
}

export function FloatCard({ exercise, index, total, simulated, onClose, onNext, onReadUitleg, onSimulate, error, resumedOwnWork, hasOwnWork, onRestart }: Props) {
  const [minimized, setMinimized] = useState(false);
  const [hintsOpen, setHintsOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Na simuleren klapt stap 1 in en stap 2 open: begin dan bovenaan.
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [simulated]);
  const drag = useRef<{ sx: number; sy: number; sl: number; st: number } | null>(null);

  // Reset hints/minimize bij wisselen van oefening.
  useEffect(() => {
    setHintsOpen(false);
    setMinimized(false);
  }, [index]);

  function onTopbarDown(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest("button")) return; // niet slepen op knoppen
    const r = cardRef.current!.getBoundingClientRect();
    drag.current = { sx: e.clientX, sy: e.clientY, sl: r.left, st: r.top };
    setPos({ left: r.left, top: r.top });
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    e.preventDefault();
  }
  function onMove(e: MouseEvent) {
    const d = drag.current;
    if (!d) return;
    const w = cardRef.current?.offsetWidth ?? 0;
    const h = cardRef.current?.offsetHeight ?? 0;
    const left = Math.max(8, Math.min(window.innerWidth - w - 8, d.sl + (e.clientX - d.sx)));
    const top = Math.max(8, Math.min(window.innerHeight - h - 8, d.st + (e.clientY - d.sy)));
    setPos({ left, top });
  }
  function onUp() {
    drag.current = null;
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
  }

  const style = pos ? { left: pos.left, top: pos.top, right: "auto", bottom: "auto" } : undefined;

  return (
    <div ref={cardRef} className={"float-card" + (minimized ? " minimized" : "")} style={style}>
      <div className="float-topbar" onMouseDown={onTopbarDown}>
        <span className="float-ex-num">{index + 1}</span>
        <span className="float-title">{exercise.title}</span>
        <button
          className="float-icon-btn"
          title={minimized ? "Uitklappen" : "Minimaliseer"}
          onClick={() => setMinimized((m) => !m)}
        >
          {minimized ? "+" : "−"}
        </button>
        <button className="float-icon-btn" title="Sluiten" onClick={onClose}>
          ×
        </button>
      </div>

      {!minimized && (
        <>
          <div className="float-body" ref={bodyRef}>
            {resumedOwnWork && !simulated && (
              <div className="float-hervat">
                <span>Je gaat verder met je eigen model van vorige keer.</span>
                <button className="learn-link-btn" onClick={onRestart}>
                  ↺ Opnieuw beginnen
                </button>
              </div>
            )}
            {error && <div className="float-error">{error}</div>}
            <div className="float-opdracht">
              <OpdrachtBlok
                exercise={exercise}
                active={simulated ? 2 : 1}
                stap1Klaar={simulated}
                stap1Extra={
                  hasOwnWork && (
                    <button className="opdracht-opnieuw" onClick={onRestart}>
                      ↺ Opnieuw beginnen met het startmodel
                    </button>
                  )
                }
              />
            </div>
            {hintsOpen && (
              <div className="float-hints-list">
                {exercise.hints.map((h, i) => (
                  <details key={i}>
                    <summary>{h.label}</summary>
                    <div className="learn-hint-content" dangerouslySetInnerHTML={{ __html: h.text }} />
                  </details>
                ))}
              </div>
            )}
          </div>
          <div className="float-actions">
            <button
              className={"learn-link-btn" + (hintsOpen ? " aan" : "")}
              onClick={() => setHintsOpen((o) => !o)}
            >
              Hints
            </button>
            <button className="learn-link-btn" onClick={onReadUitleg}>
              Uitleg
            </button>
            <span className="learn-actions-spacer" />
            <button
              className={simulated ? "learn-link-btn" : "learn-start-btn"}
              title="Klaar met stap 1? Simuleer je model."
              onClick={onSimulate}
            >
              {simulated ? "▶ Opnieuw" : "▶ Simuleer"}
            </button>
            {index + 1 < total && (
              <button className={simulated ? "learn-start-btn" : "learn-link-btn"} onClick={onNext}>
                Volgende →
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
