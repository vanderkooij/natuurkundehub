import { useRef } from "react";

import { isAxisEditing, useCalibration } from "@/features/calibration/CalibrationState";
import { useVideo } from "@/features/video/VideoState";
import { useVideoZoom } from "@/features/video/ZoomState";
import { trackPointerDrag } from "@/lib/pointerDrag";

import { clampToBounds, clientToPixel, frameBounds } from "./geometry";
import { useHandleSize } from "./OverlayScale";

const TEAL = "#0BB5C8";

/**
 * Sleepbare oorsprong-marker. Werkt altijd (behalve tijdens scale-edit,
 * waar de root-overlay ons pointer-events afpakt).
 */
export function OriginMarker() {
  const { video } = useVideo();
  const { axes, setOrigin, mode, startAxisEdit } = useCalibration();
  const { view } = useVideoZoom();
  const dragging = useRef(false);

  const onPointerDown = (e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.ownerSVGElement;
    const start = svg ? clientToPixel(svg, e.clientX, e.clientY) : null;
    if (!svg || !start || !video) return;
    // Je pakt de stip zelden precies in het midden; bewaar dat verschil, zodat
    // hij niet verspringt zodra je begint te slepen.
    const grab = { x: axes.origin.x - start.x, y: axes.origin.y - start.y };
    const bounds = frameBounds(video);
    dragging.current = true;
    trackPointerDrag(
      e,
      (ev) => {
        if (!dragging.current) return;
        const p = clientToPixel(svg, ev.clientX, ev.clientY);
        if (p) setOrigin(clampToBounds({ x: p.x + grab.x, y: p.y + grab.y }, bounds));
      },
      () => {
        dragging.current = false;
        // 11b: oorsprong slepen in een willekeurige stap → axis-edit, zodat de
        // uitleg + richtingknoppen verschijnen. Pas bij loslaten: de uitlegbalk
        // onder de video maakt het beeld iets kleiner, en dat mag niet gebeuren
        // terwijl je vinger de oorsprong vasthoudt.
        if (!isAxisEditing(mode)) startAxisEdit();
      },
    );
  };

  // Delen door de zoom: op het scherm blijft de stip even groot, zodat hij
  // ingezoomd niet de plek bedekt die je zoekt.
  const baseR = video ? Math.max(4, Math.min(video.width, video.height) * 0.008) / view.zoom : 4;
  const { visibleR: r, hitR } = useHandleSize(baseR, baseR * 2.5, 6);

  if (!video) return null;

  // Aan de rand schuift het pakgebied iets naar binnen, anders blijft er in een
  // hoek maar een kwart van over.
  const hit = clampToBounds(axes.origin, frameBounds(video), hitR * 0.6);

  const labelFs = Math.max(10, Math.min(video.width, video.height) * 0.022) / view.zoom;

  return (
    <g onPointerDown={onPointerDown} style={{ cursor: dragging.current ? "grabbing" : "grab" }}>
      {/* Larger transparent hit area for easier grabbing. */}
      <circle cx={hit.x} cy={hit.y} r={hitR} fill="transparent" />
      <circle cx={axes.origin.x} cy={axes.origin.y} r={r} fill={TEAL} />
      <text
        x={axes.origin.x - r * 1.6}
        y={axes.origin.y + r * 2.5}
        fill={TEAL}
        fontSize={labelFs}
        fontFamily="JetBrains Mono, monospace"
      >
        O
      </text>
    </g>
  );
}
