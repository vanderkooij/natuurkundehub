import { Check, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { AxisDirectionControls } from "@/features/calibration/AxisDirectionControls";
import { useCalibration } from "@/features/calibration/CalibrationState";
import { cn } from "@/lib/utils";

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
  const {
    mode,
    scale,
    scaleDraft,
    axesTouched,
    openScaleLengthEditor,
    clearScale,
    resetAxes,
    cancelMode,
  } = useCalibration();

  // Schaal bijstellen: sleep de eindpunten, of pas lengte aan / verwijder.
  if (mode === "scale-edit" && scale) {
    return (
      <Bar
        stap="Stap 3 van 4 · Schaal"
        text={
          axesTouched
            ? "Sleep de eindpunten om de schaal bij te stellen. Klik op Klaar als het goed staat."
            : "Staat de schaal goed? Sleep anders de eindpunten bij. Klik op Klaar; daarna leg je het assenstelsel op de plek waar de beweging plaatsvindt."
        }
      >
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
        stap="Stap 4 van 4 · Assen"
        text={
          <>
            Leg het assenstelsel op de beweging: sleep de oorsprong (
            <span className="font-mono text-(--accent)">●</span>) naar de plek waar de beweging
            begint. Draai de assen als dat helpt, bijvoorbeeld met de x-as langs een helling. Klik
            op Klaar als het goed staat.
          </>
        }
      >
        <AxisDirectionControls />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 gap-1.5 px-2 text-(--text-secondary) pointer-coarse:h-9"
          onClick={resetAxes}
          title="Oorsprong en draaiing terug naar de beginstand"
        >
          <RotateCcw className="size-3.5" /> Assen terugzetten
        </Button>
        <DoneButton onClick={cancelMode} />
      </Bar>
    );
  }

  // Stap 2 Trim: alleen uitleg; het slepen zelf gebeurt op de tijdbalk.
  if (mode === "trim-edit") {
    return (
      <Bar
        stap="Stap 2 van 4 · Trim"
        text="Sleep de blokjes onder de tijdbalk naar het begin en het eind van de beweging. Alleen dat stuk telt mee. Geen trim nodig? Klik dan meteen op Klaar."
      >
        <DoneButton onClick={cancelMode} />
      </Bar>
    );
  }

  let text: string | null = null;
  let stap: string | undefined;
  if (mode === "scale-edit") {
    stap = "Stap 3 van 4 · Schaal";
    text =
      scaleDraft.p1 === null
        ? "Zoek in beeld iets waarvan je de lengte weet, zoals een meetlat. Klik op het ene uiteinde."
        : "Klik nu op het andere uiteinde. Daarna vul je de lengte in.";
  } else if (mode === "origin-edit") {
    text = "Klik om de oorsprong te plaatsen";
  }
  if (!text) return null;

  return (
    <Bar stap={stap} text={text}>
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

function Bar({ stap, text, children }: { stap?: string; text: ReactNode; children: ReactNode }) {
  // Met een stap erbij valt de balk op (accentkleur), zodat duidelijk is dat
  // er nu iets van je verwacht wordt.
  return (
    <div
      className={cn(
        "flex flex-shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t px-4 py-1.5",
        stap ? "border-l-4 border-l-(--accent) bg-(--accent)/[0.07] py-2" : "bg-(--bg-card)",
      )}
      style={{ borderTopColor: "var(--border)" }}
    >
      {stap ? (
        <span className="flex-shrink-0 rounded-full bg-(--accent) px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
          {stap}
        </span>
      ) : null}
      {/* basis 14rem: bij weinig ruimte (klein videovak) gaan de knoppen onder de
          tekst staan, in plaats van de tekst tot één woord per regel te knijpen. */}
      <p className="min-w-0 flex-[1_1_14rem] font-display text-[12px] text-(--text-secondary) pointer-coarse:text-[13px]">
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
