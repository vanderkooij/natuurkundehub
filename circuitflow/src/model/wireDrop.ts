import { TERMINAL_SPAN, WIPER_OFFSET } from "./componentDefs";
import { GRID, SNAP_RADIUS, componentGeom, incidentCount, resolveVertex, type Pt } from "./geometry";
import { isAnalog } from "./meterSpec";
import type { CircuitComponent, CircuitDoc, ComponentType, Vertex } from "./types";

/** Een onderdeel dat op een draad is gesleept: waar het ertussen komt te zitten. */
export interface WireDrop {
  wireId: string;
  /** Draadstuk tussen knoop `segIndex` en `segIndex + 1`. */
  segIndex: number;
  /** Nieuwe posities van terminal 0 en terminal 1, allebei op het draadstuk. */
  p0: Pt;
  p1: Pt;
}

/** Een gat in de schakeling: twee losse aansluitpunten waar het onderdeel precies tussen past. */
export interface GapDrop {
  /** Bestaande knopen waar terminal 0 en terminal 1 op komen. */
  v0: string;
  v1: string;
  p0: Pt;
  p1: Pt;
}

export type Drop = WireDrop | GapDrop;

interface DropOptions {
  /** Hoe ver het midden van het onderdeel ernaast mag liggen. */
  radius?: number;
  /** Huidige richting van terminal 0 naar terminal 1. */
  dir?: Pt;
  grid?: boolean;
  /** Het onderdeel dat gesleept wordt: telt zelf niet mee. */
  compId?: string;
}

/**
 * Zo veel mag een gat afwijken van de standaardlengte; de pootjes rekken mee.
 * Gelijk aan wat al kon door de aansluitingen los vast te klikken.
 */
const GAP_TOLERANCE = 40;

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
 * Houdt het onderdeel zijn richting op een lijn met richting (ux, uy), of draait
 * het om? Staat het haaks op de lijn, dan een kwartslag rechtsom gedraaid.
 */
function alongSign(dir: Pt, ux: number, uy: number): 1 | -1 {
  let along = dir.x * ux + dir.y * uy;
  if (Math.abs(along) < 0.01 * Math.hypot(dir.x, dir.y)) along = -dir.y * ux + dir.x * uy;
  return along < 0 ? -1 : 1;
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = l2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l2));
  return Math.hypot(p.x - a.x - t * (b.x - a.x), p.y - a.y - t * (b.y - a.y));
}

/** Ligt hier al een draad of een (ander) onderdeel? Dan is het geen gat. */
function occupied(doc: CircuitDoc, p: Pt, compId?: string): boolean {
  for (const c of doc.components) {
    if (c.id === compId) continue;
    const center = c.ports ? { x: c.cx ?? 0, y: c.cy ?? 0 } : componentGeom(doc, c)?.center;
    if (center && Math.hypot(center.x - p.x, center.y - p.y) < 30) return true;
  }
  return doc.wires.some((w) =>
    w.nodes.slice(0, -1).some((n, i) => {
      const a = resolveVertex(doc, n);
      const b = resolveVertex(doc, w.nodes[i + 1]);
      return !!a && !!b && distToSegment(p, a, b) < 2;
    }),
  );
}

/** Het gat waarvan het midden het dichtst bij `center` ligt, of null. */
export function findGapDrop(
  doc: CircuitDoc,
  center: Pt,
  { radius = SNAP_RADIUS, dir = { x: 1, y: 0 }, compId }: DropOptions = {},
): GapDrop | null {
  const self = doc.components.find((c) => c.id === compId);
  const vs = Object.values(doc.vertices).filter((v) => v.id !== self?.v0 && v.id !== self?.v1 && v.id !== self?.v2);
  let best: GapDrop | null = null;
  let bestD = radius;
  for (let i = 0; i < vs.length; i++) {
    for (let j = i + 1; j < vs.length; j++) {
      const a = vs[i];
      const b = vs[j];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (Math.abs(len - TERMINAL_SPAN) > GAP_TOLERANCE) continue;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const d = Math.hypot(mid.x - center.x, mid.y - center.y);
      if (d > bestD || (best && d === bestD)) continue;
      if (doc.components.some((c) => c.ports?.includes(a.id) && c.ports.includes(b.id))) continue;
      if (occupied(doc, mid, compId)) continue;
      const s = alongSign(dir, (b.x - a.x) / len, (b.y - a.y) / len);
      const [q0, q1] = s > 0 ? [a, b] : [b, a];
      bestD = d;
      best = { v0: q0.id, v1: q1.id, p0: { x: q0.x, y: q0.y }, p1: { x: q1.x, y: q1.y } };
    }
  }
  return best;
}

