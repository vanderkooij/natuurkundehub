import { useCallback, useEffect, useRef, useState } from "react";

import { useCalibration } from "@/features/calibration/CalibrationState";
import { useVideo } from "@/features/video/VideoState";
import { formatSeconds } from "@/lib/format";
import { cn } from "@/lib/utils";
import { timeFpsOf } from "@/features/video/videoFile";
import { useCoarsePointer } from "@/lib/useCoarsePointer";

type DragHandle = "position" | "trimStart" | "trimEnd";

/**
 * Maten van de trimbalk. `trimAnchorDy`: hoe ver (px) het grijppunt van een
 * trimknop onder het midden van de balk ligt. `grabTol`: binnen hoeveel px
 * van een grijppunt je een knop vastpakt.
 */
// Muis: dezelfde blokjes onder de balk als bij een vinger (herkenbaar, en los
// van de afspeelpositie te pakken), met een kleiner grijpgebied.
const FINE = {
  zoneClass: "px-2 pt-3 pb-8",
  padX: 8,
  trimAnchorDy: 19,
  grabTol: 13,
  laneSplit: 8,
};
const COARSE = {
  // Ruimte onder de balk voor de trimgrepen.
  zoneClass: "px-3 pt-4 pb-9",
  padX: 12,
  // Greep loopt van 12 tot 34 px onder de bovenkant van de 8 px hoge balk;
  // het midden daarvan ligt 19 px onder het midden van de balk.
  trimAnchorDy: 19,
  grabTol: 26,
  // Grens tussen playhead-strook en trimstrook: de bovenkant van de greep,
  // 8 px onder het midden van de balk.
  laneSplit: 8,
};

