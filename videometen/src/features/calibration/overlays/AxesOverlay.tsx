import { useContext, useRef, useState } from "react";

import { isAxisEditing, useCalibration } from "@/features/calibration/CalibrationState";
import { useVideo } from "@/features/video/VideoState";
import { useVideoZoom, VisibleBoundsContext } from "@/features/video/ZoomState";
import { trackPointerDrag } from "@/lib/pointerDrag";

import {
  clampToBounds,
  clientToPixel,
  distanceToEdge,
  frameBounds,
  isInBounds,
  placeRotateHandle,
  type HandleSide,
} from "./geometry";
import { useHandleSize } from "./OverlayScale";

const TEAL = "#0BB5C8";
// Standaard draai je vrij: een helling heeft zelden een ronde hoek. Met Shift
// ingedrukt haakt de as op horizontaal en verticaal (0°, 90°, 180°, 270°).
const SNAP_STEP_DEG = 90;
const SNAP_WINDOW_DEG = 5;

/** Alleen met Shift: snap naar een veelvoud van 90° binnen 5°. */
function maybeSnap(angleRad: number, shiftActive: boolean): number {
  if (!shiftActive) return angleRad;
  const deg = (angleRad * 180) / Math.PI;
  const target = Math.round(deg / SNAP_STEP_DEG) * SNAP_STEP_DEG;
  if (Math.abs(deg - target) < SNAP_WINDOW_DEG) {
    return (target * Math.PI) / 180;
  }
  return angleRad;
}

/**
 * Volledige scherm-vullende as-lijnen vanaf de oorsprong. Pijl-koppen op de
 * +x en +y tip op de viewBox-rand. y blijft 90° loodrecht op x.
 * Drag-to-rotate aan de tip van +x (volgt mee tot de rand).
 */
