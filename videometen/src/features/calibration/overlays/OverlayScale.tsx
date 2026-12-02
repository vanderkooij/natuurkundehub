import { createContext, useContext } from "react";

import { TOUCH_HIT_RADIUS_CSS_PX, useCoarsePointer } from "@/lib/useCoarsePointer";

/**
 * Hoeveel videopixels (viewBox-eenheden) één CSS-pixel op het scherm is.
 * De overlay werkt in videopixels; zonder deze factor krimpen knoppen mee
 * met het videovenster en worden ze op een iPad te klein voor een vinger.
 * Gezet door `CalibrationOverlay` met een ResizeObserver.
 */
export const OverlayScaleContext = createContext(1);

export function useOverlayScale(): number {
  return useContext(OverlayScaleContext);
}

/**
 * Maat voor een sleepknop, in videopixels. Met een muis precies de
 * meegegeven maten; met een vinger minstens `minVisibleCssPx` zichtbaar en
 * een aanraakgebied van minstens 44 px doorsnee op het scherm.
 */
export function useHandleSize(
  visibleR: number,
  hitR: number,
  minVisibleCssPx: number,
): { visibleR: number; hitR: number } {
  const unitsPerPx = useOverlayScale();
  const coarse = useCoarsePointer();
  if (!coarse) return { visibleR, hitR };
  return {
    visibleR: Math.max(visibleR, minVisibleCssPx * unitsPerPx),
    hitR: Math.max(hitR, TOUCH_HIT_RADIUS_CSS_PX * unitsPerPx),
  };
}
