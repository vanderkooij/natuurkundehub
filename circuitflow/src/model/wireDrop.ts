import { TERMINAL_SPAN, WIPER_OFFSET } from "./componentDefs";
import { GRID, SNAP_RADIUS, componentGeom, incidentCount, resolveVertex, type Pt } from "./geometry";
import { isAnalog } from "./meterSpec";
import type { CircuitComponent, CircuitDoc, ComponentType } from "./types";

/** Een onderdeel dat op een draad is gesleept: waar het ertussen komt te zitten. */
export interface WireDrop {
  wireId: string;
  /** Draadstuk tussen knoop `segIndex` en `segIndex + 1`. */
  segIndex: number;
  /** Nieuwe posities van terminal 0 en terminal 1, allebei op het draadstuk. */
  p0: Pt;
  p1: Pt;
}

/** Een restje draad korter dan dit laten we niet staan: dan schuift het onderdeel tot de hoek. */
const MIN_REST = 8;

/**
 * Mag dit type vanzelf in een draad klikken? De voltmeter niet: die hoort
 * parallel. De analoge meters niet: die hebben vier poorten in een kast.
 */
export function canInsertInWire(type: ComponentType): boolean {
  return type !== "voltmeter" && !isAnalog(type);
}

/** Zit het onderdeel nog nergens aan vast? */
export function isLoose(doc: CircuitDoc, comp: CircuitComponent): boolean {
  return [comp.v0, comp.v1, ...(comp.v2 ? [comp.v2] : [])].every((vid) => incidentCount(doc, vid) === 1);
}

/**
 * Het draadstuk waar een onderdeel met middelpunt `center` tussen past, of null
 * als er geen draad dichtbij genoeg ligt of het rechte stuk te kort is.
 * `dir` is de huidige richting van terminal 0 naar 1; het onderdeel draait met
 * de draad mee en houdt daarbij zo veel mogelijk zijn eigen richting.
 */
export function findWireDrop(
  doc: CircuitDoc,
  center: Pt,
  { radius = SNAP_RADIUS, dir = { x: 1, y: 0 }, grid = true }: { radius?: number; dir?: Pt; grid?: boolean } = {},
): WireDrop | null {
  const half = TERMINAL_SPAN / 2;
  let best: WireDrop | null = null;
  let bestD = radius;
  for (const w of doc.wires) {
    for (let i = 0; i < w.nodes.length - 1; i++) {
      const a = resolveVertex(doc, w.nodes[i]);
      const b = resolveVertex(doc, w.nodes[i + 1]);
      if (!a || !b) continue;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < TERMINAL_SPAN - 0.5) continue;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      let t = (center.x - a.x) * ux + (center.y - a.y) * uy;
      const onSeg = Math.min(len, Math.max(0, t));
      const d = Math.hypot(center.x - a.x - ux * onSeg, center.y - a.y - uy * onSeg);
      if (d > bestD || (best && d === bestD)) continue;

      // Op een rechte horizontale of verticale draad: aansluitingen op het raster.
      if (grid && Math.abs(uy) < 1e-6) t = (Math.round((a.x + ux * t) / GRID) * GRID - a.x) * ux;
      else if (grid && Math.abs(ux) < 1e-6) t = (Math.round((a.y + uy * t) / GRID) * GRID - a.y) * uy;
      if (len - half - t < MIN_REST) t = len - half;
      if (t - half < MIN_REST) t = half;

      // Terminal 0 aan de kant die het best bij de huidige richting past; staat
      // het onderdeel haaks op de draad, dan een kwartslag rechtsom gedraaid.
      let along = dir.x * ux + dir.y * uy;
      if (Math.abs(along) < 0.01 * Math.hypot(dir.x, dir.y)) along = -dir.y * ux + dir.x * uy;
      const s = along < 0 ? -1 : 1;
      const at = (q: number): Pt => ({ x: a.x + ux * q, y: a.y + uy * q });
      bestD = d;
      best = { wireId: w.id, segIndex: i, p0: at(t - s * half), p1: at(t + s * half) };
    }
  }
  return best;
}

/**
 * Zet een los onderdeel in de draad: de draad wordt onderbroken en de twee
 * helften zitten aan de aansluitingen. Valt een aansluiting precies op een
 * bestaande knoop van de draad, dan gebruikt het onderdeel die knoop.
 */
export function insertInWire(doc: CircuitDoc, compId: string, drop: WireDrop, newWireId: string): CircuitDoc {
  const comp = doc.components.find((c) => c.id === compId);
  const wire = doc.wires.find((w) => w.id === drop.wireId);
  const g = comp && componentGeom(doc, comp);
  if (!comp || !g || !wire) return doc;
  const na = wire.nodes[drop.segIndex];
  const nb = wire.nodes[drop.segIndex + 1];
  const a = resolveVertex(doc, na);
  const b = resolveVertex(doc, nb);
  if (!a || !b) return doc;

  const d = (p: Pt, q: Pt) => Math.hypot(p.x - q.x, p.y - q.y);
  const zeroFirst = d(drop.p0, a) <= d(drop.p1, a);
  const [pa, pb] = zeroFirst ? [drop.p0, drop.p1] : [drop.p1, drop.p0];
  const [oldA, oldB] = zeroFirst ? [comp.v0, comp.v1] : [comp.v1, comp.v0];
  const va = d(pa, a) < 0.5 ? na : oldA;
  const vb = d(pb, b) < 0.5 ? nb : oldB;

  const vertices = { ...doc.vertices };
  if (va !== oldA) delete vertices[oldA];
  else vertices[va] = { id: va, ...pa };
  if (vb !== oldB) delete vertices[oldB];
  else vertices[vb] = { id: vb, ...pb };

  const wiper = comp.v2 ? doc.vertices[comp.v2] : undefined;
  if (wiper) {
    // Potmeter: de loper blijft aan dezelfde kant van het onderdeel.
    const cross = g.ux * (wiper.y - g.center.y) - g.uy * (wiper.x - g.center.x);
    const side = cross > 0 ? 1 : -1;
    const ux = (drop.p1.x - drop.p0.x) / TERMINAL_SPAN;
    const uy = (drop.p1.y - drop.p0.y) / TERMINAL_SPAN;
    vertices[wiper.id] = {
      ...wiper,
      x: (drop.p0.x + drop.p1.x) / 2 - uy * side * WIPER_OFFSET,
      y: (drop.p0.y + drop.p1.y) / 2 + ux * side * WIPER_OFFSET,
    };
  }

  const before = wire.nodes.slice(0, drop.segIndex + 1);
  if (va !== na) before.push(va);
  const after = wire.nodes.slice(drop.segIndex + 1);
  if (vb !== nb) after.unshift(vb);
  const parts = [before, after].filter((nodes) => nodes.length >= 2);
  const wires = doc.wires.flatMap((w) =>
    w.id === wire.id ? parts.map((nodes, i) => ({ id: i === 0 ? w.id : newWireId, nodes })) : [w],
  );
  const [v0, v1] = zeroFirst ? [va, vb] : [vb, va];
  const components = doc.components.map((c) => (c.id === compId ? { ...c, v0, v1 } : c));
  return { ...doc, vertices, components, wires };
}
