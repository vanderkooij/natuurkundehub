import { describe, expect, it } from "vitest";

import { FIT_VIEW, layoutView, MAX_ZOOM, panBy, visibleBounds, zoomAt } from "./videoView";

// Breed vak met een 16:9-video: balken links en rechts.
const stage = { w: 1300, h: 400 };
const box = { w: 711, h: 400 };
const video = { width: 1280, height: 720 };

describe("videoView", () => {
  it("passend: video in het midden, alles zichtbaar", () => {
    expect(layoutView(FIT_VIEW, stage, box)).toEqual({ left: 294.5, top: 0, w: 711, h: 400 });
    expect(visibleBounds(FIT_VIEW, stage, box, video)).toEqual({ x0: 0, y0: 0, x1: 1280, y1: 720 });
  });

  it("inzoomen houdt het punt onder de cursor op zijn plek", () => {
    const [x, y] = [600, 220];
    const voor = layoutView(FIT_VIEW, stage, box);
    const view = zoomAt(FIT_VIEW, 4, x, y, stage, box);
    const na = layoutView(view, stage, box);
    expect((x - na.left) / na.w).toBeCloseTo((x - voor.left) / voor.w, 6);
    expect((y - na.top) / na.h).toBeCloseTo((y - voor.top) / voor.h, 6);
  });

  it("ook in kleine stapjes vlak bij de rand van de video", () => {
    const [x, y] = [300, 395];
    const voor = layoutView(FIT_VIEW, stage, box);
    let view = FIT_VIEW;
    for (let i = 0; i < 10; i += 1) view = zoomAt(view, 1.2, x, y, stage, box);
    const na = layoutView(view, stage, box);
    expect((x - na.left) / na.w).toBeCloseTo((x - voor.left) / voor.w, 6);
    expect((y - na.top) / na.h).toBeCloseTo((y - voor.top) / voor.h, 6);
  });

  it("blijft tussen passend en het maximum", () => {
    expect(zoomAt(FIT_VIEW, 100, 0, 0, stage, box).zoom).toBe(MAX_ZOOM);
    const in3 = zoomAt(FIT_VIEW, 3, 100, 100, stage, box);
    expect(zoomAt(in3, 0.01, 100, 100, stage, box)).toEqual(FIT_VIEW);
  });

  it("schuiven kan de video niet uit beeld duwen", () => {
    const view = zoomAt(FIT_VIEW, 3, 650, 200, stage, box);
    for (const [dx, dy] of [
      [9999, 9999],
      [-9999, -9999],
    ]) {
      const b = visibleBounds(panBy(view, dx, dy, stage, box), stage, box, video);
      expect(b.x1 - b.x0).toBeGreaterThan(300);
      expect(b.y1 - b.y0).toBeGreaterThan(100);
    }
  });

  it("passend valt er niets te schuiven", () => {
    expect(panBy(FIT_VIEW, 50, 50, stage, box)).toBe(FIT_VIEW);
  });
});