export function AxesOverlay() {
  const { video } = useVideo();
  const { axes, setAxisAngle, mode, startAxisEdit } = useCalibration();
  const [dragging, setDragging] = useState(false);
  const draggingRef = useRef(false);
  const { view } = useVideoZoom();
  const visible = useContext(VisibleBoundsContext);
  // De halve as waar de knop tijdens het slepen op vastzit.
  const [dragSide, setDragSide] = useState<HandleSide | null>(null);

  const baseHandleR = video
    ? Math.max(4, Math.min(video.width, video.height) * 0.01) / view.zoom
    : 4;
  // Met een vinger: zichtbare knop minstens 7 px, aanraakgebied 44 px doorsnee.
  const { visibleR: handleR, hitR: handleHitR } = useHandleSize(baseHandleR, baseHandleR * 2.2, 7);

  if (!video) return null;

  const W = video.width;
  const H = video.height;
  const strokeWidth = Math.max(1.2, Math.min(W, H) * 0.0022) / view.zoom;
  const labelFs = Math.max(10, Math.min(W, H) * 0.024) / view.zoom;
  const headLen = baseHandleR * 1.8;
  const headW = baseHandleR * 1.2;

  // Screen-space direction vectors (physics y-up → screen y-down: flip y).
  const cosA = Math.cos(axes.angle);
  const sinA = Math.sin(axes.angle);
  const xDir = { x: cosA, y: -sinA };
  const yDir = { x: -sinA, y: -cosA };
  const negXDir = { x: -xDir.x, y: -xDir.y };
  const negYDir = { x: -yDir.x, y: -yDir.y };

  // Afstand tot de rand van het beeld langs elke halve as.
  // Ingezoomd
  // komen pijlen en draaiknop aan de rand van wat je ziet, zodat ze bereikbaar
  // blijven; ligt de oorsprong zelf buiten beeld, dan aan de rand van de video.
  const frame = frameBounds(video);
  const bounds = visible && isInBounds(axes.origin, visible) ? visible : frame;
  const tXPlus = distanceToEdge(axes.origin, xDir, bounds);
  const tXMinus = distanceToEdge(axes.origin, negXDir, bounds);
  const tYPlus = distanceToEdge(axes.origin, yDir, bounds);
  const tYMinus = distanceToEdge(axes.origin, negYDir, bounds);

  const xPlusTip = { x: axes.origin.x + tXPlus * xDir.x, y: axes.origin.y + tXPlus * xDir.y };
  const xMinusTip = {
    x: axes.origin.x + tXMinus * negXDir.x,
    y: axes.origin.y + tXMinus * negXDir.y,
  };
  const yPlusTip = { x: axes.origin.x + tYPlus * yDir.x, y: axes.origin.y + tYPlus * yDir.y };
  const yMinusTip = {
    x: axes.origin.x + tYMinus * negYDir.x,
    y: axes.origin.y + tYMinus * negYDir.y,
  };

  // 11: de POSITIEVE richting kan geflipt zijn (rechts→links, omhoog→omlaag).
  // De aslijnen + rotatie blijven geometrisch gelijk (`angle` ongewijzigd);
  // alleen waar de +x/+y pijlpunt + label staan verandert mee.
  const xPosIsRight = axes.xPositiveDirection === "right";
  const yPosIsUp = axes.yPositiveDirection === "up";
  const xArrowDir = xPosIsRight ? xDir : negXDir;
  const yArrowDir = yPosIsUp ? yDir : negYDir;
  const xArrowTip = xPosIsRight ? xPlusTip : xMinusTip;
  const yArrowTip = yPosIsUp ? yPlusTip : yMinusTip;

  // Inset the rotation handle slightly so the visible circle isn't clipped
  // by the viewBox edge.
  // Met een vinger ruimer, zodat het hele aanraakgebied binnen beeld valt.
  const handleInset = Math.max(handleR * 2.5, handleHitR);
  // Ligt de oorsprong bij de rand, dan komt de knop op een andere halve as:
  // anders valt hij over de oorsprong heen en kun je niet meer draaien.
  const handle = placeRotateHandle(
    axes.origin,
    axes.angle,
    bounds,
    handleInset,
    handleHitR * 2.2,
    dragSide,
  );
  const handleX = handle.point.x;
  const handleY = handle.point.y;
  const handleHit = clampToBounds(handle.point, bounds, handleHitR * 0.6);

  // Arrowhead polygon at tip with given direction.
  const arrowHead = (tip: { x: number; y: number }, dirX: number, dirY: number) => {
    const px = -dirY;
    const py = dirX;
    const base = { x: tip.x - headLen * dirX, y: tip.y - headLen * dirY };
    return [
      tip,
      { x: base.x + headW * px, y: base.y + headW * py },
      { x: base.x - headW * px, y: base.y - headW * py },
    ]
      .map((p) => `${p.x},${p.y}`)
      .join(" ");
  };

  // Label position: a touch inside from the (positive) arrow-tip along its
  // negative-direction, zodat het label op de pijl-tip meebeweegt bij een flip.
  // Met een vinger staat de draaiknop verder naar binnen; schuif het label mee
  // zodat het er niet onder verdwijnt. Met een muis is de extra ruimte 0.
  const labelInset =
    baseHandleR * 4 + (handleInset - baseHandleR * 2.5) + (handleR - baseHandleR) * 1.5;
  const labelX = xArrowTip.x - xArrowDir.x * labelInset;
  const labelYx = xArrowTip.y - xArrowDir.y * labelInset;
  const labelXy = yArrowTip.x - yArrowDir.x * labelInset;
  const labelYy = yArrowTip.y - yArrowDir.y * labelInset;

  const onHandlePointerDown = (e: React.PointerEvent<SVGCircleElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    setDragging(true);
    setDragSide(handle.side);
    draggingRef.current = true;
    const sideAngle = (handle.side * Math.PI) / 2;
    // Hooguit één keer per beeldverversing bijwerken: elke hoekwijziging laat
    // ook tabel en grafieken opnieuw rekenen, en een iPad stuurt meer
    // aanraakgebeurtenissen dan dat bij kan houden (dat voelde schokkerig).
    let laatste: PointerEvent | null = null;
    let raf = 0;
    const pasToe = () => {
      raf = 0;
      if (!draggingRef.current || !laatste) return;
      const p = clientToPixel(svg, laatste.clientX, laatste.clientY);
      if (!p) return;
      const naarKnop = Math.atan2(-(p.y - axes.origin.y), p.x - axes.origin.x) - sideAngle;
      // Terug naar één rondje (−180° tot 180°).
      const raw = Math.atan2(Math.sin(naarKnop), Math.cos(naarKnop));
      setAxisAngle(maybeSnap(raw, laatste.shiftKey));
    };

    trackPointerDrag(
      e,
      (ev) => {
        if (!draggingRef.current) return;
        laatste = ev;
        if (!raf) raf = requestAnimationFrame(pasToe);
      },
      () => {
        if (raf) {
          cancelAnimationFrame(raf);
          pasToe();
        }
        draggingRef.current = false;
        setDragging(false);
        setDragSide(null);
        // 11b: draaiknop slepen in een willekeurige stap → axis-edit. Pas bij
        // loslaten, zodat het beeld niet verspringt onder je vinger.
        if (!isAxisEditing(mode)) startAxisEdit();
      },
    );
  };

  return (
    <g>
      {/* Lijnen, pijlen en labels vangen geen klikken: ze liggen over de
          oorsprong heen, en anders pak je in het midden van de stip de lijn. */}
      <g style={{ pointerEvents: "none" }}>
        {/* Full-screen axis lines (both positive and negative directions). */}
        <g stroke={TEAL} strokeWidth={strokeWidth} fill="none">
          {[xDir, yDir].map((dir, i) => {
            const plus = distanceToEdge(axes.origin, dir, frame);
            const min = distanceToEdge(axes.origin, { x: -dir.x, y: -dir.y }, frame);
            return (
              <line
                key={i}
                x1={axes.origin.x - dir.x * min}
                y1={axes.origin.y - dir.y * min}
                x2={axes.origin.x + dir.x * plus}
                y2={axes.origin.y + dir.y * plus}
              />
            );
          })}
        </g>

        {/* Arrowheads at the positive (mogelijk geflipte) tips. */}
        <polygon points={arrowHead(xArrowTip, xArrowDir.x, xArrowDir.y)} fill={TEAL} />
        <polygon points={arrowHead(yArrowTip, yArrowDir.x, yArrowDir.y)} fill={TEAL} />

        {/* Labels just inside the edge, op de +x/+y pijl-tip. */}
        <text
          x={labelX - xArrowDir.x * labelFs * 0.2}
          y={labelYx - xArrowDir.y * labelFs * 0.2 + labelFs * 0.35}
          fill={TEAL}
          fontSize={labelFs}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
        >
          +x
        </text>
        <text
          x={labelXy - yArrowDir.x * labelFs * 0.2}
          y={labelYy - yArrowDir.y * labelFs * 0.2 + labelFs * 0.35}
          fill={TEAL}
          fontSize={labelFs}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
        >
          +y
        </text>
      </g>

      {/* Draaiknop, iets binnen de rand zodat hij helemaal zichtbaar is. */}
      <circle
        cx={handleHit.x}
        cy={handleHit.y}
        r={handleHitR}
        fill="transparent"
        style={{ cursor: dragging ? "grabbing" : "grab" }}
        onPointerDown={onHandlePointerDown}
      />
      <circle
        cx={handleX}
        cy={handleY}
        r={handleR}
        fill={TEAL}
        stroke="white"
        strokeWidth={strokeWidth * 0.6}
        style={{ pointerEvents: "none" }}
      />
    </g>
  );
}