export function TrimScrubber() {
  const { video, currentFrame, trim, setFrame, setTrim, snapCurrentFrame } = useVideo();
  // Tijdens stap 2 (Trim) lichten de trimknoppen op.
  const markeer = useCalibration().mode === "trim-edit";
  const coarse = useCoarsePointer();
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragHandle | null>(null);

  // Hover-tooltip-state: welk frame onder de cursor zit + de pixel-positie
  // (track-relatief) waar de tooltip moet staan. Beide null = tooltip uit.
  const [hoverInfo, setHoverInfo] = useState<{ frame: number; trackPx: number } | null>(null);

  const lastFrame = video ? Math.max(0, video.frameCount - 1) : 0;
  const fps = video ? timeFpsOf(video) : 30;
  const g = coarse ? COARSE : FINE;

  const frameFromClientX = useCallback(
    (clientX: number): number => {
      const track = trackRef.current;
      if (!track || !video || lastFrame <= 0) return 0;
      const rect = track.getBoundingClientRect();
      const rel = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return Math.round(rel * lastFrame);
    },
    [video, lastFrame],
  );

  /** Update hover-tooltip op basis van een client-X. */
  const updateHover = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track || !video || lastFrame <= 0) return;
      const rect = track.getBoundingClientRect();
      const trackPx = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const rel = trackPx / rect.width;
      const frame = Math.round(rel * lastFrame);
      setHoverInfo({ frame, trackPx });
    },
    [video, lastFrame],
  );

  const applyDrag = useCallback(
    (handle: DragHandle, clientX: number) => {
      const frame = frameFromClientX(clientX);
      if (handle === "position") {
        // skipSnap tijdens de drag — anders flikkert het naar het dichtstbij
        // meetpunt voordat de gebruiker zijn cursor heeft losgelaten.
        setFrame(frame, { skipSnap: true });
      } else if (handle === "trimStart") {
        // De video loopt mee, zodat je ziet waar het begin komt te liggen.
        const start = Math.min(frame, trim.end);
        setTrim({ start, end: trim.end });
        setFrame(start, { skipSnap: true });
      } else if (handle === "trimEnd") {
        const end = Math.max(frame, trim.start);
        setTrim({ start: trim.start, end });
        setFrame(end, { skipSnap: true });
      }
    },
    [frameFromClientX, setFrame, setTrim, trim.start, trim.end],
  );

  // Global pointer move/up/cancel so the user can drag outside the element.
  // pointercancel: op een iPad kan Safari een sleepbeweging afbreken; dan
  // komt er geen pointerup en zou de sleepactie anders blijven hangen.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      // Tooltip ook tijdens drag bijwerken — toont het rauwe hover-frame,
      // niet de currentFrame (die loopt soms een tick achter).
      if (dragRef.current) {
        applyDrag(dragRef.current, e.clientX);
        updateHover(e.clientX);
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!dragRef.current) return;
      // Bij release van de positie-thumb (of track-klik): snap naar het
      // dichtstbij meetpunt. Trim-handles snappen niet (die hangen aan trim).
      const wasPositionDrag = dragRef.current === "position";
      dragRef.current = null;
      if (wasPositionDrag) snapCurrentFrame();
      // Een vinger zweeft niet: na loslaten de tooltip weghalen.
      if (e.pointerType !== "mouse") setHoverInfo(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [applyDrag, snapCurrentFrame, updateHover]);

  /**
   * Welke knop pakt deze aanraking? De knop waarvan het grijppunt het dichtst
   * bij de vinger of cursor ligt, binnen `g.grabTol` px. Met een vinger hangen
   * de trimknoppen onder de balk en zit de playhead op de balk, zodat ook
   * knoppen op dezelfde plek uit elkaar te houden zijn (hoog = playhead,
   * laag = trimknop). Bij gelijke afstand wint de playhead, net als vroeger
   * toen die bovenop lag. Geen knop dichtbij: null (de playhead springt).
   */
  const pickHandle = (clientX: number, clientY: number): DragHandle | null => {
    const track = trackRef.current;
    if (!track || lastFrame <= 0) return null;
    const rect = track.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - (rect.top + rect.height / 2);
    const xOf = (frame: number) => (frame / lastFrame) * rect.width;
    const candidates: Array<{ handle: DragHandle; d: number }> = [
      { handle: "position", d: Math.hypot(x - xOf(currentFrame), y) },
      { handle: "trimStart", d: Math.hypot(x - xOf(trim.start), y - g.trimAnchorDy) },
      { handle: "trimEnd", d: Math.hypot(x - xOf(trim.end), y - g.trimAnchorDy) },
    ];
    // Met een vinger twee stroken: op of boven de balk alleen de playhead
    // (een tik daar zet de playhead, ook vlak naast een trimknop), eronder
    // alleen de trimgrepen.
    if (g.laneSplit !== null) {
      if (y < g.laneSplit) {
        candidates[1].d = Infinity;
        candidates[2].d = Infinity;
      } else {
        candidates[0].d = Infinity;
      }
    }
    // Beide trimknoppen op dezelfde plek: links ervan = begin, rechts = eind.
    if (trim.start === trim.end) {
      candidates[x < xOf(trim.start) ? 2 : 1].d = Infinity;
    }
    let best: { handle: DragHandle; d: number } | null = null;
    for (const c of candidates) {
      if (c.d <= g.grabTol && (!best || c.d < best.d)) best = c;
    }
    return best?.handle ?? null;
  };

  const onZonePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!video || e.button > 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Pointer al weg (bijv. meteen afgebroken door het systeem): slepen
      // werkt dan nog steeds via de window-listeners.
    }
    const handle = pickHandle(e.clientX, e.clientY);
    if (handle) {
      // Knop vastgepakt: pas bewegen bij slepen, niet meteen verspringen.
      dragRef.current = handle;
    } else {
      // Ergens anders op de balk: playhead springt daarheen en is te slepen.
      dragRef.current = "position";
      applyDrag("position", e.clientX);
    }
    updateHover(e.clientX);
  };

  const onZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!video || e.pointerType !== "mouse") return;
    // Hover-positie bijwerken, ook als we niet aan 't slepen zijn (dan komt
    // de globale listener niet aan bod want dragRef.current is null).
    updateHover(e.clientX);
  };

  const onZonePointerLeave = () => {
    // Tooltip alleen weg als we NIET aan 't slepen zijn, anders verdwijnt
    // 'ie zodra je cursor even buiten de track komt.
    if (!dragRef.current) setHoverInfo(null);
  };

  if (!video || lastFrame <= 0) {
    return (
      <div
        ref={trackRef}
        className="relative h-1.5 flex-1 rounded bg-(--border-solid) opacity-40"
        aria-hidden
      />
    );
  }

  const pct = (frame: number) => (frame / lastFrame) * 100;
  const positionPct = pct(currentFrame);
  const trimStartPct = pct(trim.start);
  const trimEndPct = pct(trim.end);

  const tooltipT = hoverInfo ? hoverInfo.frame / fps : 0;

  const trimHandles = [
    { key: "trimStart", pctVal: trimStartPct, label: "Trim begin" },
    { key: "trimEnd", pctVal: trimEndPct, label: "Trim eind" },
  ];

  return (
    <div
      className={cn("relative flex-1 cursor-pointer touch-none select-none", g.zoneClass)}
      onPointerDown={onZonePointerDown}
      onPointerMove={onZonePointerMove}
      onPointerLeave={onZonePointerLeave}
    >
      {/* Hover-tooltip — boven de track, volgt cursor of vinger mee. */}
      {hoverInfo ? (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 whitespace-nowrap rounded-md border bg-(--bg-card) px-2 py-1 font-mono text-[11px] text-(--text-secondary) shadow-md"
          style={{
            // + zone-padding zodat trackPx (0 = track-left) goed mapt.
            left: g.padX + hoverInfo.trackPx,
            bottom: "calc(100% + 4px)",
            borderColor: "var(--border-solid)",
          }}
        >
          <span className="text-(--text-muted)">frame</span> {hoverInfo.frame}
          <span className="mx-1.5 text-(--text-muted)">·</span>
          {formatSeconds(tooltipT)} s
        </div>
      ) : null}

      {/* Track */}
      <div
        ref={trackRef}
        className="relative h-2 rounded-md bg-(--border-solid)"
        role="slider"
        aria-valuemin={0}
        aria-valuemax={lastFrame}
        aria-valuenow={currentFrame}
        aria-label="Video scrubber"
      >
        {/* Trim range overlay */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 rounded-md bg-(--accent)/30"
          style={{ left: `${trimStartPct}%`, right: `${100 - trimEndPct}%` }}
        />
        {/* Out-of-trim shading on left */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-l-md bg-(--text-muted)/10"
          style={{ width: `${trimStartPct}%` }}
        />
        {/* Out-of-trim shading on right */}
        <div
          className="pointer-events-none absolute top-0 right-0 bottom-0 rounded-r-md bg-(--text-muted)/10"
          style={{ width: `${100 - trimEndPct}%` }}
        />

        {/* Trimknoppen: een streep door de balk met een greep eronder, met muis
            en vinger gelijk. Alleen weergave; vastpakken gaat via pickHandle
            op de hele zone. */}
        {trimHandles.map(({ key, pctVal, label }) => (
          <div
            key={key}
            aria-label={label}
            className="pointer-events-none absolute top-0"
            style={{ left: `${pctVal}%` }}
          >
            <div className="absolute -top-1.5 h-[22px] w-[3px] -translate-x-1/2 rounded-sm bg-(--accent)" />
            <div
              className={cn(
                "absolute top-3 flex h-[22px] w-[18px] -translate-x-1/2 items-center justify-center gap-[3px] rounded-md bg-(--accent) shadow-[0_0_0_2px_var(--bg-card)]",
                markeer && "animate-pulse shadow-[0_0_0_3px_var(--accent-amber)]",
              )}
            >
              <span className="h-2.5 w-px bg-white/70" />
              <span className="h-2.5 w-px bg-white/70" />
            </div>
          </div>
        ))}

        {/* Position thumb (on top) */}
        <div
          aria-label="Huidige frame"
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--accent) shadow-[0_0_0_3px_var(--accent-glow)]",
            coarse ? "h-6 w-6 border-2 border-white" : "h-3 w-3",
          )}
          style={{ left: `${positionPct}%` }}
        />
      </div>
    </div>
  );
}
