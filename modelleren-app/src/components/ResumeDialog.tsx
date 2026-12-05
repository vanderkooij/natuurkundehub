import { useEffect, useRef } from "react";

interface Props {
  index: number; // 0-based
  title: string;
  hasWork: boolean;
  onResume: () => void;
  onEmpty: () => void;
  onClose: () => void;
}

/** Vraag bij terugkomen: verder met de oefening van vorige keer, of een leeg model? */
export function ResumeDialog({ index, title, hasWork, onResume, onEmpty, onClose }: Props) {
  const resumeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    resumeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="resume-overlay" onClick={onClose}>
      <div
        className="resume-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="resume-close" title="Sluiten" onClick={onClose}>
          ×
        </button>
        <h2 id="resume-title">Welkom terug</h2>
        <p>
          Vorige keer was je bezig met oefening {index + 1}: <strong>{title}</strong>.
          {hasWork && " Je eigen model is bewaard."}
        </p>
        <div className="resume-actions">
          <button ref={resumeRef} className="learn-start-btn" onClick={onResume}>
            ▶ Verder met oefening {index + 1}
          </button>
          <button className="learn-link-btn" onClick={onEmpty}>
            Begin met een leeg model
          </button>
        </div>
      </div>
    </div>
  );
}
