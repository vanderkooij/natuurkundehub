import { Check, Pencil, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { AxisDirectionControls } from "@/features/calibration/AxisDirectionControls";
import { useCalibration } from "@/features/calibration/CalibrationState";

/**
 * Uitlegbalk ONDER de video (tussen beeld en afspeelknoppen) tijdens de
 * kalibratie-stappen. Vroeger lag deze tekst onderaan óver het beeld, precies
 * waar de oorsprong standaard staat (linksonder); daardoor zag je niet meer
 * wat je vastpakte. Nu bedekt de uitleg nooit iets van de video.
 *
 * Elke stand heeft een knop om de stap af te sluiten (Klaar of Annuleren),
 * want op een iPad is er geen Esc-toets.
 */
export function InstructionBar() {
  const { mode, scale, scaleDraft, openScaleLengthEditor, clearScale, cancelMode } =
    useCalibration();

  // Schaal bijstellen: sleep de eindpunten, of pas lengte aan / verwijder.
  if (mode === "scale-edit" && scale) {
    return (
      <Bar text="Sleep de eindpunten om de schaal bij te stellen">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-(--text-secondary) pointer-coarse:h-9"
          onClick={openScaleLengthEditor}
        >
          <Pencil className="size-3.5" /> Lengte
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-(--color-destructive) hover:text-(--color-destructive) pointer-coarse:h-9"
          onClick={clearScale}
        >
          <Trash2 className="size-3.5" /> Verwijderen
        </Button>
        <DoneButton onClick={cancelMode} />
      </Bar>
    );
  }

  // 11: assen-stap. Oorsprong slepen naar het begin van de beweging, +x-pijl
  // draaien voor de oriëntatie, en hier de positieve richtingen wisselen.
  if (mode === "axis-edit-by-angle") {
    return (
      <Bar
        text={
          <>
            Sleep de oorsprong (<span className="font-mono text-(--accent)">●</span>) naar het begin
            van je beweging. Draai de +x-pijl om de oriëntatie te wijzigen.
          </>
        }
      >
        <AxisDirectionControls />
        <DoneButton onClick={cancelMode} />
      </Bar>
    );
  }

  let text: string | null = null;
  if (mode === "scale-edit") {
    text =
      scaleDraft.p1 === null ? "Klik het eerste punt op een bekend object" : "Klik het tweede punt";
  } else if (mode === "origin-edit") {
    text = "Klik om de oorsprong te plaatsen";
  }
  if (!text) return null;

  return (
    <Bar text={text}>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1.5 px-2 text-(--text-secondary) pointer-coarse:h-9"
        onClick={cancelMode}
        title="Annuleren (Esc)"
      >
        <X className="size-3.5" /> Annuleren
      </Button>
    </Bar>
  );
}

function Bar({ text, children }: { text: ReactNode; children: ReactNode }) {
  return (
    <div
      className="flex flex-shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t bg-(--bg-card) px-4 py-1.5"
      style={{ borderColor: "var(--border)" }}
    >
      <p className="min-w-0 flex-1 font-display text-[12px] text-(--text-secondary) pointer-coarse:text-[13px]">
        {text}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  );
}

function DoneButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="default"
      size="sm"
      className="h-7 gap-1.5 px-2 pointer-coarse:h-9 pointer-coarse:px-3"
      onClick={onClick}
    >
      <Check className="size-3.5" /> Klaar
    </Button>
  );
}
