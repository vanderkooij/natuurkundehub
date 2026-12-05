import { LEARN_EXERCISES } from "../learnExercises";
import { OpdrachtBlok } from "./OpdrachtBlok";

interface Props {
  open: boolean;
  onToggle: () => void;
  done: number[];
  hasWork: (idx: number) => boolean;
  /** Oefening waarvan de link net gekopieerd is (voor de bevestiging op de knop). */
  copiedIdx: number | null;
  /** Welke oefeningen opengeklapt zijn. */
  expanded: number[];
  onToggleExercise: (idx: number) => void;
  onStart: (idx: number, mode: "resume" | "fresh" | "solution") => void;
  onCopyLink: (idx: number) => void;
}

export function LearnSection({ open, onToggle, done, hasWork, copiedIdx, expanded, onToggleExercise, onStart, onCopyLink }: Props) {
  const aantalKlaar = done.length;
  return (
    <div className="collapse">
      <button className="collapse-head" onClick={onToggle}>
        <span>
          Leer modelleren
          {aantalKlaar > 0 && (
            <span className="learn-head-count">
              {aantalKlaar} van {LEARN_EXERCISES.length} gedaan
            </span>
          )}
        </span>
        <span>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="learn-body">
          <p className="learn-intro">
            Doe de oefeningen bij voorkeur op volgorde: elke oefening bouwt voort op de vorige. Je kunt
            ook direct naar een oefening gaan: klik op de titel om hem open te klappen. Een ✓ betekent dat
            je die oefening al gesimuleerd hebt.
          </p>
          {LEARN_EXERCISES.map((ex, i) => {
            const klaar = done.includes(i);
            const eigen = hasWork(i);
            const isOpen = expanded.includes(i);
            return (
              <div key={i} id={"learn-ex-" + i} className={"learn-exercise" + (klaar ? " done" : "")}>
                <button
                  className="learn-ex-header"
                  aria-expanded={isOpen}
                  onClick={() => onToggleExercise(i)}
                >
                  <span className="learn-ex-num">{klaar ? "✓ " + (i + 1) : i + 1}</span>
                  <span>{ex.title}</span>
                  {klaar && <span className="learn-done-badge">✓ gedaan</span>}
                  <span className="learn-ex-chevron">{isOpen ? "▲" : "▼"}</span>
                </button>
                {isOpen && (
                <div className="learn-ex-body">
                  <p style={{ marginBottom: 8 }}>{ex.context}</p>
                  <div className="learn-uitleg" dangerouslySetInnerHTML={{ __html: ex.uitleg }} />
                  <div className="learn-opdracht">
                    <strong>Opdracht</strong>
                    <OpdrachtBlok exercise={ex} />
                  </div>
                  {ex.hints.length > 0 && (
                    <div className="learn-hint-wrap">
                      {ex.hints.map((h, hi) => (
                        <details key={hi}>
                          <summary>{h.label}</summary>
                          <div className="learn-hint-content" dangerouslySetInnerHTML={{ __html: h.text }} />
                        </details>
                      ))}
                    </div>
                  )}
                  <div className="learn-actions">
                    {eigen ? (
                      <>
                        <button className="learn-start-btn" onClick={() => onStart(i, "resume")}>
                          ▶ Verder met je eigen model
                        </button>
                        <button className="learn-link-btn" onClick={() => onStart(i, "fresh")}>
                          ↺ Opnieuw beginnen
                        </button>
                      </>
                    ) : (
                      <button className="learn-start-btn" onClick={() => onStart(i, "fresh")}>
                        ▶ Start deze oefening
                      </button>
                    )}
                    <span className="learn-actions-spacer" />
                    <button className="learn-link-btn" onClick={() => onStart(i, "solution")}>
                      Laat oplossing zien
                    </button>
                    <button
                      className="learn-link-btn"
                      title="Kopieer een link die direct deze oefening opent"
                      onClick={() => onCopyLink(i)}
                    >
                      {copiedIdx === i ? "✓ Link gekopieerd" : "🔗 Link naar deze oefening"}
                    </button>
                  </div>
                </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
