import { describe, expect, it } from "vitest";

import { clampToBounds, distanceToEdge, frameBounds, placeRotateHandle } from "./geometry";

const B = frameBounds({ width: 1000, height: 600 });

describe("clampToBounds", () => {
  it("laat een punt in beeld met rust en houdt de rest bij de rand", () => {
    expect(clampToBounds({ x: 200, y: 300 }, B)).toEqual({ x: 200, y: 300 });
    expect(clampToBounds({ x: -400, y: 5000 }, B)).toEqual({ x: 0, y: 600 });
    expect(clampToBounds({ x: 1200, y: -1 }, B, 20)).toEqual({ x: 980, y: 20 });
  });
});

describe("distanceToEdge", () => {
  it("meet tot de eerste rand, en 0 als je er al op zit", () => {
    expect(distanceToEdge({ x: 100, y: 300 }, { x: 1, y: 0 }, B)).toBe(900);
    expect(distanceToEdge({ x: 1000, y: 300 }, { x: 1, y: 0 }, B)).toBe(0);
  });
});

describe("placeRotateHandle", () => {
  it("staat normaal aan het eind van de x-as", () => {
    const h = placeRotateHandle({ x: 80, y: 550 }, 0, B, 20, 40);
    expect(h.side).toBe(0);
    expect(h.point).toEqual({ x: 980, y: 550 });
  });

  it("is vanaf elke plek langs de rand en bij elke hoek te pakken", () => {
    for (let x = 0; x <= 1000; x += 50) {
      for (let y = 0; y <= 600; y += 50) {
        for (let deg = 0; deg < 360; deg += 5) {
          const { point } = placeRotateHandle({ x, y }, (deg * Math.PI) / 180, B, 20, 40);
          const msg = `oorsprong ${x},${y} hoek ${deg}`;
          expect(point.x, msg).toBeGreaterThanOrEqual(-1e-6);
          expect(point.x, msg).toBeLessThanOrEqual(1000 + 1e-6);
          expect(point.y, msg).toBeGreaterThanOrEqual(-1e-6);
          expect(point.y, msg).toBeLessThanOrEqual(600 + 1e-6);
          expect(Math.hypot(point.x - x, point.y - y), msg).toBeGreaterThanOrEqual(40);
        }
      }
    }
  });

  it("wisselt tijdens het slepen niet van as", () => {
    expect(placeRotateHandle({ x: 990, y: 300 }, 0, B, 20, 40, 0).side).toBe(0);
  });
});
