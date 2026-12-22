import { Pane, PaneHeader } from "@/_reusable/ThreePaneLayout";
import { useAppMode } from "@/features/app/AppMode";
import { InstructionBar } from "@/features/calibration/InstructionBar";
import { ScaleChip } from "@/features/calibration/ScaleChip";
import { ScaleDialog } from "@/features/calibration/ScaleDialog";
import { useEscapeMode } from "@/features/calibration/useEscapeMode";
import { CalibrationOverlay } from "@/features/calibration/overlays/CalibrationOverlay";
import { FrameStepChip } from "@/features/tracking/FrameStepChip";
import { TrailColorChip } from "@/features/tracking/TrailColorChip";
import { UndoRedoButtons } from "@/features/tracking/UndoRedoButtons";
import { FpsChip } from "@/features/video/FpsChip";
import { RotateButton } from "@/features/video/RotateButton";
import { SlowmoQuestion } from "@/features/video/SlowmoQuestion";
import { VideoControls } from "@/features/video/VideoControls";
import { VideoDropZone } from "@/features/video/VideoDropZone";
import { VideoPlayer } from "@/features/video/VideoPlayer";
import { useFpsDetection } from "@/features/video/useFpsDetection";
import { useVideo } from "@/features/video/VideoState";

export function VideoPane() {
  const { video } = useVideo();
  const { mode: appMode } = useAppMode();
  useFpsDetection();
  useEscapeMode();

  return (
    <Pane>
      <PaneHeader
        title="Video"
        actions={
          video ? (
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {/* In Analyseren is het videovak smal en is de video al ingesteld. */}
              {appMode === "meten" ? <RotateButton /> : null}
              <FpsChip />
              <TrailColorChip />
              <ScaleChip />
              <FrameStepChip />
              {/* Alleen op touchschermen: een iPad zonder toetsenbord heeft geen
                  Ctrl+Z. Met een muis blijft de kop op één regel (Chromebook). */}
              <UndoRedoButtons compact className="hidden pointer-coarse:flex" />
            </div>
          ) : null
        }
      />
      <div className="relative flex flex-1 min-h-0 flex-col">
        {video ? (
          <VideoPlayer>
            <CalibrationOverlay />
          </VideoPlayer>
        ) : (
          <VideoDropZone />
        )}
        {/* Stap 1: verplichte slowmotion-vraag, groot in het midden van het beeld. */}
        <SlowmoQuestion />
      </div>
      {/* Uitleg bij schaal/assen staat onder het beeld, nooit eroverheen. */}
      {video ? <InstructionBar /> : null}
      {video ? <VideoControls /> : null}

      {/* Dialogs are portalled — render once when video is present. De hoek-
          input-dialog is in 08c verwijderd; assen draaien gaat via de sleep-
          handle aan de +x-tip (AxesOverlay). */}
      {video ? <ScaleDialog /> : null}
    </Pane>
  );
}
