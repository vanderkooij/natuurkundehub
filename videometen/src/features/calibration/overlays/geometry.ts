import type { Pixel } from "@/features/calibration/CalibrationState";

/** Rechthoek in videopixels. */
export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function frameBounds(video: { width: number; height: number }): Bounds {
  return { x0: 0, y0: 0, x1: video.width, y1: video.height };
}

/**
 * Houd een punt binnen `b`. Buiten het videobeeld wordt niets getekend en komt
 * geen klik aan: een punt dat daar belandt, kun je nooit meer pakken.
 * Met `margin` blijft het zoveel van de rand af (voor een aanraakvlak).
 */
export function clampToBounds(p: Pixel, b: Bounds, margin = 0): Pixel {
  const mx = Math.min(margin, (b.x1 - b.x0) / 2);
  const my = Math.min(margin, (b.y1 - b.y0) / 2);
  return {
    x: Math.min(b.x1 - mx, Math.max(b.x0 + mx, p.x)),
    y: Math.min(b.y1 - my, Math.max(b.y0 + my, p.y)),
  };
}

export function isInBounds(p: Pixel, b: Bounds): boolean {
  return p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1;
}

/** Schermpositie (clientX/Y) naar videopixels, voor de overlay-SVG. */
export function clientToPixel(svg: SVGSVGElement, clientX: number, clientY: number): Pixel | null {
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const w = svg.viewBox.baseVal.width || 1;
  const h = svg.viewBox.baseVal.height || 1;
  return {
    x: ((clientX - rect.left) / rect.width) * w,
    y: ((clientY - rect.top) / rect.height) * h,
  };
}

/**
 * Afstand van `origin` langs eenheidsvector `dir` tot de rand van `b`.
 * 0 als de rand al bereikt is.
 */
export function distanceToEdge(origin: Pixel, dir: Pixel, b: Bounds): number {
  const EPS = 1e-9;
  let t = Infinity;
  if (dir.x > EPS) t = Math.min(t, (b.x1 - origin.x) / dir.x);
  if (dir.x < -EPS) t = Math.min(t, (b.x0 - origin.x) / dir.x);
  if (dir.y > EPS) t = Math.min(t, (b.y1 - origin.y) / dir.y);
  if (dir.y < -EPS) t = Math.min(t, (b.y0 - origin.y) / dir.y);
  return Number.isFinite(t) ? Math.max(0, t) : 0;
}

/** Plek van een punt nadat het beeld (hoogte `height`) een kwartslag rechtsom draait. */
export function rotatePixelCw(p: Pixel, height: number): Pixel {
  return { x: height - p.y, y: p.x };
}

/** Welke halve as de draaiknop draagt, in kwartslagen linksom vanaf de x-as. */
export type HandleSide = 0 | 1 | 2 | 3;

/** Schermrichting (y omlaag) van een halve as bij hoek `angle`. */
export function sideDirection(angle: number, side: HandleSide): Pixel {
  const a = angle + (side * Math.PI) / 2;
  return { x: Math.cos(a), y: -Math.sin(a) };
}

/**
 * Plek voor de draaiknop. Normaal aan het eind van de x-as. Ligt de oorsprong
 * daar zo dicht bij de rand dat de knop over de oorsprong zou vallen, dan komt
 * hij op een andere halve as; er past er altijd minstens één in beeld.
 * Met `fixedSide` blijft hij tijdens het slepen op dezelfde as.
 */
export function placeRotateHandle(
  origin: Pixel,
  angle: number,
  b: Bounds,
  inset: number,
  minDistance: number,
  fixedSide?: HandleSide | null,
): { side: HandleSide; point: Pixel } {
  const reach = (side: HandleSide) => distanceToEdge(origin, sideDirection(angle, side), b) - inset;
  let side: HandleSide = 0;
  if (fixedSide !== undefined && fixedSide !== null) {
    side = fixedSide;
  } else {
    const order: HandleSide[] = [0, 2, 1, 3];
    side =
      order.find((s) => reach(s) >= minDistance) ??
      order.reduce((best, s) => (reach(s) > reach(best) ? s : best));
  }
  const dir = sideDirection(angle, side);
  const d = Math.max(0, reach(side));
  return { side, point: { x: origin.x + dir.x * d, y: origin.y + dir.y * d } };
}