/** Waar klikt het onderdeel vast als je het hier loslaat: in een gat, of anders op een draad. */
export function findDrop(doc: CircuitDoc, center: Pt, opts: DropOptions = {}): Drop | null {
  return findGapDrop(doc, center, opts) ?? findWireDrop(doc, center, opts);
}

/**
 * Het draadstuk waar een onderdeel met middelpunt `center` tussen past, of null
 * als er geen draad dichtbij genoeg ligt of het rechte stuk te kort is.
 * Het onderdeel draait met de draad mee en houdt daarbij zo veel mogelijk zijn
 * eigen richting.
 */
export function findWireDrop(
  doc: CircuitDoc,
  center: Pt,
  { radius = SNAP_RADIUS, dir = { x: 1, y: 0 }, grid = true }: DropOptions = {},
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

      const s = alongSign(dir, ux, uy);
      const at = (q: number): Pt => ({ x: a.x + ux * q, y: a.y + uy * q });
      bestD = d;
      best = { wireId: w.id, segIndex: i, p0: at(t - s * half), p1: at(t + s * half) };
    }
  }
  return best;
}

/** Potmeter: de loper gaat mee en blijft aan dezelfde kant van het onderdeel. */
function placeWiper(doc: CircuitDoc, comp: CircuitComponent, { p0, p1 }: Drop): Record<string, Vertex> {
  const wiper = comp.v2 ? doc.vertices[comp.v2] : undefined;
  const g = componentGeom(doc, comp);
  if (!wiper || !g) return {};
  const side = g.ux * (wiper.y - g.center.y) - g.uy * (wiper.x - g.center.x) > 0 ? 1 : -1;
  const len = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
  const off = (side * WIPER_OFFSET) / len;
  return {
    [wiper.id]: {
      ...wiper,
      x: (p0.x + p1.x) / 2 - (p1.y - p0.y) * off,
      y: (p0.y + p1.y) / 2 + (p1.x - p0.x) * off,
    },
  };
}

/** Zet een los onderdeel op zijn plek: in het gat, of in de draad. */
export function applyDrop(doc: CircuitDoc, compId: string, drop: Drop, newWireId: string): CircuitDoc {
  if ("wireId" in drop) return insertInWire(doc, compId, drop, newWireId);
  const comp = doc.components.find((c) => c.id === compId);
  if (!comp || !doc.vertices[drop.v0] || !doc.vertices[drop.v1]) return doc;
  const vertices = { ...doc.vertices, ...placeWiper(doc, comp, drop) };
  delete vertices[comp.v0];
  delete vertices[comp.v1];
  const components = doc.components.map((c) => (c.id === compId ? { ...c, v0: drop.v0, v1: drop.v1 } : c));
  return { ...doc, vertices, components };
}

/**
 * Zet een los onderdeel in de draad: de draad wordt onderbroken en de twee
 * helften zitten aan de aansluitingen. Valt een aansluiting precies op een
 * bestaande knoop van de draad, dan gebruikt het onderdeel die knoop.
 */
export function insertInWire(doc: CircuitDoc, compId: string, drop: WireDrop, newWireId: string): CircuitDoc {
  const comp = doc.components.find((c) => c.id === compId);
  const wire = doc.wires.find((w) => w.id === drop.wireId);
  if (!comp || !wire) return doc;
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

  const vertices = { ...doc.vertices, ...placeWiper(doc, comp, drop) };
  if (va !== oldA) delete vertices[oldA];
  else vertices[va] = { id: va, ...pa };
  if (vb !== oldB) delete vertices[oldB];
  else vertices[vb] = { id: vb, ...pb };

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
