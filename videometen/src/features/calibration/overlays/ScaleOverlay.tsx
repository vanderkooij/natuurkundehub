import { useRef } from "react";

import { useCalibration } from "@/features/calibration/CalibrationState";
import { useVideo } from "@/features/video/VideoState";
import { useVideoZoom } from "@/features/video/ZoomState";
import { formatSigFigs } from "@/lib/numbers";
import { trackPointerDrag } from "@/lib/pointerDrag";

import { clampToBounds, clientToPixel, frameBounds } from "./geometry";
import { useHandleSize } from "./OverlayScale";

const AMBER = "#D4923A";

/**
 * Schaal-streep + handles. Zichtbaarheidsregels:
 *   - mode === "idle" of axis-edit-by-angle of origin-edit → niets renderen
 *   - mode === "scale-edit" → toon streep + sleepbare endpoint-handles als er een
 *     gecommitteerde schaal is, of draft-dots/lijn tijdens placing
 *
 * Tijdens slepen: de world-length blijft staan; alleen de pixel-afstand
 * verandert dus impliciet de scale-factor (m/px) verschuift.
 */
export function ScaleOverlay() {
  const { video } = useVideo();
  const { scale, scaleDraft, mode, updateScalePoint } = useCalibration();
  const { view } = useVideoZoom();
  const draggingRef = useRef<"p1" | "p2" | null>(null);

  const startHandleDrag = (which: "p1" | "p2") => (e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.ownerSVGElement;
    const start = svg ? clientToPixel(svg, e.clientX, e.clientY) : null;
    if (!svg || !start || !video || !scale) return;
    // Verschil tussen vinger en eindpunt bewaren, zodat het punt niet verspringt.
    const grab = { x: scale[which].x - start.x, y: scale[which].y - start.y };
    const bounds = frameBounds(video);
    draggingRef.current = which;

    trackPointerDrag(
      e,
      (ev) => {
        if (!draggingRef.current) return;
        const p = clientToPixel(svg, ev.clientX, ev.clientY);
        if (!p) return;
        updateScalePoint(
          draggingRef.current,
          clampToBounds({ x: p.x + grab.x, y: p.y + grab.y }, bounds),
        );
      },
      () => {
        draggingRef.current = null;
      },
    );
  };

  // Delen door de zoom: op het scherm blijven punten en lijn even groot.
  const baseHandleR = video
    ? Math.max(5, Math.min(video.width, video.height) * 0.011) / view.zoom
    : 5;
  const { visibleR: handleR, hitR: handleHitR } = useHandleSize(baseHandleR, baseHandleR * 2.2, 6);

  if (!video) return null;
  // Hidden in any mode other than scale-edit.
  if (mode !== "scale-edit") return null;

  const tick = Math.max(6, Math.min(video.width, video.height) * 0.012) / view.zoom;
  const strokeWidth = Math.max(1.5, Math.min(video.width, video.height) * 0.003) / view.zoom;
  const fontSize = Math.max(10, Math.min(video.width, video.height) * 0.022) / view.zoom;

  // Editing sub-mode: committed scale + draggable handles.
  if (scale) {
    const midX = (scale.p1.x + scale.p2.x) / 2;
    const midY = (scale.p1.y + scale.p2.y) / 2;
    const label = `${formatSigFigs(scale.length)} ${scale.unit}`;
    return (
      <g>
        <g stroke={AMBER} fill="none" strokeWidth={strokeWidth}>
          <line x1={scale.p1.x} y1={scale.p1.y} x2={scale.p2.x} y2={scale.p2.y} />
        </g>
        {/* Label above midpoint */}
        <text
          x={midX}
          y={midY - tick * 2}
          fill={AMBER}
          fontSize={fontSize}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
        >
          {label}
        </text>
        {/* Endpoint handles */}
        {(["p1", "p2"] as const).map((which) => {
          const p = scale[which];
          const hit = clampToBounds(p, frameBounds(video), handleHitR * 0.6);
          return (
            <g key={which}>
              <circle
                cx={hit.x}
                cy={hit.y}
                r={handleHitR}
                fill="transparent"
                style={{ cursor: "move" }}
                onPointerDown={startHandleDrag(which)}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={handleR}
                fill={AMBER}
                stroke="white"
                strokeWidth={strokeWidth * 0.6}
                style={{ pointerEvents: "none" }}
              />
            </g>
          );
        })}
      </g>
    );
  }

  // Placing sub-mode: no committed scale yet, show draft dots/lijn.
  if (scaleDraft.p1) {
    return (
      <g fill={AMBER} stroke={AMBER}>
        <circle cx={scaleDraft.p1.x} cy={scaleDraft.p1.y} r={tick * 0.8} stroke="none" />
        {scaleDraft.p2 ? (
          <>
            <line
              x1={scaleDraft.p1.x}
              y1={scaleDraft.p1.y}
              x2={scaleDraft.p2.x}
              y2={scaleDraft.p2.y}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <circle cx={scaleDraft.p2.x} cy={scaleDraft.p2.y} r={tick * 0.8} stroke="none" />
          </>
        ) : null}
      </g>
    );
  }

  return null;
}
