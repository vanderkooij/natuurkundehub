import { describe, expect, it } from "vitest";

import { calibrationReducer, type CalibrationState } from "@/features/calibration/CalibrationState";
import { pixelToWorld } from "@/features/calibration/coords";
import { rotatePixelCw } from "@/features/calibration/overlays/geometry";
import { rotateActionCw } from "@/features/tracking/TrackingState";

const W = 1280;
const H = 720;

function state(overrides: Partial<CalibrationState> = {}): CalibrationState {
  return {
    scale: { p1: { x: 100, y: 200 }, p2: { x: 400, y: 600 }, length: 2, unit: "m" },
    axes: {
      origin: { x: 300, y: 500 },
      angle: 0.4,
      xPositiveDirection: "left",
      yPositiveDirection: "up",
    },
    axesTouched: true,
    mode: "idle",
    scaleDraft: { p1: null, p2: null },
    ...overrides,
  };
}

const turn = (s: CalibrationState, width = W, height = H) =>
  calibrationReducer(s, { type: "ROTATE_CW", width, height });

describe("video een kwartslag draaien", () => {
  it("rechtsom: linksboven komt rechtsboven", () => {
    expect(rotatePixelCw({ x: 0, y: 0 }, H)).toEqual({ x: H, y: 0 });
    expect(rotatePixelCw({ x: 0, y: H }, H)).toEqual({ x: 0, y: 0 });
  });

  it("meetwaarden blijven gelijk", () => {
    const p = { x: 900, y: 120 };
    const voor = state();
    const na = turn(voor);
    const a = pixelToWorld(p, voor.scale!, voor.axes);
    const b = pixelToWorld(rotatePixelCw(p, H), na.scale!, na.axes);
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
  });

  it("vier keer draaien is terug bij af", () => {
    const voor = state();
    let s = voor;
    for (let i = 0; i < 4; i += 1) s = i % 2 ? turn(s, H, W) : turn(s);
    expect(s.scale).toEqual(voor.scale);
    expect(s.axes.origin).toEqual(voor.axes.origin);
    expect(s.axes.angle).toBeCloseTo(voor.axes.angle, 9);
  });

  it("nog niet ingestelde assen krijgen de beginstand van het nieuwe beeld", () => {
    const na = turn(state({ axesTouched: false }));
    expect(na.axes.angle).toBe(0);
    expect(na.axes.origin.x).toBeCloseTo(H * 0.08, 9);
    expect(na.axes.origin.y).toBeCloseTo(W * 0.92, 9);
  });

  it("undo-stappen draaien mee", () => {
    const from = { x: 10, y: 20 };
    const to = { x: 30, y: 40 };
    expect(rotateActionCw({ kind: "move-point", frame: 3, from, to }, H)).toEqual({
      kind: "move-point",
      frame: 3,
      from: { x: 700, y: 10 },
      to: { x: 680, y: 30 },
    });
  });
});
