import { useCallback } from "react";

import { useCalibration } from "@/features/calibration/CalibrationState";
import { useTracking } from "@/features/tracking/TrackingState";
import { useVideo, type VideoRotation } from "@/features/video/VideoState";
import { FIT_VIEW } from "@/features/video/videoView";
import { useVideoZoom } from "@/features/video/ZoomState";

/**
 * Draai de video een kwartslag rechtsom. Schaal, assen, meetpunten en de
 * undo-stappen draaien mee, zodat alles op dezelfde plek in de film blijft.
 */
export function useRotateVideo(): () => void {
  const { video, setRotation } = useVideo();
  const { rotateCw: rotateCalibration } = useCalibration();
  const { rotateCw: rotateTracking } = useTracking();
  const { setView } = useVideoZoom();

  return useCallback(() => {
    if (!video) return;
    rotateCalibration(video.width, video.height);
    rotateTracking(video.height);
    setRotation(((video.rotation + 90) % 360) as VideoRotation);
    setView(FIT_VIEW);
  }, [video, rotateCalibration, rotateTracking, setRotation, setView]);
}
