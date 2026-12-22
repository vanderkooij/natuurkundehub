import { describe, expect, it } from "vitest";

import { toNetlist } from "../netlist";
import type { CircuitDoc } from "../types";
import { canInsertInWire, findDrop, findGapDrop, findWireDrop, insertInWire, isLoose } from "../wireDrop";
import { solve } from "@/sim";
import { historyReducer, INITIAL_HISTORY, reducer } from "@/state/useCircuit";

const v = (id: string, x: number, y: number) => ({ id, x, y });

/** Bron van 6 V bovenaan, daaronder één draad met drie hoeken: kortgesloten. */
function ring(): CircuitDoc {
  return {
    vertices: { p: v("p", 0, 0), m: v("m", 120, 0), a: v("a", 400, 0), b: v("b", 400, 300), c: v("c", 0, 300) },
    components: [{ id: "bron", type: "source", v0: "p", v1: "m", mirrored: false, values: { emf: 6 } }],
    wires: [{ id: "w", nodes: ["m", "a", "b", "c", "p"] }],
  };
}
const add = (d: CircuitDoc, type: "resistor" | "potmeter", cx: number, cy: number) => {
  const drop = findWireDrop(d, { x: cx, y: cy });
  return reducer(d, {
    t: "addComponent", id: "r", type, v0: "r0", v1: "r1", v2: type === "potmeter" ? "r2" : undefined, cx, cy,
    drop: drop ? { ...drop, newWireId: "w2" } : undefined,
  });
};

describe("onderdeel op een draad slepen", () => {
  it("horizontaal: de stroom loopt door het onderdeel, niet erlangs", () => {
    const d = add(ring(), "resistor", 203, 292);
    expect(d.vertices.r0).toEqual(v("r0", 140, 300));
    expect(d.vertices.r1).toEqual(v("r1", 260, 300));
    expect(d.wires).toEqual([
      { id: "w", nodes: ["m", "a", "b", "r1"] },
      { id: "w2", nodes: ["r0", "c", "p"] },
    ]);
    const r = solve(toNetlist(d));
    expect(r.shortedSources).toEqual([]);
    expect(Math.abs(r.elementCurrents.get("r") ?? 0)).toBeCloseTo(0.6, 6);
  });

  it("verticaal: draait mee, terminal 0 boven", () => {
    const d = add(ring(), "resistor", 405, 150);
    expect(d.vertices.r0).toEqual(v("r0", 400, 80 + 20 * Math.round((150 - 140) / 20)));
    expect(d.vertices.r1.x).toBe(400);
    expect(d.vertices.r1.y - d.vertices.r0.y).toBe(120);
  });

  it("te ver van de draad: geen doel", () => {
    expect(findWireDrop(ring(), { x: 200, y: 270 })).toBeNull();
  });

  it("vlak bij een hoek: schuift op en gebruikt de hoekknoop", () => {
    const d = add(ring(), "resistor", 10, 300);
    expect(d.components[1].v0).toBe("c");
    expect(d.vertices.r0).toBeUndefined();
    expect(d.vertices.r1).toEqual(v("r1", 120, 300));
    expect(Math.abs(solve(toNetlist(d)).elementCurrents.get("r") ?? 0)).toBeCloseTo(0.6, 6);
  });

  it("recht stuk te kort: geen doel; precies lang genoeg: de draad verdwijnt", () => {
    const kort = (len: number): CircuitDoc => ({
      vertices: { a: v("a", 0, 0), b: v("b", len, 0) }, components: [], wires: [{ id: "w", nodes: ["a", "b"] }],
    });
    expect(findWireDrop(kort(100), { x: 50, y: 0 })).toBeNull();
    const d = add(kort(120), "resistor", 60, 0);
    expect(d.wires).toEqual([]);
    expect(d.components[0]).toMatchObject({ v0: "a", v1: "b" });
  });

  it("schuine draad: beide aansluitingen op de draad", () => {
    const d: CircuitDoc = {
      vertices: { a: v("a", 0, 0), b: v("b", 300, 400) }, components: [], wires: [{ id: "w", nodes: ["a", "b"] }],
    };
    const { p0, p1 } = findWireDrop(d, { x: 150, y: 200 })!;
    for (const p of [p0, p1]) expect(p.y / p.x).toBeCloseTo(4 / 3, 9);
    expect(Math.hypot(p1.x - p0.x, p1.y - p0.y)).toBeCloseTo(120, 9);
  });

  it("houdt de eigen richting: een omgedraaid onderdeel blijft omgedraaid", () => {
    const { p0, p1 } = findWireDrop(ring(), { x: 200, y: 300 }, { dir: { x: -120, y: 0 } })!;
    expect(p0.x).toBeGreaterThan(p1.x);
  });

  it("potmeter: de loper draait mee en blijft aan zijn kant", () => {
    expect(add(ring(), "potmeter", 200, 300).vertices.r2).toEqual(v("r2", 200, 260));
    const d = add(ring(), "potmeter", 400, 160);
    expect(d.vertices.r2).toEqual(v("r2", 440, 160));
  });

  it("voltmeter en analoge meters klikken niet vanzelf in, ampèremeter wel", () => {
    expect(canInsertInWire("voltmeter")).toBe(false);
    expect(canInsertInWire("analogAmmeter")).toBe(false);
    expect(canInsertInWire("ammeter")).toBe(true);
  });

  it("alleen een onderdeel dat nergens aan vastzit is los", () => {
    const d = reducer(ring(), { t: "addComponent", id: "r", type: "lamp", v0: "r0", v1: "r1", cx: 200, cy: 150 });
    expect(isLoose(d, d.components[1])).toBe(true);
    expect(isLoose(d, d.components[0])).toBe(false);
  });

  it("één undo herstelt alles, zowel bij nieuw als bij verslepen", () => {
    const start = { ...INITIAL_HISTORY, present: ring() };
    const drop = findWireDrop(ring(), { x: 200, y: 300 })!;
    const nieuw = historyReducer(start, {
      t: "addComponent", id: "r", type: "lamp", v0: "r0", v1: "r1", cx: 200, cy: 300, drop: { ...drop, newWireId: "w2" },
    });
    expect(historyReducer(nieuw, { t: "undo" }).present).toEqual(ring());

    let h = historyReducer(start, { t: "addComponent", id: "r", type: "lamp", v0: "r0", v1: "r1", cx: 200, cy: 150 });
    const los = h.present;
    h = historyReducer(h, { t: "moveComponent", id: "r", p0: { x: 140, y: 280 }, p1: { x: 260, y: 280 } });
    h = historyReducer(h, { t: "applyDrop", id: "r", drop, newWireId: "w2" });
    expect(h.present.wires).toHaveLength(2);
    expect(historyReducer(h, { t: "undo" }).present).toEqual(los);
  });

  it("onbekende draad: niets verandert", () => {
    const d = ring();
    expect(insertInWire(d, "bron", { wireId: "x", segIndex: 0, p0: { x: 0, y: 0 }, p1: { x: 1, y: 0 } }, "n")).toBe(d);
  });
});

