import { ArrowLeft, Minus, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { COMPONENT_DEFS, POT_HALF } from "@/model/componentDefs";
import { GRID, SNAP_RADIUS, componentGeom, dist, nearestSnap, resolveVertex, snapToGrid, type Pt } from "@/model/geometry";
import { computeFlows } from "@/model/flows";
import { DIODE_IMAX, LED_IMAX } from "@/model/ledSpec";
import { activeRange, ANALOG_H, ANALOG_SPEC, ANALOG_W, isAnalog } from "@/model/meterSpec";
import { toNetlist } from "@/model/netlist";
import { probeContact, probeVoltage, type ProbeState } from "@/model/probe";
import { sweepIU, sweepLedColors } from "@/model/sweep";
import { canInsertInWire, findDrop, isLoose, type Drop } from "@/model/wireDrop";
import type { CircuitDoc, ComponentType } from "@/model/types";
import { importNotice, parseSketch, sketchToDoc } from "@/lib/fromSketch";
import { niceStep } from "@/lib/values";
import { docToJson, exportPng, jsonToDoc, sharePayloadFromHash, sketchBackUrl, sketchFlowUrl, sketchFromHash } from "@/lib/io";
import { docSignature, docToSketchExport } from "@/lib/toSketch";
import { GraphPanel } from "@/ui/GraphPanel";
import { ValuesTable } from "@/ui/ValuesTable";
import { CanvasOverlay, type FlowMode } from "@/render/CanvasOverlay";
import { AnalogMeter } from "@/render/svg/AnalogMeter";
import { CircuitSvg, type MultiSelection, type Selection } from "@/render/svg/CircuitSvg";
import { ProbeMeter } from "@/render/svg/ProbeMeter";
import { formatVoltage } from "@/lib/format";
import { ComponentSymbol } from "@/render/svg/Symbols";
import { solve } from "@/sim";
import { ContextPanel } from "@/ui/ContextPanel";
import { InstrumentRail } from "@/ui/InstrumentRail";
import { Toolbar } from "@/ui/Toolbar";
import { useCircuit } from "@/state/useCircuit";

interface View {
  s: number;
  tx: number;
  ty: number;
}

type Drag =
  | {
      type: "move";
      id: string;
      v0: string;
      v1: string;
      orig0: Pt;
      orig1: Pt;
      startW: Pt;
      analog?: boolean;
      ocx?: number;
      ocy?: number;
    }
  | { type: "wire"; wireId: string; newVid: string; fromVid: string; fromPos: Pt; startW?: Pt }
  | { type: "vertex"; vid: string; startW: Pt }
  | { type: "bend"; wireId: string; segIndex: number; startW: Pt; vid: string | null }
  | { type: "pan"; startX: number; startY: number; startTx: number; startTy: number }
  | { type: "place"; ctype: ComponentType }
  | { type: "labelmove"; id: string; startW: Pt; ox: number; oy: number }
  | { type: "wiper"; id: string }
  | { type: "marquee"; startW: Pt }
  | {
      type: "groupmove";
      startW: Pt;
      vertices: Record<string, Pt>;
      analog: Record<string, Pt>;
      labels: Record<string, Pt>;
    };

const MIN_S = 0.35;
const MAX_S = 3;

/** Wat valt er binnen het selectiekader? Component = beide terminals erin
 *  (analoge meter: het middelpunt), draad = alle knopen erin, label = ankerpunt. */
function marqueeHits(doc: CircuitDoc, a: Pt, b: Pt): MultiSelection | null {
  const x1 = Math.min(a.x, b.x);
  const x2 = Math.max(a.x, b.x);
  const y1 = Math.min(a.y, b.y);
  const y2 = Math.max(a.y, b.y);
  const inside = (p: { x: number; y: number } | null | undefined) =>
    !!p && p.x >= x1 && p.x <= x2 && p.y >= y1 && p.y <= y2;

  const components = new Set<string>();
  for (const c of doc.components) {
    if (c.ports) {
      if (inside({ x: c.cx ?? 0, y: c.cy ?? 0 })) components.add(c.id);
    } else if (inside(doc.vertices[c.v0]) && inside(doc.vertices[c.v1])) {
      components.add(c.id);
    }
  }
  const wires = new Set<string>();
  for (const w of doc.wires) {
    if (w.nodes.every((n) => inside(doc.vertices[n]))) wires.add(w.id);
  }
  const labels = new Set<string>();
  for (const l of doc.labels ?? []) if (inside(l)) labels.add(l.id);

  if (!components.size && !wires.size && !labels.size) return null;
  return { components, wires, labels };
}
const BEND_THRESHOLD = 10; // scherm-px voordat een segment-sleep een knikpunt maakt (een tik selecteert alleen)


/**
 * Waar een uitgeklapt draadstukje vanaf knoop `vid` heen kan: twee rasterstappen
 * in de eerste richting waar nog geen draad of component zit en geen andere
 * knoop ligt (rechts, omlaag, links, omhoog, dan schuin).
 */
function freeStubPos(doc: CircuitDoc, vid: string, from: Pt, skip: string): Pt {
  const buren: string[] = [];
  for (const w of doc.wires) {
    w.nodes.forEach((n, i) => {
      if (n !== vid) return;
      if (i > 0) buren.push(w.nodes[i - 1]);
      if (i < w.nodes.length - 1) buren.push(w.nodes[i + 1]);
    });
  }
  for (const c of doc.components) {
    const ts = c.ports ?? [c.v0, c.v1, ...(c.v2 ? [c.v2] : [])];
    if (ts.includes(vid)) buren.push(...ts.filter((t) => t !== vid));
  }
  const bezet = buren
    .filter((b) => b !== skip)
    .map((b) => resolveVertex(doc, b))
    .filter((p): p is Pt => !!p && dist(p, from) > 0.5)
    .map((p) => {
      const d = dist(p, from);
      return { x: (p.x - from.x) / d, y: (p.y - from.y) / d };
    });
  const richtingen: Pt[] = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
    { x: 0, y: -1 },
    { x: 1, y: 1 },
    { x: -1, y: 1 },
    { x: -1, y: -1 },
    { x: 1, y: -1 },
  ];
  const ex = new Set([vid, skip]);
  for (const r of richtingen) {
    const n = Math.hypot(r.x, r.y);
    if (bezet.some((b) => (b.x * r.x + b.y * r.y) / n > 0.9)) continue;
    const p = { x: from.x + r.x * 2 * GRID, y: from.y + r.y * 2 * GRID };
    if (nearestSnap(doc, p, ex)) continue;
    return p;
  }
  return { x: from.x + 2 * GRID, y: from.y };
}

