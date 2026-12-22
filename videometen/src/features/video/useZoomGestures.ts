import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

import { useVideoZoom } from "@/features/video/ZoomState";
import { panBy, zoomAt, type Size } from "@/features/video/videoView";

/** Zoveel mag een klik bewegen voordat het schuiven wordt (CSS-px). */
const SLOP_MOUSE = 4;
const SLOP_TOUCH = 10;

interface Gesture {
  /** Vingers of muis op het beeld, met hun laatste plek. */
  pointers: Map<number, { x: number; y: number }>;
  startX: number;
  startY: number;
  slop: number;
  /** Schuiven of knijpen: loslaten zet dan geen punt meer. */
  moved: boolean;
}

/**
 * Bediening op het videobeeld zelf:
 *  - scrollwiel (of knijpen op een touchpad): in- en uitzoomen rond de cursor;
 *  - slepen als je ingezoomd bent: schuiven;
 *  - twee vingers: knijpen en schuiven tegelijk;
 *  - klik of tik: doorgegeven aan wie op dat moment een punt wil (useVideoTap).
 * Stippen en knoppen houden hun eigen sleepactie: die stoppen het event zelf.
 */
export function useZoomGestures(
  stageRef: RefObject<HTMLDivElement | null>,
  stage: Size,
  box: Size,
  active: boolean,
) {
  const { view, setView, tapRef } = useVideoZoom();
  const now = useRef({ view, stage, box });
  now.current = { view, stage, box };
  const gesture = useRef<Gesture | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !active) return;
    // Zelf koppelen: React's onWheel is passief en kan scrollen niet tegenhouden.
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      // Knijpen op een touchpad komt binnen als ctrl+wiel met kleine stapjes.
      const factor = Math.exp(-Math.max(-150, Math.min(150, px)) * (e.ctrlKey ? 0.01 : 0.002));
      const { stage: s, box: b } = now.current;
      setView((v) => zoomAt(v, factor, e.clientX - r.left, e.clientY - r.top, s, b));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [stageRef, active, setView]);

  useEffect(() => () => stopRef.current?.(), []);

  const begin = (e: ReactPointerEvent) => {
    const g: Gesture = {
      pointers: new Map([[e.pointerId, { x: e.clientX, y: e.clientY }]]),
      startX: e.clientX,
      startY: e.clientY,
      slop: e.pointerType === "mouse" ? SLOP_MOUSE : SLOP_TOUCH,
      moved: false,
    };
    gesture.current = g;

    const move = (ev: PointerEvent) => {
      const prev = g.pointers.get(ev.pointerId);
      if (!prev) return;
      const next = { x: ev.clientX, y: ev.clientY };
      const { stage: s, box: b } = now.current;
      if (g.pointers.size >= 2) {
        const other = [...g.pointers].find(([id]) => id !== ev.pointerId)?.[1];
        const r = stageRef.current?.getBoundingClientRect();
        g.pointers.set(ev.pointerId, next);
        if (!other || !r) return;
        const before = Math.hypot(prev.x - other.x, prev.y - other.y);
        const after = Math.hypot(next.x - other.x, next.y - other.y);
        const factor = before > 0 ? after / before : 1;
        const mx = (next.x + other.x) / 2 - r.left;
        const my = (next.y + other.y) / 2 - r.top;
        setView((v) =>
          panBy(
            zoomAt(v, factor, mx, my, s, b),
            (next.x - prev.x) / 2,
            (next.y - prev.y) / 2,
            s,
            b,
          ),
        );
        return;
      }
      if (now.current.view.zoom <= 1) return;
      if (!g.moved) {
        if (Math.hypot(next.x - g.startX, next.y - g.startY) <= g.slop) return;
        g.moved = true;
      }
      g.pointers.set(ev.pointerId, next);
      setView((v) => panBy(v, next.x - prev.x, next.y - prev.y, s, b));
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      gesture.current = null;
      stopRef.current = null;
    };
    const end = (ev: PointerEvent) => {
      if (!g.pointers.delete(ev.pointerId)) return;
      if (g.pointers.size > 0) return;
      stop();
      // De plek waar je neerkwam telt, niet waar je losliet.
      if (!g.moved && ev.type === "pointerup") tapRef.current?.(g.startX, g.startY);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    stopRef.current = stop;
  };

  return {
    // Tweede vinger: ook als die op een stip of knop landt hoort hij bij het knijpen.
    onPointerDownCapture: (e: ReactPointerEvent) => {
      const g = gesture.current;
      if (!g || g.pointers.has(e.pointerId)) return;
      e.stopPropagation();
      if (g.pointers.size >= 2) return;
      g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      g.moved = true;
    },
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.button !== 0 || gesture.current) return;
      begin(e);
    },
  };
}