describe("onderdeel in een gat slepen", () => {
  /** Kring met een lamp erin die net is weggehaald. */
  function metGat(cx = 200, cy = 300): CircuitDoc {
    return reducer(add(ring(), "resistor", cx, cy), { t: "deleteComponent", id: "r" });
  }
  const inGat = (d: CircuitDoc, type: "resistor" | "potmeter", cx: number, cy: number) =>
    reducer(d, {
      t: "addComponent", id: "n", type, v0: "n0", v1: "n1", v2: type === "potmeter" ? "n2" : undefined, cx, cy,
      drop: { ...findDrop(d, { x: cx, y: cy })!, newWireId: "x" },
    });

  it.each([[200, 300], [400, 160]])("vervangen op (%i, %i) sluit de kring weer", (cx, cy) => {
    const gat = metGat(cx, cy);
    expect(solve(toNetlist(gat)).elementCurrents.get("bron") ?? 0).toBeCloseTo(0, 9);
    const d = inGat(gat, "resistor", cx + 9, cy - 12);
    expect(d.wires).toEqual(gat.wires);
    expect(Object.keys(d.vertices).sort()).toEqual(Object.keys(gat.vertices).sort());
    expect(Math.abs(solve(toNetlist(d)).elementCurrents.get("n") ?? 0)).toBeCloseTo(0.6, 6);
  });

  it("ook de bron zelf is te vervangen", () => {
    const d = reducer(ring(), { t: "deleteComponent", id: "bron" });
    expect(findDrop(d, { x: 60, y: 5 })).toMatchObject({ v0: "p", v1: "m" });
  });

  it("potmeter in een verticaal gat: loper mee, geen verweesde knopen", () => {
    const d = inGat(metGat(400, 160), "potmeter", 400, 160);
    expect(d.vertices.n2).toEqual(v("n2", 440, 160));
    expect(d.vertices.n0).toBeUndefined();
  });

  it("geen gat waar al een onderdeel of draad ligt, of als het te groot is", () => {
    expect(findGapDrop(ring(), { x: 60, y: 0 })).toBeNull();
    const recht: CircuitDoc = {
      vertices: { a: v("a", 0, 0), k: v("k", 60, 0), b: v("b", 120, 0) }, components: [], wires: [{ id: "w", nodes: ["a", "k", "b"] }],
    };
    expect(findGapDrop(recht, { x: 60, y: 0 })).toBeNull();
    const ver: CircuitDoc = {
      vertices: { a: v("a", 0, 0), b: v("b", 40, 0), c: v("c", 240, 0), d: v("d", 300, 0) }, components: [],
      wires: [{ id: "w", nodes: ["a", "b"] }, { id: "x", nodes: ["c", "d"] }],
    };
    expect(findGapDrop(ver, { x: 140, y: 0 })).toBeNull();
  });

  it("verslepen: de eigen aansluitpunten tellen niet als gat, één undo herstelt", () => {
    const los = reducer(metGat(), { t: "addComponent", id: "n", type: "lamp", v0: "n0", v1: "n1", cx: 200, cy: 150 });
    expect(findDrop(los, { x: 200, y: 150 }, { compId: "n" })).toBeNull();
    let h = historyReducer({ ...INITIAL_HISTORY, present: los }, { t: "moveComponent", id: "n", p0: { x: 140, y: 280 }, p1: { x: 260, y: 280 } });
    const drop = findDrop(h.present, { x: 200, y: 290 }, { compId: "n" })!;
    h = historyReducer(h, { t: "applyDrop", id: "n", drop, newWireId: "x" });
    expect(Math.abs(solve(toNetlist(h.present)).elementCurrents.get("n") ?? 0)).toBeGreaterThan(0.1);
    expect(historyReducer(h, { t: "undo" }).present).toEqual(los);
  });
});
