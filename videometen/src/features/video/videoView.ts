import type { Bounds } from "@/features/calibration/overlays/geometry";

/** Wat je van de video ziet: vergroting en het punt in het midden (0 tot 1). */
export interface VideoView {
  zoom: number;
  cx: number;
  cy: number;
}

export interface Size {
  w: number;
  h: number;
}

export const FIT_VIEW: VideoView = { zoom: 1, cx: 0.5, cy: 0.5 };
export const MAX_ZOOM = 8;
/** Stap van de knoppen + en −. */
export const ZOOM_STEP = 1.5;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Plek en maat van de video op het scherm. `box` is de passende maat bij zoom 1. */
export function layoutView(view: VideoView, stage: Size, box: Size) {
  const w = box.w * view.zoom;
  const h = box.h * view.zoom;
  return {
    left: stage.w / 2 - view.cx * w,
    top: stage.h / 2 - view.cy * h,
    w,
    h,
  };
}

/**
 * Maak van een gewenste plek weer een view. In het midden van het vak ligt altijd
 * een stuk video, dus kwijtraken kan niet. Ruimer dan strikt nodig: ook de rand
 * van de video kun je naar het midden halen, onder de zoomknoppen vandaan.
 */
function viewFromOffset(
  zoom: number,
  left: number,
  top: number,
  stage: Size,
  box: Size,
): VideoView {
  const w = box.w * zoom;
  const h = box.h * zoom;
  if (zoom <= 1 || w <= 0 || h <= 0) return FIT_VIEW;
  return {
    zoom,
    cx: clamp01((stage.w / 2 - left) / w),
    cy: clamp01((stage.h / 2 - top) / h),
  };
}

/** Vergroot met `factor`; het punt onder (x, y) in het vak blijft op zijn plek. */
export function zoomAt(
  view: VideoView,
  factor: number,
  x: number,
  y: number,
  stage: Size,
  box: Size,
): VideoView {
  // Net boven 1 klikt hij vast op passend, zodat je niet op 1,01× blijft hangen.
  let zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor));
  if (zoom < 1.02) zoom = 1;
  const l = layoutView(view, stage, box);
  const f = zoom / view.zoom;
  return viewFromOffset(zoom, x - (x - l.left) * f, y - (y - l.top) * f, stage, box);
}

/** Schuif het beeld mee met een sleepbeweging. */
export function panBy(view: VideoView, dx: number, dy: number, stage: Size, box: Size): VideoView {
  if (view.zoom <= 1) return view;
  const l = layoutView(view, stage, box);
  return viewFromOffset(view.zoom, l.left + dx, l.top + dy, stage, box);
}

/** Het zichtbare deel van de video, in videopixels. */
export function visibleBounds(
  view: VideoView,
  stage: Size,
  box: Size,
  video: { width: number; height: number },
): Bounds {
  const l = layoutView(view, stage, box);
  const kx = l.w > 0 ? video.width / l.w : 0;
  const ky = l.h > 0 ? video.height / l.h : 0;
  return {
    x0: Math.max(0, -l.left * kx),
    y0: Math.max(0, -l.top * ky),
    x1: Math.min(video.width, (stage.w - l.left) * kx),
    y1: Math.min(video.height, (stage.h - l.top) * ky),
  };
}
