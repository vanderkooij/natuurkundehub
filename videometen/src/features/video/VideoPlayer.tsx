import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { useZoomGestures } from "@/features/video/useZoomGestures";
import { useVideo } from "@/features/video/VideoState";
import { layoutView, visibleBounds } from "@/features/video/videoView";
import { ZoomButtons } from "@/features/video/ZoomButtons";
import { useVideoZoom, VisibleBoundsContext } from "@/features/video/ZoomState";

/** Compute the largest box of `aspectW × aspectH` that fits inside `outer`. */
function fitBox(outerW: number, outerH: number, aspectW: number, aspectH: number) {
  if (aspectW <= 0 || aspectH <= 0 || outerW <= 0 || outerH <= 0) return { w: 0, h: 0 };
  const aspect = aspectW / aspectH;
  const fitW = outerH * aspect;
  if (fitW <= outerW) return { w: fitW, h: outerH };
  return { w: outerW, h: outerW / aspect };
}

/**
 * Renders the <video> element and keeps it in sync with VideoState:
 *  - state.currentFrame -> video.currentTime
 *  - video.timeupdate    -> state.currentFrame (during playback)
 *  - video.play/pause    -> state.isPlaying
 *
 * Children are rendered as an absolutely-positioned overlay layer that shares
 * the *exact* rendered video bounds — perfect for SVG overlays that need to
 * align with the native pixel grid.
 */
export function VideoPlayer({ children }: { children?: ReactNode }) {
  const {
    video,
    currentFrame,
    isPlaying,
    videoRef,
    setFrame,
    setPlaying,
    snapCurrentFrame,
    reportPlaybackError,
  } = useVideo();
  const localRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [stage, setStage] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const { view } = useVideoZoom();
  const gestures = useZoomGestures(stageRef, stage, box, !!video);
  const visible = useMemo(
    () => (video && box.w > 0 ? visibleBounds(view, stage, box, video) : null),
    [view, stage, box, video],
  );

  // Expose to context
  useEffect(() => {
    videoRef.current = localRef.current;
    return () => {
      videoRef.current = null;
    };
  }, [videoRef]);

  // Recompute the letterboxed bounds whenever the stage or video aspect changes.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || !video) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setStage({ w: rect.width, h: rect.height });
      setBox(fitBox(rect.width, rect.height, video.width, video.height));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [video]);

  // When state seeks, push to the element (but don't fight active playback).
  //
  // MID-FRAME SEEK: we zoeken naar (frame + 0,5)/fps, niet frame/fps. Frame N
  // beslaat het interval [N/fps, (N+1)/fps) in de mediatijdlijn; exact op de
  // grens zoeken laat browsers structureel het VORIGE frame zien (floating-
  // point landt net vóór de grens). Empirisch geverifieerd: boundary-seek
  // toont frame N−1, mid-frame-seek toont frame N. Zonder deze offset hoort
  // elke klik van de leerling bij het verkeerde frame (±1/fps op alle t's).
  useEffect(() => {
    const el = localRef.current;
    if (!el || !video) return;
    if (el.paused === false) return;
    const target = (currentFrame + 0.5) / video.fps;
    if (Math.abs(el.currentTime - target) > 1 / (video.fps * 2)) {
      try {
        el.currentTime = target;
      } catch {
        /* ignore */
      }
    }
  }, [currentFrame, video]);

  if (!video) return null;

  // Ingezoomd is de video groter dan het vak; de rest valt buiten beeld.
  const place = layoutView(view, stage, box);
  const sideways = video.rotation % 180 !== 0;

  const onTimeUpdate = () => {
    const el = localRef.current;
    if (!el) return;
    // Tijdens playback skipSnap zodat de video soepel doorloopt; bij `pause`
    // (onPause-handler) snappen we currentFrame alsnog naar het dichtstbij
    // meetpunt. floor (niet round): frame N loopt van N/fps tot (N+1)/fps,
    // dus floor geeft het frame dat op dít moment gepresenteerd wordt — en
    // mapt de mid-frame-seek (N + 0,5)/fps exact terug naar N.
    setFrame(Math.floor(el.currentTime * video.fps), { skipSnap: true });
  };

  return (
    <div
      ref={stageRef}
      className="relative h-full w-full overflow-hidden bg-[#1a1f2e]"
      style={{ touchAction: "none" }}
      {...gestures}
    >
      {/* Subtle background grid (only visible if box hasn't filled the stage). */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div
        className="absolute"
        style={{ left: place.left, top: place.top, width: place.w, height: place.h }}
      >
        <video
          ref={localRef}
          src={video.url}
          className="absolute left-1/2 top-1/2 max-w-none"
          // Op zijn kant heeft het element de maten van het bestand; de draaiing
          // laat het precies in het vak vallen.
          style={{
            width: sideways ? place.h : place.w,
            height: sideways ? place.w : place.h,
            transform: `translate(-50%, -50%) rotate(${video.rotation}deg)`,
          }}
          playsInline
          controls={false}
          onTimeUpdate={onTimeUpdate}
          onError={(e) => {
            const err = e.currentTarget.error;
            reportPlaybackError(err?.code ?? null, err?.message);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => {
            setPlaying(false);
            // Bij pauzeren snap naar dichtstbij meetpunt (in tracking-modus
            // is snap uitgezet → no-op).
            snapCurrentFrame();
          }}
          onEnded={() => {
            setPlaying(false);
            snapCurrentFrame();
          }}
        />
        {/* Overlay slot — same bounds as the video, pixel-coord context for children. */}
        {box.w > 0 && box.h > 0 ? (
          <VisibleBoundsContext.Provider value={visible}>
            <div className="absolute inset-0 h-full w-full">{children}</div>
          </VisibleBoundsContext.Provider>
        ) : null}
      </div>

      <ZoomButtons stage={stage} box={box} />

      {!isPlaying ? (
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-black/40 px-2 py-1 font-mono text-[10px] text-white/80">
          gepauzeerd
        </div>
      ) : null}
    </div>
  );
}