export function CircuitEditor() {
  const circuit = useCircuit();
  const { doc } = circuit;
  const result = useMemo(() => solve(toNetlist(doc)), [doc]);
  const flows = useMemo(() => computeFlows(doc, result), [doc, result]);
  const sourceIds = useMemo(() => doc.components.filter((c) => c.type === "source").map((c) => c.id), [doc]);

  // Doorbranden: een LED boven de doorbrandstroom (of een zekering boven zijn
  // nominale stroom) licht/vonkt eerst kort en gaat dan uit (permanent open tot
  // vervangen). Grijpt de leerling op tijd in, dan overleeft het onderdeel.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const c of doc.components) {
      const i = result.elementCurrents.get(c.id) ?? 0;
      if (!Number.isFinite(i)) continue;
      if (c.type === "led" && !c.values.burned && Math.abs(i) > LED_IMAX) {
        timers.push(setTimeout(() => circuit.setValue(c.id, { burned: true }), 260));
      } else if (c.type === "diode" && !c.values.burned && Math.abs(i) > DIODE_IMAX) {
        timers.push(setTimeout(() => circuit.setValue(c.id, { burned: true }), 260));
      } else if (c.type === "fuse" && !c.values.blown && Math.abs(i) > (c.values.imax ?? 1)) {
        timers.push(setTimeout(() => circuit.setValue(c.id, { blown: true }), 220));
      }
    }
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);
  const [mode, setMode] = useState<FlowMode>("conventional");
  const [schematic, setSchematic] = useState(false);
  const [measureMode, setMeasureMode] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [task, setTask] = useState<string | null>(null);
  // Melding na het overnemen van een CircuitSketch-tekening.
  const [notice, setNotice] = useState<string | null>(null);
  // De oorspronkelijke CircuitSketch-tekening (voor "Terug naar je tekening").
  // Vingerafdruk direct na het overnemen (is er daarna iets veranderd?) en wat
  // er toen wegviel; samen bepalen ze wat "Terug naar CircuitSketch" doet.
  const fromSessionJson = <T,>(key: string, fallback: T): T => {
    try {
      const raw = sessionStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  };
  const sketchSnapRef = useRef<string | null>(fromSessionJson<string | null>("cf-sketch-snap", null));
  const [sketchSkipped, setSketchSkipped] = useState<string[]>(() => fromSessionJson<string[]>("cf-sketch-skipped", []));
  const [backChoice, setBackChoice] = useState(false);
  const [sketchOrigin, setSketchOrigin] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem("cf-sketch-origin");
    } catch {
      return null;
    }
  });
  const [graphId, setGraphId] = useState<string | null>(null);
  // Voltmeter met meetpennen: los instrument, geen deel van de schakeling.
  const [probe, setProbe] = useState<ProbeState | null>(null);
  const graphComp = doc.components.find((c) => c.id === graphId) ?? null;
  // LED → alle kleuren naast elkaar (elk hun eigen knie); anders één curve.
  const graphCurves = useMemo(() => {
    if (!graphId) return [];
    const comp = doc.components.find((c) => c.id === graphId);
    if (!comp) return [];
    if (comp.type === "led") {
      return sweepLedColors(doc, graphId).map((c) => ({
        label: c.label,
        color: c.hex,
        sweep: c.sweep,
        active: c.active,
      }));
    }
    const s = sweepIU(doc, graphId);
    return s ? [{ label: COMPONENT_DEFS[comp.type].label, sweep: s, active: true }] : [];
  }, [doc, graphId]);

  const [view, setViewState] = useState<View>({ s: 1, tx: 0, ty: 0 });
  // Vangstraal van een pen: op het scherm minstens ~26 px, ook uitgezoomd.
  const probeRadius = Math.max(18, 26 / view.s);
  const redContact = useMemo(() => (probe ? probeContact(doc, probe.red, probeRadius) : null), [doc, probe, probeRadius]);
  const blackContact = useMemo(() => (probe ? probeContact(doc, probe.black, probeRadius) : null), [doc, probe, probeRadius]);
  const probeDisplay = (() => {
    const u = probeVoltage(result, redContact, blackContact);
    return u === null ? "– – –" : formatVoltage(u);
  })();
  const [selection, setSelection] = useState<Selection>(null);
  // Selectiekader (rubber band) + de groepsselectie die eruit volgt.
  const [marquee, setMarquee] = useState<{ a: Pt; b: Pt } | null>(null);
  const [multiSel, setMultiSel] = useState<MultiSelection | null>(null);
  const [snapTargetId, setSnapTargetId] = useState<string | null>(null);
  // Draad of gat waar het gesleepte onderdeel in klikt als je nu loslaat.
  const [dropTarget, setDropTarget] = useState<Drop | null>(null);
  const [placing, setPlacing] = useState<{ type: ComponentType; x: number; y: number } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  // De toets "T" moet een label toevoegen; de handler staat in een mount-effect,
  // dus via een ref (onAddLabel wordt verderop gedefinieerd).
  const onAddLabelRef = useRef<() => void>(() => {});
  // Groepsselectie ook leesbaar in de stabiele pointer-handlers.
  const multiSelRef = useRef<MultiSelection | null>(null);
  const docRef = useRef(doc);
  const viewRef = useRef(view);
  // useCircuit geeft elke render een nieuw object terug; via een ref houden we de
  // globale pointer-listeners stabiel (mount-only) i.p.v. ze elke render opnieuw
  // te abonneren.
  const circuitRef = useRef(circuit);
  docRef.current = doc;
  circuitRef.current = circuit;
  multiSelRef.current = multiSel;

  // Actieve pointers (voor pinch-zoom met twee vingers) + pinch-gebaar-state.
  const pointersRef = useRef(new Map<number, Pt>());
  const pinchRef = useRef<{ startDist: number; startS: number; startMidWorld: Pt } | null>(null);

  // Herstel bij openen: een deellink (#c=…) wint van de lokale autosave.
  useEffect(() => {
    const shared = sharePayloadFromHash();
    if (shared) {
      circuitRef.current.loadDoc(shared.doc);
      if (shared.measure) setMeasureMode(true);
      if (shared.task) setTask(shared.task);
      return;
    }
    try {
      const raw = localStorage.getItem("cf-doc");
      if (raw) {
        const saved = jsonToDoc(raw);
        if (saved && (saved.components.length || saved.wires.length)) {
          circuitRef.current.loadDoc(saved);
        }
      }
    } catch {
      /* localStorage kan geblokkeerd zijn */
    }
  }, []);

  // Autosave (licht gedebounced) zodat een refresh geen werk kost.
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem("cf-doc", docToJson(doc));
      } catch {
        /* quota/blokkade: stilzwijgend overslaan */
      }
    }, 400);
    return () => clearTimeout(t);
  }, [doc]);

  // Toast-melding (deellink gekopieerd, ongeldig bestand, …) verdwijnt vanzelf.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const applyView = useCallback((next: View) => {
    viewRef.current = next;
    setViewState(next);
  }, []);

  const screenToWorld = useCallback((clientX: number, clientY: number): Pt => {
    const rect = svgRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    const sx = clientX - (rect?.left ?? 0);
    const sy = clientY - (rect?.top ?? 0);
    return { x: (sx - v.tx) / v.s, y: (sy - v.ty) / v.s };
  }, []);

  const overSvg = useCallback((clientX: number, clientY: number): boolean => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return false;
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }, []);

  // Sleep aan één lid van de groepsselectie = de héle groep verplaatsen.
  const startGroupMove = useCallback(
    (e: React.PointerEvent): boolean => {
      const sel = multiSelRef.current;
      if (!sel) return false;
      const d = docRef.current;
      const vertices: Record<string, Pt> = {};
      const analog: Record<string, Pt> = {};
      const labels: Record<string, Pt> = {};
      for (const c of d.components) {
        if (!sel.components.has(c.id)) continue;
        if (c.ports) {
          analog[c.id] = { x: c.cx ?? 0, y: c.cy ?? 0 };
          for (const p of c.ports) {
            const v = d.vertices[p];
            if (v) vertices[p] = { x: v.x, y: v.y };
          }
        } else {
          for (const vid of [c.v0, c.v1, ...(c.v2 ? [c.v2] : [])]) {
            const v = d.vertices[vid];
            if (v) vertices[vid] = { x: v.x, y: v.y };
          }
        }
      }
      for (const w of d.wires) {
        if (!sel.wires.has(w.id)) continue;
        for (const n of w.nodes) {
          const v = d.vertices[n];
          if (v) vertices[n] = { x: v.x, y: v.y };
        }
      }
      for (const l of d.labels ?? []) {
        if (sel.labels.has(l.id)) labels[l.id] = { x: l.x, y: l.y };
      }
      dragRef.current = {
        type: "groupmove",
        startW: screenToWorld(e.clientX, e.clientY),
        vertices,
        analog,
        labels,
      };
      return true;
    },
    [screenToWorld],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  // Globale pointer-afhandeling tijdens een drag (leest refs → geen stale closures).
  useEffect(() => {
    // Een knoop volgt de muis, maar springt naar een knoop in de buurt (samen-
    // smelten) en anders naar het raster. Alt = vrij slepen.
    const moveVertexSnapped = (vid: string, w: Pt, exclude: Set<string>, free: boolean) => {
      const snap = nearestSnap(docRef.current, w, exclude);
      setSnapTargetId(snap?.id ?? null);
      const p = snap ? snap.pos : free ? w : snapToGrid(w);
      circuitRef.current.moveVertex(vid, p.x, p.y);
    };

    // Op het scherm nooit een kleinere vangafstand dan bij 100%.
    const dropRadius = () => Math.max(SNAP_RADIUS, SNAP_RADIUS / viewRef.current.s);
    const placeDrop = (type: ComponentType, e: PointerEvent): Drop | null =>
      canInsertInWire(type) && overSvg(e.clientX, e.clientY)
        ? findDrop(docRef.current, screenToWorld(e.clientX, e.clientY), { radius: dropRadius(), grid: !e.altKey })
        : null;
    // Een bestaand onderdeel alleen als het nog nergens aan vastzit.
    const moveDrop = (drag: Extract<Drag, { type: "move" }>, w: Pt, free: boolean): Drop | null => {
      const comp = docRef.current.components.find((c) => c.id === drag.id);
      if (!comp || !canInsertInWire(comp.type) || !isLoose(docRef.current, comp)) return null;
      const center = {
        x: (drag.orig0.x + drag.orig1.x) / 2 + w.x - drag.startW.x,
        y: (drag.orig0.y + drag.orig1.y) / 2 + w.y - drag.startW.y,
      };
      const dir = { x: drag.orig1.x - drag.orig0.x, y: drag.orig1.y - drag.orig0.y };
      return findDrop(docRef.current, center, { compId: comp.id, radius: dropRadius(), dir, grid: !free });
    };

    // Geometrie van het pinch-gebaar (afstand + midden van de twee vingers).
    const pinchGeom = () => {
      const pts = [...pointersRef.current.values()];
      const dx = pts[0].x - pts[1].x;
      const dy = pts[0].y - pts[1].y;
      return {
        dist: Math.hypot(dx, dy),
        mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
      };
    };

    // Capture-fase: registreer élke pointer die op het canvas begint. Zet de
    // pointer-capture op de (stabiele) SVG-root, zodat touch-drags blijven lopen
    // ook als React het gesleepte element opnieuw rendert (anders valt de
    // impliciete capture weg en stopt pointermove op touch).
    const onGlobalDown = (e: PointerEvent) => {
      const svg = svgRef.current;
      if (!svg || !svg.contains(e.target as Node)) return; // paneel/toolbar → met rust laten
      // De canvas-handlers doen preventDefault (geen tekstselectie); daardoor
      // verliest een invoerveld (labeleditor, waardeveld) niet vanzelf de focus.
      // Dus: expliciet loslaten.
      const active = document.activeElement;
      if (active instanceof HTMLElement && !svg.contains(active)) active.blur();
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        /* sommige browsers weigeren capture op de svg-root; drag werkt dan alsnog via window */
      }
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointersRef.current.size === 2) {
        const { dist, mid } = pinchGeom();
        const rect = svg.getBoundingClientRect();
        const v = viewRef.current;
        pinchRef.current = {
          startDist: dist || 1,
          startS: v.s,
          startMidWorld: { x: (mid.x - rect.left - v.tx) / v.s, y: (mid.y - rect.top - v.ty) / v.s },
        };
        dragRef.current = null; // een begonnen enkel-drag afbreken t.g.v. de pinch
        setDropTarget(null);
        setMarquee(null);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      // Pinch-zoom (twee vingers) heeft voorrang op elke enkel-drag.
      if (pinchRef.current && pointersRef.current.size >= 2) {
        dragRef.current = null;
        const svg = svgRef.current;
        if (!svg) return;
        const rect = svg.getBoundingClientRect();
        const { dist, mid } = pinchGeom();
        const p = pinchRef.current;
        const ns = Math.min(MAX_S, Math.max(MIN_S, p.startS * (dist / p.startDist)));
        applyView({
          s: ns,
          tx: mid.x - rect.left - p.startMidWorld.x * ns,
          ty: mid.y - rect.top - p.startMidWorld.y * ns,
        });
        return;
      }
      const drag = dragRef.current;
      if (!drag) return;
      if (drag.type === "place") {
        setPlacing((p) => (p ? { ...p, x: e.clientX, y: e.clientY } : p));
        setDropTarget(placeDrop(drag.ctype, e));
        return;
      }
      const w = screenToWorld(e.clientX, e.clientY);
      const free = e.altKey; // Alt = zonder raster
      if (drag.type === "move") {
        const dx = w.x - drag.startW.x;
        const dy = w.y - drag.startW.y;
        if (drag.analog) {
          const c = { x: (drag.ocx ?? 0) + dx, y: (drag.ocy ?? 0) + dy };
          const p = free ? c : snapToGrid(c);
          circuitRef.current.moveAnalogMeter(drag.id, p.x, p.y);
        } else {
          // Terminal 0 op het raster; terminal 1 houdt dezelfde onderlinge afstand.
          const raw0 = { x: drag.orig0.x + dx, y: drag.orig0.y + dy };
          const p0 = free ? raw0 : snapToGrid(raw0);
          const p1 = { x: p0.x + (drag.orig1.x - drag.orig0.x), y: p0.y + (drag.orig1.y - drag.orig0.y) };
          circuitRef.current.moveComponent(drag.id, p0, p1);
          const ex = new Set([drag.v0, drag.v1]);
          const s0 = nearestSnap(docRef.current, p0, ex);
          const s1 = nearestSnap(docRef.current, p1, ex);
          const drop = dist(drag.startW, w) >= 4 ? moveDrop(drag, w, free) : null;
          setDropTarget(drop);
          setSnapTargetId(drop ? null : (s0?.id ?? s1?.id ?? null));
        }
      } else if (drag.type === "wiper") {
        // Loper volgt de muis langs de as van de potmeter.
        const comp = docRef.current.components.find((c) => c.id === drag.id);
        const g = comp && componentGeom(docRef.current, comp);
        if (comp && g) {
          const t = (w.x - g.center.x) * g.ux + (w.y - g.center.y) * g.uy;
          const pct = Math.round(Math.min(100, Math.max(0, (t / (2 * POT_HALF) + 0.5) * 100)));
          if (pct !== (comp.values.wiper ?? 50)) circuitRef.current.setValue(comp.id, { wiper: pct });
        }
      } else if (drag.type === "labelmove") {
        circuitRef.current.moveLabel(drag.id, drag.ox + (w.x - drag.startW.x), drag.oy + (w.y - drag.startW.y));
      } else if (drag.type === "groupmove") {
        // Groep: de verschuiving in hele rasterstappen, dan blijft wat uitgelijnd was uitgelijnd.
        const d = { x: w.x - drag.startW.x, y: w.y - drag.startW.y };
        const dd = free ? d : snapToGrid(d);
        circuitRef.current.moveGroup({
          vertices: drag.vertices,
          analog: drag.analog,
          labels: drag.labels,
          dx: dd.x,
          dy: dd.y,
        });
      } else if (drag.type === "marquee") {
        setMarquee({ a: drag.startW, b: w });
      } else if (drag.type === "pan") {
        applyView({
          s: viewRef.current.s,
          tx: drag.startTx + (e.clientX - drag.startX),
          ty: drag.startTy + (e.clientY - drag.startY),
        });
      } else if (drag.type === "wire") {
        moveVertexSnapped(drag.newVid, w, new Set([drag.newVid, drag.fromVid]), free);
      } else if (drag.type === "vertex") {
        moveVertexSnapped(drag.vid, w, new Set([drag.vid]), free);
      } else if (drag.type === "bend") {
        if (drag.vid === null) {
          if (dist(drag.startW, w) * viewRef.current.s < BEND_THRESHOLD) return;
          const vid = circuitRef.current.insertWaypoint(
            drag.wireId,
            drag.segIndex,
            drag.startW.x,
            drag.startW.y,
          );
          drag.vid = vid;
        }
        moveVertexSnapped(drag.vid, w, new Set([drag.vid]), free);
      }
    };

    const onUp = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      setDropTarget(null);
      // Tijdens/na een pinch geen enkel-drag afhandelen (voorkomt een sprong als
      // er nog één vinger op het scherm staat).
      if (pinchRef.current) {
        if (pointersRef.current.size < 2) pinchRef.current = null;
        dragRef.current = null;
        circuitRef.current.commit();
        setSnapTargetId(null);
        return;
      }
      // Los onderdeel op een draad of in een gat gesleept: vastzetten. Vóór de commit, zodat
      // slepen en invoegen samen één undo-stap zijn.
      const ending = dragRef.current;
      if (ending?.type === "move" && !ending.analog) {
        const w = screenToWorld(e.clientX, e.clientY);
        const drop = dist(ending.startW, w) >= 4 ? moveDrop(ending, w, e.altKey) : null;
        if (drop) {
          circuitRef.current.dropComponent(ending.id, drop);
          dragRef.current = null;
        }
      }
      // Einde van elk gebaar: sluit de undo-samenvouwing af (sleep/slider = 1 stap).
      circuitRef.current.commit();
      const drag = dragRef.current;
      dragRef.current = null;
      if (!drag) {
        setSnapTargetId(null);
        return;
      }
      const w = screenToWorld(e.clientX, e.clientY);
      if (drag.type === "move" && drag.analog) {
        // Analoge meter: alleen verplaatst (al via moveAnalogMeter), geen snap/toggle.
      } else if (drag.type === "move") {
        // Alleen snappen als er echt versleept is (een tik = enkel selecteren).
        if (dist(drag.startW, w) >= 4) {
          // Waar de terminals nu (na raster-snap) liggen — niet de ruwe muispositie.
          const p0 = resolveVertex(docRef.current, drag.v0) ?? drag.orig0;
          const p1 = resolveVertex(docRef.current, drag.v1) ?? drag.orig1;
          const ex = new Set([drag.v0, drag.v1]);
          const s0 = nearestSnap(docRef.current, p0, ex);
          if (s0) ex.add(s0.id);
          const s1 = nearestSnap(docRef.current, p1, ex);
          if (s0) circuitRef.current.mergeVertex(s0.id, drag.v0);
          if (s1 && s1.id !== drag.v0) circuitRef.current.mergeVertex(s1.id, drag.v1);
          // Potmeter: ook de loper klikt vast op een draadeinde of aansluiting.
          const v2 = docRef.current.components.find((c) => c.id === drag.id)?.v2;
          const p2 = v2 ? resolveVertex(docRef.current, v2) : null;
          if (v2 && p2) {
            if (s1) ex.add(s1.id);
            ex.add(v2);
            const s2 = nearestSnap(docRef.current, p2, ex);
            if (s2) circuitRef.current.mergeVertex(s2.id, v2);
          }
        } else {
          // Tik (geen sleep) op een schakelaar → open/dicht togglen.
          const comp = docRef.current.components.find((c) => c.id === drag.id);
          if (comp?.type === "switch") {
            circuitRef.current.setValue(drag.id, { closed: !(comp.values.closed ?? true) });
          }
        }
      } else if (drag.type === "wire") {
        const snap = nearestSnap(docRef.current, w, new Set([drag.newVid, drag.fromVid]));
        if (snap) circuitRef.current.mergeVertex(snap.id, drag.newVid);
        else if (drag.startW && dist(drag.startW, w) * viewRef.current.s < 6) {
          // Tik op het plusje (het plusje zelf ligt al een eindje van de knoop):
          // klap een stukje draad uit in een vrije richting, dan is er iets om
          // aan te pakken. Zonder dit bleef er een onzichtbare draad van lengte 0.
          const p = freeStubPos(docRef.current, drag.fromVid, drag.fromPos, drag.newVid);
          circuitRef.current.moveVertex(drag.newVid, p.x, p.y);
          circuitRef.current.commit();
        } else {
          const end = resolveVertex(docRef.current, drag.newVid);
          if (!end || dist(drag.fromPos, end) < 8) circuitRef.current.deleteWire(drag.wireId);
        }
      } else if (drag.type === "vertex") {
        if (dist(drag.startW, w) >= 4) {
          const snap = nearestSnap(docRef.current, w, new Set([drag.vid]));
          if (snap) circuitRef.current.mergeVertex(snap.id, drag.vid);
        }
      } else if (drag.type === "bend" && drag.vid) {
        const snap = nearestSnap(docRef.current, w, new Set([drag.vid]));
        if (snap) circuitRef.current.mergeVertex(snap.id, drag.vid);
      } else if (drag.type === "place") {
        if (overSvg(e.clientX, e.clientY)) {
          const p = e.altKey ? w : snapToGrid(w);
          const id = circuitRef.current.addComponent(drag.ctype, p.x, p.y, placeDrop(drag.ctype, e));
          setSelection({ kind: "component", id });
        }
        setPlacing(null);
      } else if (drag.type === "marquee") {
        setMarquee(null);
        if (dist(drag.startW, w) >= 6) setMultiSel(marqueeHits(docRef.current, drag.startW, w));
      }
      setSnapTargetId(null);
    };

    // Touch kan een gebaar afbreken (bv. systeemgebaar): ruim alles netjes op.
    const onCancel = (e: PointerEvent) => {
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) pinchRef.current = null;
      dragRef.current = null;
      setMarquee(null);
      setSnapTargetId(null);
      setDropTarget(null);
      setPlacing(null);
    };

    window.addEventListener("pointerdown", onGlobalDown, true);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    return () => {
      window.removeEventListener("pointerdown", onGlobalDown, true);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
    // Mount-only: alle veranderlijke waarden worden via refs gelezen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      // Escape: deselecteren en panelen sluiten.
      if (e.key === "Escape") {
        setSelection(null);
        setMultiSel(null);
        setGraphId(null);
        setEditingLabel(null);
        return;
      }

      // Groepsselectie: Delete verwijdert, Ctrl+D dupliceert de hele groep.
      if (multiSel) {
        const asArrays = {
          components: [...multiSel.components],
          wires: [...multiSel.wires],
          labels: [...multiSel.labels],
        };
        if (e.key === "Delete" || e.key === "Backspace") {
          e.preventDefault();
          circuit.deleteMany(asArrays);
          setMultiSel(null);
          return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
          e.preventDefault();
          const res = circuit.duplicateMany(asArrays);
          if (res) {
            setMultiSel({
              components: new Set(res.components),
              wires: new Set(res.wires),
              labels: new Set(res.labels),
            });
          }
          return;
        }
      }

      // Ongedaan maken / opnieuw (werkt zonder selectie).
      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = e.key.toLowerCase();
        if (k === "z" && !e.shiftKey) {
          e.preventDefault();
          circuit.undo();
          setSelection(null);
          return;
        }
        if (k === "y" || (k === "z" && e.shiftKey)) {
          e.preventDefault();
          circuit.redo();
          setSelection(null);
          return;
        }
        if (k === "d") {
          e.preventDefault(); // browser-bladwijzer onderdrukken
          if (selection?.kind === "component") {
            const nid = circuit.duplicateComponent(selection.id);
            setSelection({ kind: "component", id: nid });
          }
          return;
        }
      }

      // T: nieuw tekstlabel (zelfde als de T-knop in de balk).
      if (e.key.toLowerCase() === "t" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        onAddLabelRef.current();
        return;
      }

      if (!selection) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        if (selection.kind === "component") circuit.deleteComponent(selection.id);
        else if (selection.kind === "wire") circuit.deleteWire(selection.id);
        else if (selection.kind === "label") circuit.deleteLabel(selection.id);
        else return; // knoop-selectie: niets verwijderen
        setSelection(null);
        return;
      }

      // R: 90° draaien (zoals in CircuitSketch). F: omdraaien (+/− van een bron,
      // LED-richting, meetsnoeren van een meter), zelfde als de ⇄-knop.
      if (selection.kind === "component" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const k = e.key.toLowerCase();
        const comp = docRef.current.components.find((c) => c.id === selection.id);
        if (comp && k === "r") {
          e.preventDefault();
          const meter = comp.type === "voltmeter" || comp.type === "ammeter" || isAnalog(comp.type);
          if (!meter) circuit.rotateComponent(comp.id);
          return;
        }
        if (comp && k === "f") {
          e.preventDefault();
          circuit.reversePolarity(comp.id);
          return;
        }
      }

      // Pijltjestoetsen: waarde van het geselecteerde component bijstellen
      // (rechts/omhoog = groter, links/omlaag = kleiner; Shift = grovere stap).
      const dir =
        e.key === "ArrowRight" || e.key === "ArrowUp"
          ? 1
          : e.key === "ArrowLeft" || e.key === "ArrowDown"
            ? -1
            : 0;
      if (dir !== 0 && selection.kind === "component") {
        const comp = docRef.current.components.find((c) => c.id === selection.id);
        const def = comp && COMPONENT_DEFS[comp.type];
        if (!comp || !def || !def.valueKey) return;
        e.preventDefault();
        const base = def.log ? niceStep(comp.values[def.valueKey] ?? 1) : (def.step ?? 1);
        const step = base * (e.shiftKey ? 10 : 1);
        const min = def.min ?? 0;
        const max = def.max ?? 0;
        const cur = comp.values[def.valueKey] ?? 0;
        const next = Math.min(max, Math.max(min, Number((cur + dir * step).toFixed(6))));
        if (next !== cur) circuit.setValue(comp.id, { [def.valueKey]: next });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [circuit, selection, multiSel]);

  // Eén ding tegelijk geselecteerd: een enkel-klik wist de groepsselectie.
  useEffect(() => {
    if (selection) setMultiSel(null);
  }, [selection]);

  // ---- pointer-down handlers ----
  const onComponentPointerDown = useCallback(
    (id: string, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (multiSelRef.current?.components.has(id) && startGroupMove(e)) return;
      setSelection({ kind: "component", id });
      const comp = docRef.current.components.find((c) => c.id === id);
      if (!comp) return;
      const startW = screenToWorld(e.clientX, e.clientY);
      if (isAnalog(comp.type)) {
        dragRef.current = {
          type: "move",
          id,
          v0: comp.v0,
          v1: comp.v1,
          orig0: { x: 0, y: 0 },
          orig1: { x: 0, y: 0 },
          startW,
          analog: true,
          ocx: comp.cx ?? 0,
          ocy: comp.cy ?? 0,
        };
        return;
      }
      const g = componentGeom(docRef.current, comp);
      if (!g) return;
      dragRef.current = { type: "move", id, v0: comp.v0, v1: comp.v1, orig0: g.c0, orig1: g.c1, startW };
    },
    [screenToWorld, startGroupMove],
  );

  const onTerminalPointerDown = useCallback(
    (vid: string, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      // Aantikken selecteert de knoop (→ knip/+-nubje verschijnt, ook op een
      // terminal met draden eraan); slepen tekent een nieuwe draad.
      setSelection({ kind: "vertex", id: vid });
      const from = resolveVertex(docRef.current, vid);
      if (!from) return;
      const { wireId, newVid } = circuit.startWire(vid, from.x, from.y);
      dragRef.current = { type: "wire", wireId, newVid, fromVid: vid, fromPos: from };
    },
    [circuit],
  );

  // Knoop slepen = altijd verplaatsen; aantikken = selecteren (dan verschijnt
  // het trek-nubje voor een nieuwe draad).
  const onVertexPointerDown = useCallback(
    (vid: string, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      setSelection({ kind: "vertex", id: vid });
      dragRef.current = { type: "vertex", vid, startW: screenToWorld(e.clientX, e.clientY) };
    },
    [screenToWorld],
  );

  // Trek-nubje bij een geselecteerde knoop → start een nieuwe draad vanaf die knoop.
  const onVertexTabPointerDown = useCallback((vid: string, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const from = resolveVertex(docRef.current, vid);
    if (!from) return;
    const { wireId, newVid } = circuitRef.current.startWire(vid, from.x, from.y);
    // De nieuwe draad meteen geselecteerd = gemarkeerd, zodat hij ook zichtbaar
    // is als hij over een bestaande draad loopt.
    setSelection({ kind: "wire", id: wireId });
    dragRef.current = { type: "wire", wireId, newVid, fromVid: vid, fromPos: from, startW: screenToWorld(e.clientX, e.clientY) };
  }, [screenToWorld]);

  // Knip-knop bij een geselecteerde knoop → alle aansluitingen losmaken.
  const onCutNode = useCallback((vid: string, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    circuitRef.current.cutNode(vid);
    setSelection(null);
  }, []);

  // ---- tekstlabels ----
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const onLabelPointerDown = useCallback(
    (id: string, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (multiSelRef.current?.labels.has(id) && startGroupMove(e)) return;
      setSelection({ kind: "label", id });
      const l = (docRef.current.labels ?? []).find((x) => x.id === id);
      if (!l) return;
      dragRef.current = {
        type: "labelmove",
        id,
        startW: screenToWorld(e.clientX, e.clientY),
        ox: l.x,
        oy: l.y,
      };
    },
    [screenToWorld, startGroupMove],
  );
  const onWiperPointerDown = useCallback((id: string, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setSelection({ kind: "component", id });
    dragRef.current = { type: "wiper", id };
  }, []);
  const onLabelDoubleClick = useCallback((id: string) => setEditingLabel(id), []);
  const onAddLabel = useCallback(() => {
    // Plaats in het midden van het zichtbare canvas en open direct de editor.
    const v = viewRef.current;
    const wx = (size.w / 2 - v.tx) / v.s;
    const wy = (size.h / 2 - v.ty) / v.s;
    const id = circuitRef.current.addLabel(wx, wy, "");
    setSelection({ kind: "label", id });
    setEditingLabel(id);
  }, [size.w, size.h]);
  onAddLabelRef.current = onAddLabel;
  const closeLabelEditor = useCallback(() => {
    if (editingLabel) {
      const l = (docRef.current.labels ?? []).find((x) => x.id === editingLabel);
      if (l && !l.text.trim()) circuitRef.current.deleteLabel(editingLabel); // leeg = weg
      circuitRef.current.commit();
    }
    setEditingLabel(null);
  }, [editingLabel]);

  const onWireSegmentPointerDown = useCallback(
    (wireId: string, segIndex: number, e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (multiSelRef.current?.wires.has(wireId) && startGroupMove(e)) return;
      setSelection({ kind: "wire", id: wireId });
      dragRef.current = {
        type: "bend",
        wireId,
        segIndex,
        startW: screenToWorld(e.clientX, e.clientY),
        vid: null,
      };
    },
    [screenToWorld, startGroupMove],
  );

  // Leeg canvas: muis → selectiekader (Alt/middenmuis = pannen); touch → pannen
  // (twee vingers = pinch-zoom). Bij twee vingers is een pinch bezig → niets doen.
  const onBackgroundPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (pointersRef.current.size >= 2) return;
      e.preventDefault(); // geen tekstselectie (svg-labels) bij slepen/klikken op het canvas
      setSelection(null);
      setMultiSel(null);
      const touchLike = e.pointerType !== "mouse";
      const wantPan = touchLike || e.altKey || e.button === 1;
      if (wantPan) {
        const v = viewRef.current;
        dragRef.current = { type: "pan", startX: e.clientX, startY: e.clientY, startTx: v.tx, startTy: v.ty };
      } else {
        dragRef.current = { type: "marquee", startW: screenToWorld(e.clientX, e.clientY) };
      }
    },
    [screenToWorld],
  );

  const onPalettePointerDown = useCallback((type: ComponentType, e: React.PointerEvent) => {
    e.preventDefault();
    setSelection(null);
    dragRef.current = { type: "place", ctype: type };
    setPlacing({ type, x: e.clientX, y: e.clientY });
  }, []);

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const v = viewRef.current;
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      const ns = Math.min(MAX_S, Math.max(MIN_S, v.s * factor));
      const wx = (mx - v.tx) / v.s;
      const wy = (my - v.ty) / v.s;
      applyView({ s: ns, tx: mx - wx * ns, ty: my - wy * ns });
    },
    [applyView],
  );

  const onReset = useCallback(() => {
    circuit.reset();
    setSelection(null);
    applyView({ s: 1, tx: 0, ty: 0 });
  }, [applyView, circuit]);

  // Zoom via de knoppen: gecentreerd op het canvasmidden.
  const zoomButton = useCallback(
    (factor: number) => {
      const v = viewRef.current;
      const cx = size.w / 2;
      const cy = size.h / 2;
      const ns = Math.min(MAX_S, Math.max(MIN_S, v.s * factor));
      const wx = (cx - v.tx) / v.s;
      const wy = (cy - v.ty) / v.s;
      applyView({ s: ns, tx: cx - wx * ns, ty: cy - wy * ns });
    },
    [applyView, size.w, size.h],
  );
  const resetView = useCallback(() => applyView({ s: 1, tx: 0, ty: 0 }), [applyView]);

  const onLoadDoc = useCallback(
    (d: CircuitDoc) => {
      circuit.loadDoc(d);
      setSelection(null);
      applyView({ s: 1, tx: 0, ty: 0 });
    },
    [applyView, circuit],
  );

  // CircuitSketch-tekening overnemen (via de knop in CircuitSketch of als bestand).
  // Geeft false als de tekst geen CircuitSketch-tekening is.
  const importSketch = useCallback(
    (text: string, fromLink: boolean): boolean => {
      let parsed: ReturnType<typeof parseSketch> = null;
      try {
        parsed = parseSketch(JSON.parse(text));
      } catch {
        parsed = null;
      }
      if (!parsed) return false;
      const r = sketchToDoc(parsed.state, parsed.version);
      onLoadDoc(r.doc);
      // Passend in beeld: een tekening is hier twee keer zo groot als in
      // CircuitSketch, dus zo nodig uitzoomen en centreren.
      const rect = containerRef.current?.getBoundingClientRect();
      const vs = [...Object.values(r.doc.vertices), ...(r.doc.labels ?? [])];
      if (rect && rect.width > 0 && vs.length) {
        const minX = Math.min(...vs.map((v) => v.x)) - 80;
        const maxX = Math.max(...vs.map((v) => v.x)) + 80;
        const minY = Math.min(...vs.map((v) => v.y)) - 80;
        const maxY = Math.max(...vs.map((v) => v.y)) + 80;
        const h = rect.height - 60; // ruimte voor de knoppen onderin
        const s = Math.max(MIN_S, Math.min(1, rect.width / (maxX - minX), h / (maxY - minY)));
        applyView({ s, tx: (rect.width - (minX + maxX) * s) / 2, ty: (h - (minY + maxY) * s) / 2 });
      }
      // Meteen bewaren: wordt het herstel-effect nog eens gedraaid (React
      // StrictMode, of een snelle refresh), dan opent het deze schakeling.
      try {
        localStorage.setItem("cf-doc", docToJson(r.doc));
      } catch {
        /* geblokkeerd */
      }
      setSchematic(true);
      setTask(null);
      setNotice(importNotice(r));
      if (fromLink) {
        const skipped = r.skipped.map((x) => (x.count > 1 ? `${x.count}× ${x.label}` : x.label));
        setSketchOrigin(text);
        setSketchSkipped(skipped);
        sketchSnapRef.current = docSignature(r.doc);
        try {
          sessionStorage.setItem("cf-sketch-origin", text);
          sessionStorage.setItem("cf-sketch-skipped", JSON.stringify(skipped));
          sessionStorage.setItem("cf-sketch-snap", JSON.stringify(sketchSnapRef.current));
        } catch {
          /* geblokkeerd: dan alleen deze sessie in het geheugen */
        }
      }
      return true;
    },
    [applyView, onLoadDoc],
  );
  // Naar CircuitSketch. Kwam de schakeling daarvandaan en is er niets veranderd,
  // dan gaat de oorspronkelijke tekening terug (verliesvrij). Anders gaan de
  // wijzigingen mee; vielen er bij het overnemen onderdelen weg, dan kiest de
  // leerling eerst.
  const openInSketch = useCallback(
    (choice?: "origin" | "changes") => {
      const unchanged = sketchOrigin && sketchSnapRef.current === docSignature(doc);
      if (sketchOrigin && (unchanged || choice === "origin")) {
        location.href = sketchBackUrl(sketchOrigin);
        return;
      }
      if (sketchOrigin && sketchSkipped.length && choice !== "changes") {
        setBackChoice(true);
        return;
      }
      location.href = sketchFlowUrl(docToSketchExport(doc));
    },
    [doc, sketchOrigin, sketchSkipped],
  );

  useEffect(() => {
    const text = sketchFromHash();
    if (!text) return;
    // Hash weghalen: anders neemt een refresh de tekening opnieuw over.
    history.replaceState(null, "", location.pathname + location.search);
    if (!importSketch(text, true)) setToast("Deze tekening kon niet worden overgenomen.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onExportPng = useCallback(() => {
    setSelection(null); // selectie-UI niet in de export
    setTimeout(() => {
      if (svgRef.current) void exportPng(svgRef.current);
    }, 40);
  }, []);

  const gpad = 300;
  const gridRect = {
    x: -view.tx / view.s - gpad,
    y: -view.ty / view.s - gpad,
    w: size.w / view.s + 2 * gpad,
    h: size.h / view.s + 2 * gpad,
  };

  const selectedComp =
    selection?.kind === "component"
      ? doc.components.find((c) => c.id === selection.id) ?? null
      : null;
  // Voltmeter met pennen aan/uit. Verschijnt midden in beeld: kastje rechtsboven,
  // pennen eronder, klaar om ergens op te zetten.
  const toggleProbe = () => {
    if (probe) {
      setProbe(null);
      return;
    }
    const cx = (size.w / 2 - view.tx) / view.s;
    const cy = (size.h / 2 - view.ty) / view.s;
    setProbe({
      body: { x: cx + 180, y: cy - 150 },
      red: { x: cx + 240, y: cy + 30 },
      black: { x: cx + 120, y: cy + 30 },
    });
  };

  // Geselecteerde draad: een knop om hem te verwijderen, voor wie geen
  // toetsenbord heeft (digibord, touchscreen). Staat onder het midden van de draad.
  const selectedWire =
    selection?.kind === "wire" ? doc.wires.find((w) => w.id === selection.id) ?? null : null;
  const wireBarPos = (() => {
    if (!selectedWire || selectedWire.nodes.length < 2) return null;
    const k = Math.floor((selectedWire.nodes.length - 1) / 2);
    const a = resolveVertex(doc, selectedWire.nodes[k]);
    const b = resolveVertex(doc, selectedWire.nodes[k + 1]);
    if (!a || !b) return null;
    const x = ((a.x + b.x) / 2) * view.s + view.tx;
    const y = ((a.y + b.y) / 2) * view.s + view.ty + 22;
    return {
      x: Math.min(Math.max(x, 90), Math.max(90, size.w - 90)),
      y: Math.min(Math.max(y, 8), Math.max(8, size.h - 50)),
    };
  })();

  // Meldingen (kortsluiting / conflict / onbepaald).
  const banner = result.shortedSources.length
    ? "Kortsluiting: de bron is kortgesloten."
    : result.conflicts.length
      ? "Bronnenconflict: parallelle bronnen met verschillende spanning."
      : !result.ok
        ? "Deze schakeling is onbepaald (bijv. ideale bronnen die elkaar tegenwerken)."
        : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Toolbar
        onPalettePointerDown={onPalettePointerDown}
        onReset={onReset}
        onUndo={circuit.undo}
        onRedo={circuit.redo}
        canUndo={circuit.canUndo}
        canRedo={circuit.canRedo}
        mode={mode}
        onModeChange={setMode}
        schematic={schematic}
        onSchematicChange={setSchematic}
        measureMode={measureMode}
        onMeasureModeChange={(m) => {
          setMeasureMode(m);
          if (m) {
            // Grafiek en tabel verklappen de te meten waarden.
            setGraphId(null);
            setShowTable(false);
          }
        }}
        showTable={showTable}
        onToggleTable={() => setShowTable((s) => !s)}
        onAddLabel={onAddLabel}
        doc={doc}
        onLoad={onLoadDoc}
        onLoadSketch={(text) => importSketch(text, false)}
        onExportPng={onExportPng}
        onNotify={setToast}
      />
      <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
        <div ref={containerRef} className="relative min-h-0 min-w-0 flex-1 overflow-hidden cf-canvas">
          {doc.components.length === 0 && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="flex flex-col items-center gap-2">
                <p className="rounded-xl bg-card/80 px-4 py-2 text-sm text-(--text-muted)">
                  Sleep een component uit de balk hierboven om te beginnen
                </p>
                <a
                  href="/circuitflow/over/"
                  className="pointer-events-auto text-xs text-(--text-muted) hover:text-(--accent) hover:underline"
                >
                  Wat is CircuitFlow?
                </a>
              </div>
            </div>
          )}
          {banner && (
            <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-lg bg-destructive px-3 py-1.5 text-sm font-semibold text-white shadow-lg">
              {banner}
            </div>
          )}
          <svg
            ref={svgRef}
            width="100%"
            height="100%"
            style={{ touchAction: "none", display: "block" }}
            onPointerDown={onBackgroundPointerDown}
            onWheel={onWheel}
          >
            <defs>
              {/* Rasterstippen precies op de snap-punten (veelvouden van GRID). */}
              <pattern id="cf-grid" x={-1.5} y={-1.5} width={GRID} height={GRID} patternUnits="userSpaceOnUse">
                <circle cx={1.5} cy={1.5} r={1} fill="var(--cf-grid)" />
              </pattern>
            </defs>
            <g transform={`translate(${view.tx} ${view.ty}) scale(${view.s})`}>
              <rect x={gridRect.x} y={gridRect.y} width={gridRect.w} height={gridRect.h} fill="url(#cf-grid)" />
              <CircuitSvg
                doc={doc}
                result={result}
                selection={selection}
                multi={multiSel}
                schematic={schematic}
                measureMode={measureMode}
                snapTargetId={snapTargetId}
                dropTarget={dropTarget}
                scale={view.s}
                onComponentPointerDown={onComponentPointerDown}
                onTerminalPointerDown={onTerminalPointerDown}
                onWireSegmentPointerDown={onWireSegmentPointerDown}
                onVertexPointerDown={onVertexPointerDown}
                onVertexTabPointerDown={onVertexTabPointerDown}
                onCutNode={onCutNode}
                onLabelPointerDown={onLabelPointerDown}
                onLabelDoubleClick={onLabelDoubleClick}
                onWiperPointerDown={onWiperPointerDown}
              />
              {probe && (
                <ProbeMeter
                  probe={probe}
                  display={probeDisplay}
                  redContact={!!redContact}
                  blackContact={!!blackContact}
                  toWorld={screenToWorld}
                  onMove={(deel, pt) => setProbe((p) => (p ? { ...p, [deel]: pt } : p))}
                  onDrop={(deel) => {
                    // Losgelaten op een draad of aansluiting: de punt schuift er precies op.
                    const c = deel === "red" ? redContact : deel === "black" ? blackContact : null;
                    if (c) setProbe((p) => (p ? { ...p, [deel]: { x: c.x, y: c.y } } : p));
                  }}
                  onClose={() => setProbe(null)}
                />
              )}
              {marquee && (
                <rect
                  x={Math.min(marquee.a.x, marquee.b.x)}
                  y={Math.min(marquee.a.y, marquee.b.y)}
                  width={Math.abs(marquee.b.x - marquee.a.x)}
                  height={Math.abs(marquee.b.y - marquee.a.y)}
                  fill="var(--cf-select)"
                  fillOpacity={0.08}
                  stroke="var(--cf-select)"
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  pointerEvents="none"
                />
              )}
            </g>
          </svg>

          <CanvasOverlay width={size.w} height={size.h} flows={flows} sources={sourceIds} view={view} mode={mode} />

          {/* Groepsactie-balk bij een selectiekader-selectie */}
          {multiSel && (
            <div className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-(--border-solid) bg-card px-3 py-2 shadow-xl">
              <span className="text-sm font-medium text-(--text-primary)">
                {multiSel.components.size + multiSel.wires.size + multiSel.labels.size} geselecteerd
              </span>
              <button
                type="button"
                onClick={() => {
                  const res = circuit.duplicateMany({
                    components: [...multiSel.components],
                    wires: [...multiSel.wires],
                    labels: [...multiSel.labels],
                  });
                  if (res) {
                    setMultiSel({
                      components: new Set(res.components),
                      wires: new Set(res.wires),
                      labels: new Set(res.labels),
                    });
                  }
                }}
                className="rounded-md border border-(--border-solid) px-2.5 py-1 text-sm text-(--text-secondary) hover:bg-(--bg-card-hover)"
              >
                Dupliceren
              </button>
              <button
                type="button"
                onClick={() => {
                  circuit.deleteMany({
                    components: [...multiSel.components],
                    wires: [...multiSel.wires],
                    labels: [...multiSel.labels],
                  });
                  setMultiSel(null);
                }}
                className="rounded-md border border-(--border-solid) px-2.5 py-1 text-sm text-(--text-secondary) hover:bg-destructive hover:text-white"
              >
                Verwijderen
              </button>
              <span className="text-xs text-(--text-muted)">Esc = annuleren</span>
            </div>
          )}

          {/* Zoomknoppen (rechtsonder) */}
          <div className="absolute bottom-3 right-3 z-10 flex items-center overflow-hidden rounded-lg border border-(--border-solid) bg-card shadow-sm">
            <button
              type="button"
              onClick={() => zoomButton(1 / 1.2)}
              aria-label="Uitzoomen"
              className="grid h-8 w-8 place-items-center text-(--text-secondary) hover:bg-(--bg-card-hover)"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={resetView}
              title="Terug naar 100%"
              className="w-14 border-x border-(--border-solid) py-1.5 text-center text-xs tabular-nums text-(--text-secondary) hover:bg-(--bg-card-hover)"
            >
              {Math.round(view.s * 100)}%
            </button>
            <button
              type="button"
              onClick={() => zoomButton(1.2)}
              aria-label="Inzoomen"
              className="grid h-8 w-8 place-items-center text-(--text-secondary) hover:bg-(--bg-card-hover)"
            >
              <Plus size={15} />
            </button>
          </div>

          {selectedWire && wireBarPos && (
            <div
              className="absolute z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-(--border-solid) bg-card px-2.5 py-1.5 shadow-xl"
              style={{ left: wireBarPos.x, top: wireBarPos.y }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-(--text-muted)">Draad</span>
              <button
                type="button"
                onClick={() => {
                  circuit.deleteWire(selectedWire.id);
                  setSelection(null);
                }}
                className="flex items-center gap-1.5 rounded-md border border-(--border-solid) px-2.5 py-1 text-sm text-destructive hover:bg-(--bg-card-hover)"
              >
                <Trash2 size={15} />
                Verwijderen
              </button>
            </div>
          )}

          {graphComp && (
            <GraphPanel
              title={COMPONENT_DEFS[graphComp.type].label}
              curves={graphCurves}
              onClose={() => setGraphId(null)}
            />
          )}

          {showTable && !measureMode && (
            <ValuesTable doc={doc} result={result} onClose={() => setShowTable(false)} />
          )}

          {task && (
            <div className="absolute left-3 top-3 z-20 w-[300px] rounded-xl border border-(--accent) bg-card p-3 shadow-xl">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-semibold text-(--accent)">Opdracht</span>
                <button
                  type="button"
                  onClick={() => setTask(null)}
                  aria-label="Opdracht sluiten"
                  className="grid h-6 w-6 place-items-center rounded-md text-(--text-muted) hover:bg-(--bg-card-hover)"
                >
                  ✕
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm text-(--text-secondary)">{task}</p>
            </div>
          )}

          {notice && !task && (
            <div className="absolute bottom-16 left-3 z-20 w-[320px] rounded-xl border border-(--accent) bg-card p-3 shadow-xl">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-semibold text-(--accent)">Overgenomen uit CircuitSketch</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  aria-label="Melding sluiten"
                  className="grid h-6 w-6 place-items-center rounded-md text-(--text-muted) hover:bg-(--bg-card-hover)"
                >
                  ✕
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm text-(--text-secondary)">{notice}</p>
            </div>
          )}

          {(sketchOrigin || doc.components.length > 0) && (
            <button
              type="button"
              onClick={() => openInSketch()}
              title="Open deze schakeling als tekening in CircuitSketch"
              className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-lg border border-(--border-solid) bg-card px-3 py-2 text-sm font-medium text-(--text-primary) shadow-md hover:bg-(--bg-card-hover)"
            >
              <ArrowLeft size={15} />
              {sketchOrigin ? "Terug naar CircuitSketch" : "Openen in CircuitSketch"}
            </button>
          )}

          {backChoice && (
            <div
              className="absolute inset-0 z-40 grid place-items-center bg-black/30"
              onPointerDown={(e) => {
                if (e.target === e.currentTarget) setBackChoice(false);
              }}
            >
              <div className="w-[360px] rounded-xl border border-(--border-solid) bg-card p-4 shadow-xl">
                <div className="mb-1 text-sm font-semibold text-(--text-primary)">Terug naar CircuitSketch</div>
                <p className="mb-3 text-sm text-(--text-secondary)">
                  Je tekening had onderdelen die hier niet meedoen ({sketchSkipped.join(", ")}). Neem je je
                  wijzigingen mee, dan zijn die onderdelen weg.
                </p>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => openInSketch("changes")}
                    className="rounded-md bg-(--accent) px-3 py-2 text-sm font-medium text-white hover:opacity-90"
                  >
                    Mijn wijzigingen meenemen
                  </button>
                  <button
                    type="button"
                    onClick={() => openInSketch("origin")}
                    className="rounded-md border border-(--border-solid) px-3 py-2 text-sm font-medium text-(--text-primary) hover:bg-(--bg-card-hover)"
                  >
                    Mijn oorspronkelijke tekening
                  </button>
                  <button
                    type="button"
                    onClick={() => setBackChoice(false)}
                    className="px-3 py-1 text-sm text-(--text-muted) hover:text-(--text-primary)"
                  >
                    Annuleren
                  </button>
                </div>
              </div>
            </div>
          )}

          {toast && (
            <div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 rounded-lg bg-(--text-primary) px-3.5 py-2 text-sm font-medium text-(--bg-primary) shadow-lg">
              {toast}
            </div>
          )}

          {editingLabel &&
            (() => {
              const l = (doc.labels ?? []).find((x) => x.id === editingLabel);
              if (!l) return null;
              // Sluit alleen als de focus het kaartje echt verlaat (niet bij de checkbox).
              const onEditorBlur = (e: React.FocusEvent) => {
                const card = (e.currentTarget as HTMLElement).closest("[data-label-editor]");
                if (!card?.contains(e.relatedTarget as Node)) closeLabelEditor();
              };
              return (
                <div
                  data-label-editor
                  className="absolute z-30 w-64 rounded-xl border border-(--border-solid) bg-card p-2.5 shadow-xl"
                  style={{
                    left: Math.min(Math.max(l.x * view.s + view.tx, 8), Math.max(8, size.w - 270)),
                    top: Math.min(Math.max(l.y * view.s + view.ty + 10, 8), Math.max(8, size.h - 140)),
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-(--text-muted)">
                    Tekstlabel
                  </div>
                  <input
                    autoFocus
                    value={l.text}
                    placeholder="Typ je tekst…"
                    onChange={(e) => circuit.setLabelText(l.id, e.target.value)}
                    onBlur={onEditorBlur}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") closeLabelEditor();
                    }}
                    className="w-full rounded-md border border-(--accent) bg-(--bg-primary) px-2 py-1.5 text-sm text-(--text-primary) placeholder:text-(--text-muted)"
                  />
                  <label className="mt-1.5 flex cursor-pointer items-center gap-2 text-[11px] text-(--text-secondary)">
                    <input
                      type="checkbox"
                      checked={l.boxed ?? false}
                      onChange={(e) => circuit.setLabelBoxed(l.id, e.target.checked)}
                      onBlur={onEditorBlur}
                      className="accent-(--accent)"
                    />
                    Met kader (opdracht-kaartje)
                  </label>
                  <div className="mt-1 text-[11px] text-(--text-muted)">
                    Enter = klaar · leeg laten = verwijderen
                  </div>
                </div>
              );
            })()}
        </div>
          {/* Instellingen van het geselecteerde onderdeel: vaste balk onder het
              canvas, zodat hij nooit over de schakeling valt. */}
            {selectedComp && (
              <ContextPanel
                comp={selectedComp}
                onClose={() => setSelection(null)}
                onValue={(v) => {
                  const key = COMPONENT_DEFS[selectedComp.type].valueKey;
                  if (key) circuit.setValue(selectedComp.id, { [key]: v });
                }}
                onToggleClosed={() =>
                  circuit.setValue(selectedComp.id, { closed: !(selectedComp.values.closed ?? true) })
                }
                onSetColor={(color) => circuit.setValue(selectedComp.id, { color })}
                onReplace={() =>
                  circuit.setValue(
                    selectedComp.id,
                    selectedComp.type === "fuse" ? { blown: false } : { burned: false },
                  )
                }
                onReverse={() => circuit.reversePolarity(selectedComp.id)}
                analogActiveIndex={
                  isAnalog(selectedComp.type) ? (activeRange(doc, selectedComp)?.index ?? null) : null
                }
                onSetRange={(i) => circuit.setAnalogRange(selectedComp.id, i)}
                onRotate={() => circuit.rotateComponent(selectedComp.id)}
                onDetach={() => circuit.detachComponent(selectedComp.id)}
                onDelete={() => {
                  circuit.deleteComponent(selectedComp.id);
                  setSelection(null);
                }}
                onDuplicate={() => {
                  const nid = circuit.duplicateComponent(selectedComp.id);
                  setSelection({ kind: "component", id: nid });
                }}
                onGraph={() => setGraphId(selectedComp.id)}
                onWiper={(w) => circuit.setValue(selectedComp.id, { wiper: w })}
                onToggleNonOhmic={() =>
                  circuit.setValue(selectedComp.id, {
                    nonOhmic: !(selectedComp.values.nonOhmic ?? false),
                  })
                }
                measureMode={measureMode}
              />
            )}
        </div>
        <InstrumentRail onInstrumentPointerDown={onPalettePointerDown} probeOn={!!probe} onToggleProbe={toggleProbe} />
      </div>

      {placing && (
        <div
          className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 opacity-80"
          style={{ left: placing.x, top: placing.y }}
        >
          {isAnalog(placing.type) ? (
            <svg
              viewBox={`${-ANALOG_W / 2 - 4} ${-ANALOG_H / 2 - 4} ${ANALOG_W + 8} ${ANALOG_H + 8}`}
              width={ANALOG_W}
              height={ANALOG_H}
            >
              <AnalogMeter
                spec={ANALOG_SPEC[placing.type]!}
                deflection={0.5}
                activeIndex={null}
                overRange={false}
              />
            </svg>
          ) : (
            <svg
              viewBox="-40 -30 80 60"
              width={70}
              height={52}
              overflow="visible"
              // Boven een draad of gat draait het onderdeel vast mee (de ampèremeter staat altijd rechtop).
              style={
                dropTarget && (placing.type !== "ammeter" || schematic)
                  ? {
                      transform: `rotate(${Math.atan2(dropTarget.p1.y - dropTarget.p0.y, dropTarget.p1.x - dropTarget.p0.x)}rad)`,
                    }
                  : undefined
              }
            >
              <ComponentSymbol type={placing.type} brightness={0.6} schematic={schematic} />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
