import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type RefObject,
  type SetStateAction,
} from "react";

import { useAppMode } from "@/features/app/AppMode";
import type { Bounds } from "@/features/calibration/overlays/geometry";
import { useVideo } from "@/features/video/VideoState";
import { FIT_VIEW, type VideoView } from "@/features/video/videoView";

type TapHandler = (clientX: number, clientY: number) => void;

interface ZoomContextValue {
  view: VideoView;
  setView: Dispatch<SetStateAction<VideoView>>;
  tapRef: RefObject<TapHandler | null>;
}

const ZoomContext = createContext<ZoomContextValue | null>(null);

/**
 * Vergroting van het videobeeld. Staat boven de layouts, zodat hij blijft staan
 * van Meten naar Tracken en van beeldje naar beeldje. Terug naar passend bij een
 * nieuwe video en in Analyseren (daar is het videovak klein). Wordt niet in het
 * project bewaard.
 */
export function ZoomProvider({ children }: { children: ReactNode }) {
  const { video } = useVideo();
  const { mode } = useAppMode();
  const [view, setView] = useState<VideoView>(FIT_VIEW);
  const tapRef = useRef<TapHandler | null>(null);
  const url = video?.url;

  useEffect(() => setView(FIT_VIEW), [url]);
  useEffect(() => {
    if (mode === "analyseren") setView(FIT_VIEW);
  }, [mode]);

  const value = useMemo(() => ({ view, setView, tapRef }), [view]);
  return <ZoomContext.Provider value={value}>{children}</ZoomContext.Provider>;
}

export function useVideoZoom() {
  const ctx = useContext(ZoomContext);
  if (!ctx) throw new Error("useVideoZoom must be used within a ZoomProvider");
  return ctx;
}

/**
 * Vang een klik op het beeld (niet op een knop of stip) zolang `active`. Komt
 * pas bij loslaten, zodat schuiven of knijpen nooit een punt zet.
 */
export function useVideoTap(active: boolean, handler: TapHandler) {
  const { tapRef } = useVideoZoom();
  const latest = useRef(handler);
  latest.current = handler;
  useEffect(() => {
    if (!active) return;
    const tap: TapHandler = (x, y) => latest.current(x, y);
    tapRef.current = tap;
    return () => {
      if (tapRef.current === tap) tapRef.current = null;
    };
  }, [active, tapRef]);
}

/** Het zichtbare deel van de video (videopixels), gezet door VideoPlayer. */
export const VisibleBoundsContext = createContext<Bounds | null>(null);
