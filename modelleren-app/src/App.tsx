import { useEffect, useMemo, useRef, useState } from "react";

import {
  EXAMPLES,
  evalStartwaarden,
  simulate,
  validateSyntax,
  type SvRow,
} from "./engine";
import { unitWarnings } from "./uiChecks";
import { sameSetup, toDisplayRuns, varyingParamNames, type SavedRun } from "./runs";
import {
  buildShareUrl,
  downloadRunCsv,
  exportModelJson,
  loadSavedModels,
  parseImportedJson,
  parseShareParam,
  persistSavedModels,
  type ModelDoc,
} from "./modelIO";
import { LEARN_EXERCISES } from "./learnExercises";
import {
  buildExerciseUrl,
  clearWork,
  loadProgress,
  markDone,
  parseExerciseParam,
  persistProgress,
  setCurrent,
  setWork,
  type LearnProgress,
} from "./learnProgress";
import { useNhTheme } from "./useNhTheme";
import { Header } from "./components/Header";
import { LearnSection } from "./components/LearnSection";
import { FloatCard } from "./components/FloatCard";
import { ResumeDialog } from "./components/ResumeDialog";
import { HelpPanel } from "./components/HelpPanel";
import { StartwaardenPanel } from "./components/StartwaardenPanel";
import { ModelEditor } from "./components/ModelEditor";
import { ResultTable } from "./components/ResultTable";
import { ExamplesSection } from "./components/ExamplesSection";
import { ModelToolbar } from "./components/ModelToolbar";
import { GraphPane } from "./components/GraphPane";
import { GraphArea, paneCount, type GraphLayout } from "./components/GraphArea";
import { RunList } from "./components/RunList";

interface Status {
  msg: string;
  kind: "ok" | "err" | "";
}

interface ChartCfg {
  id: number;
  xVar: string;
  yVar: string;
}

const START = EXAMPLES.find((e) => e.name === "Vrije val")!;

/** Iteratie-invoer → geldig aantal (1–10000, zelfde grenzen als de engine). */
function clampIter(text: string): number {
  const n = Math.floor(Number(text));
  if (text.trim() === "" || !Number.isFinite(n)) return 1000;
  return Math.min(10000, Math.max(1, n));
}

export function App() {
  const { theme, toggle } = useNhTheme();

  const [svRows, setSvRows] = useState<SvRow[]>(START.sv.map((r) => ({ ...r })));
  const [modelText, setModelText] = useState<string>(START.model);
  // Als tekst bewaard zodat het veld leeg/half getypt mag zijn; geklemd bij gebruik.
  const [maxIterText, setMaxIterText] = useState<string>(String(START.iter));
  const maxIter = clampIter(maxIterText);
  const setMaxIter = (n: number) => setMaxIterText(String(n));
  const [status, setStatus] = useState<Status>({ msg: "", kind: "" });
  const [charts, setCharts] = useState<ChartCfg[]>([{ id: 0, xVar: START.defaultX, yVar: START.defaultY }]);
  const [layout, setLayout] = useState<GraphLayout>("single");
  // Welke grafiek-pane de pijltjestoetsen ontvangt (klik een pane om te wisselen).
  const [focusedChartId, setFocusedChartId] = useState(0);
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [savedModels, setSavedModels] = useState<ModelDoc[]>(() => loadSavedModels());
  const [progress, setProgress] = useState<LearnProgress>(() => loadProgress(LEARN_EXERCISES.length));
  const [currentLearnIdx, setCurrentLearnIdx] = useState(-1);
  // Is er sinds het starten van de huidige oefening al gesimuleerd? (stuurt de Simuleer-gloed)
  const [learnSimulated, setLearnSimulated] = useState(false);
  // Is de open oefening gestart met het eigen model van vorige keer (i.p.v. het startmodel)?
  const [resumedOwnWork, setResumedOwnWork] = useState(false);
  // Oefening waar de leerling vorige keer mee bezig was: vraag bij terugkomen of die verder wil.
  const [resumeIdx, setResumeIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  // Opengeklapte oefeningen bij "Leer modelleren" (standaard alleen de eerste die nog niet gedaan is).
  const [expandedEx, setExpandedEx] = useState<number[]>([]);
  const [floatVisible, setFloatVisible] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const nextId = useRef(1);
  const nextChartId = useRef(1);

  const errorLines = useMemo(() => validateSyntax(modelText.split("\n")), [modelText]);
  const svEval = useMemo(() => evalStartwaarden(svRows), [svRows]);
  const warnings = useMemo(() => unitWarnings(svRows), [svRows]);

  const displayRuns = useMemo(() => toDisplayRuns(runs), [runs]);
  const varying = useMemo(() => varyingParamNames(runs), [runs]);
  const activeRun = displayRuns.find((r) => r.id === activeId) ?? displayRuns[displayRuns.length - 1] ?? null;
  // Valt terug op de eerste pane als de gefocuste pane door een layoutwissel verdween.
  const kbdChartId = charts.some((c) => c.id === focusedChartId) ? focusedChartId : (charts[0]?.id ?? 0);

  const unitOf = (name: string) =>
    (activeRun?.svSnapshot ?? svRows).find((r) => r.name === name)?.unit ?? "";

  /**
   * Simuleer en bewaar het resultaat automatisch als run. Identieke her-simulaties
   * (zelfde startwaarden + model als de laatste run) vervangen die laatste run i.p.v.
   * een duplicaat toe te voegen. `base` = de runs om op voort te bouwen ([] bij een
   * nieuw voorbeeld).
   */
  function commitRun(rows: SvRow[], text: string, iter: number, base: SavedRun[]) {
    const lines = text.split("\n");
    const syntax = validateSyntax(lines);
    if (syntax.length) {
      setStatus({ msg: "⚠ Syntaxfout op regel " + syntax.join(", ") + " — geen run aangemaakt", kind: "err" });
      return;
    }
    const res = simulate(rows, lines, iter);
    if (res.error) {
      setStatus({ msg: "⚠ " + res.error, kind: "err" });
      return;
    }
    const snapshot = rows.map((r) => ({ ...r }));
    const last = base[base.length - 1];
    let nextRuns: SavedRun[];
    let active: number;
    if (last && sameSetup(last.svSnapshot, last.model, rows, text)) {
      nextRuns = [...base.slice(0, -1), { ...last, data: res.data, varNames: res.varNames }];
      active = last.id;
    } else {
      const id = nextId.current++;
      nextRuns = [...base, { id, data: res.data, varNames: res.varNames, svSnapshot: snapshot, model: text }];
      active = id;
    }
    setRuns(nextRuns);
    setActiveId(active);
    const n = nextRuns.findIndex((r) => r.id === active) + 1;
    const tail = res.stopped ? "gestopt na " + res.iterations + " iteraties" : res.iterations + " iteraties";
    setStatus({ msg: "✓ Run " + n + " · " + tail, kind: "ok" });
    // Leer-modelleren: ontgrendel de volgende oefening na een geslaagde simulatie
    // van een écht model (een leeg model of alleen commentaar telt niet).
    const heeftModelregel = lines.some((l) => {
      const t = l.trim();
      return t !== "" && !t.startsWith("//") && !t.startsWith("'");
    });
    if (currentLearnIdx >= 0 && heeftModelregel) {
      setProgress((p) => markDone(p, currentLearnIdx));
      setLearnSimulated(true);
    }
  }

  // Bij eerste render: een gedeeld model uit de URL (?model=) laden, een oefening
  // uit de URL (?oefening=7) openen, of anders het Vrije val-voorbeeld auto-draaien
  // en vragen of de leerling verder wil met de oefening van vorige keer.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const shared = parseShareParam();
    const oefening = parseExerciseParam(location.search, LEARN_EXERCISES.length);
    if (shared) applyDoc(shared);
    else if (oefening !== null) startExercise(oefening, progress.work[oefening] ? "resume" : "fresh");
    else {
      commitRun(svRows, modelText, maxIter, []);
      if (progress.current !== null) setResumeIdx(progress.current);
    }
  }, []);

  // Leervoortgang bewaren in de browser.
  useEffect(() => persistProgress(progress), [progress]);

  // Eigen werk bij de open oefening bijhouden, zodat de leerling later verder kan.
  useEffect(() => {
    if (currentLearnIdx < 0) return;
    const ex = LEARN_EXERCISES[currentLearnIdx];
    setProgress((p) =>
      setWork(
        p,
        currentLearnIdx,
        { sv: svRows, model: modelText, iter: maxIter },
        { sv: ex.startSv, model: ex.startModel, iter: ex.startIter },
      ),
    );
  }, [currentLearnIdx, svRows, modelText, maxIter]);

  // Houd elke grafiek-as geldig voor de actieve run.
  useEffect(() => {
    if (!activeRun || !activeRun.varNames.length) return;
    const vns = activeRun.varNames;
    setCharts((prev) =>
      prev.map((c) => {
        let x = c.xVar;
        let y = c.yVar;
        if (!vns.includes(x)) x = vns.includes("t") ? "t" : vns[0];
        if (!vns.includes(y)) y = vns.find((v) => v !== x) ?? vns[0];
        return x !== c.xVar || y !== c.yVar ? { ...c, xVar: x, yVar: y } : c;
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  function loadExample(name: string) {
    const ex = EXAMPLES.find((e) => e.name === name);
    if (!ex) return;
    leaveExercise();
    const rows = ex.sv.map((r) => ({ ...r }));
    setSvRows(rows);
    setModelText(ex.model);
    setMaxIter(ex.iter);
    setCharts([{ id: nextChartId.current++, xVar: ex.defaultX, yVar: ex.defaultY }]);
    setLayout("single");
    commitRun(rows, ex.model, ex.iter, []); // verse start: wist bestaande runs
  }

  // Laadt een model (uit opslag / import / deel-URL) en draait het vers.
  function applyDoc(doc: ModelDoc) {
    leaveExercise();
    const rows = doc.sv.map((r) => ({ ...r }));
    const yGuess = rows.map((r) => r.name).find((n) => n && n !== "t" && n !== "dt") ?? "t";
    setSvRows(rows);
    setModelText(doc.model);
    setMaxIter(doc.iter);
    setCharts([{ id: nextChartId.current++, xVar: "t", yVar: yGuess }]);
    setLayout("single");
    commitRun(rows, doc.model, doc.iter, []);
  }

  // ─── Model in/uit ─────────────────────────────────────────────────────────
  function saveCurrentModel() {
    const name = window.prompt("Naam voor dit model:");
    if (!name) return;
    const doc: ModelDoc = { name, sv: svRows.map((r) => ({ ...r })), model: modelText, iter: maxIter };
    const next = [...savedModels, doc];
    setSavedModels(next);
    persistSavedModels(next);
    setStatus({ msg: "💾 Model '" + name + "' opgeslagen", kind: "ok" });
  }
  function shareModel() {
    const url = buildShareUrl({ sv: svRows, model: modelText, iter: maxIter });
    navigator.clipboard.writeText(url).then(
      () => setStatus({ msg: "🔗 Deel-link gekopieerd naar het klembord", kind: "ok" }),
      () => window.prompt("Kopieer deze link:", url),
    );
  }
  function exportCurrentModel() {
    exportModelJson({ name: "mijn-model", sv: svRows, model: modelText, iter: maxIter });
  }
  function importModelFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const doc = parseImportedJson(String(reader.result));
      if (!doc) {
        setStatus({ msg: "⚠ Ongeldig JSON-modelbestand", kind: "err" });
        return;
      }
      applyDoc(doc);
      setStatus({ msg: "⬆ Model geïmporteerd", kind: "ok" });
    };
    reader.readAsText(file);
  }
  function downloadCsv() {
    if (!activeRun) return;
    downloadRunCsv(activeRun.data, activeRun.varNames, unitOf);
  }
  function loadSaved(i: number) {
    const doc = savedModels[i];
    if (doc) applyDoc(doc);
  }
  function deleteSaved(i: number) {
    const next = savedModels.filter((_, idx) => idx !== i);
    setSavedModels(next);
    persistSavedModels(next);
  }

  // ─── Leer-modelleren ──────────────────────────────────────────────────────
  /**
   * Open een oefening. resume = verder met het eigen model (of het startmodel als
   * er nog niets eigens is), fresh = opnieuw vanaf het startmodel, solution = de oplossing.
   */
  function startExercise(idx: number, mode: "resume" | "fresh" | "solution") {
    const ex = LEARN_EXERCISES[idx];
    const eigen = progress.work[idx];
    if (mode === "solution") {
      const ok = window.confirm(
        "De oplossing vervangt je startwaarden en modelregels" +
          (eigen ? ", ook je eigen model voor deze oefening" : "") +
          ". Doorgaan?",
      );
      if (!ok) return;
    }
    if (mode === "fresh" && eigen) {
      if (!window.confirm("Je eigen model voor deze oefening wordt vervangen door het startmodel. Doorgaan?")) return;
      setProgress((p) => clearWork(p, idx));
    }
    const doc =
      mode === "solution"
        ? { sv: ex.solSv, model: ex.solModel, iter: ex.solIter }
        : mode === "resume" && eigen
          ? eigen
          : { sv: ex.startSv, model: ex.startModel, iter: ex.startIter };
    const rows = doc.sv.map((r) => ({ ...r }));
    const yGuess = rows.map((r) => r.name).find((n) => n && n !== "t" && n !== "dt") ?? "t";
    setSvRows(rows);
    setModelText(doc.model);
    setMaxIter(doc.iter);
    setCharts([{ id: nextChartId.current++, xVar: "t", yVar: yGuess }]);
    setLayout("single");
    setRuns([]);
    setActiveId(null);
    setStatus({ msg: "", kind: "" });
    setCurrentLearnIdx(idx);
    setLearnSimulated(false);
    setResumedOwnWork(mode === "resume" && !!eigen);
    setFloatVisible(true);
    setResumeIdx(null);
    setProgress((p) => setCurrent(p, idx));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  /** Sluit de open oefening (het eigen werk blijft bewaard). */
  function leaveExercise() {
    setFloatVisible(false);
    setCurrentLearnIdx(-1);
    setResumeIdx(null);
    setProgress((p) => setCurrent(p, null));
  }
  function closeFloat() {
    leaveExercise();
  }
  function firstOpenExercise(): number {
    const i = LEARN_EXERCISES.findIndex((_, k) => !progress.done.includes(k));
    return i < 0 ? 0 : i;
  }
  function toggleLearnSection() {
    if (!learnOpen && expandedEx.length === 0) setExpandedEx([firstOpenExercise()]);
    setLearnOpen((o) => !o);
  }
  function toggleExercise(idx: number) {
    setExpandedEx((prev) => (prev.includes(idx) ? prev.filter((k) => k !== idx) : [...prev, idx]));
  }
  function scrollToExercise(idx: number) {
    setLearnOpen(true);
    setExpandedEx((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    setTimeout(() => {
      document.getElementById("learn-ex-" + idx)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }
  /** Naar de volgende oefening: de huidige (en andere) klappen dicht, alleen de volgende staat open. */
  function nextExercise() {
    if (currentLearnIdx < 0) return;
    const next = currentLearnIdx + 1;
    setExpandedEx([next]);
    scrollToExercise(next);
  }
  function copyExerciseLink(idx: number) {
    const url = buildExerciseUrl(idx);
    navigator.clipboard.writeText(url).then(
      () => {
        setCopiedIdx(idx);
        setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 2000);
      },
      () => window.prompt("Kopieer deze link:", url),
    );
  }
  /** Leeg model: alleen t en dt, geen modelregels. */
  function startEmptyModel() {
    leaveExercise();
    setSvRows([
      { name: "t", value: "0", unit: "s" },
      { name: "dt", value: "0.01", unit: "s" },
    ]);
    setModelText("");
    setMaxIter(1000);
    setCharts([{ id: nextChartId.current++, xVar: "t", yVar: "t" }]);
    setLayout("single");
    setRuns([]);
    setActiveId(null);
    setStatus({ msg: "", kind: "" });
  }

  function setChartAxis(id: number, axis: "xVar" | "yVar", value: string) {
    setCharts((prev) => prev.map((c) => (c.id === id ? { ...c, [axis]: value } : c)));
  }
  // Kies een grafiek-indeling (1 / 2 naast / 2 onder / 2×2) en pas het aantal panes aan.
  function setLayoutMode(l: GraphLayout) {
    setLayout(l);
    const need = paneCount(l);
    setCharts((prev) => {
      if (prev.length === need) return prev;
      const vns = activeRun?.varNames ?? [];
      const x = vns.includes("t") ? "t" : vns[0] ?? "t";
      const y = vns.find((v) => v !== x) ?? vns[0] ?? "";
      const next = prev.slice(0, need);
      while (next.length < need) next.push({ id: nextChartId.current++, xVar: x, yVar: y });
      return next;
    });
  }

  function removeRun(id: number) {
    const next = runs.filter((r) => r.id !== id);
    setRuns(next);
    if (id === activeId) setActiveId(next.length ? next[next.length - 1].id : null);
  }
  function clearRuns() {
    setRuns([]);
    setActiveId(null);
    setStatus({ msg: "", kind: "" });
  }

  return (
    <>
      <div className="ambient-glow ambient-glow--cyan" />
      <div className="ambient-glow ambient-glow--amber" />
      <Header theme={theme} onToggle={toggle} onHelp={() => setHelpOpen(true)} />

      <div className="page-wrap">
        <h1 className="tool-name">Modelleren</h1>
        <p className="tool-sub">
          Begin bij <strong style={{ color: "var(--accent)" }}>Leer modelleren</strong> voor een
          begeleide introductie, gebruik de <strong>Voorbeeldmodellen</strong> om snel te starten,
          of bouw direct je eigen model.
        </p>

        {/* Boven: startwaarden + modelregels naast elkaar */}
        <div className="input-row">
          <StartwaardenPanel
            rows={svRows}
            onChange={setSvRows}
            onStatus={(msg, kind) => setStatus({ msg, kind })}
            svErrors={svEval.svErrors}
            evaluated={svEval.vars}
            warnings={warnings}
          />
          <ModelEditor value={modelText} onChange={setModelText} errorLines={errorLines} />
        </div>

        {/* Run-balk */}
        <div className="card">
          <div className="settings-row">
            <label htmlFor="maxiter">Max. iteraties</label>
            <input
              id="maxiter"
              type="number"
              min={1}
              max={10000}
              value={maxIterText}
              onChange={(e) => setMaxIterText(e.target.value)}
              onBlur={() => setMaxIterText(String(maxIter))}
            />
            <button
              className={"start-btn" + (floatVisible && currentLearnIdx >= 0 && !learnSimulated ? " pulse" : "")}
              style={{ marginLeft: "auto" }}
              onClick={() => commitRun(svRows, modelText, maxIter, runs)}
            >
              ▶ Simuleer
            </button>
          </div>
          <div className={"status-bar " + status.kind}>{status.msg}</div>
        </div>

        {/* Model opslaan / delen / export */}
        <ModelToolbar
          savedModels={savedModels}
          canDownloadCsv={!!activeRun}
          onSave={saveCurrentModel}
          onShare={shareModel}
          onExport={exportCurrentModel}
          onImport={importModelFile}
          onDownloadCsv={downloadCsv}
          onLoadSaved={loadSaved}
          onDeleteSaved={deleteSaved}
        />

        {/* Grafieken */}
        <div className="section-title" style={{ margin: "4px 0 10px" }}>
          Grafieken
        </div>
        <div className="layout-selector">
          <span className="layout-label">Indeling:</span>
          {(
            [
              ["single", "◻ 1 grafiek"],
              ["row", "▮▮ 2 naast"],
              ["col", "⬓ 2 onder"],
              ["grid", "⊞ 2×2"],
            ] as [GraphLayout, string][]
          ).map(([l, lab]) => (
            <button
              key={l}
              className={"layout-btn" + (layout === l ? " active" : "")}
              onClick={() => setLayoutMode(l)}
            >
              {lab}
            </button>
          ))}
        </div>
        <GraphArea
          key={layout}
          layout={layout}
          panes={charts.map((c) => (
            <GraphPane
              key={c.id}
              runs={displayRuns}
              activeId={activeRun?.id ?? null}
              xVar={c.xVar}
              yVar={c.yVar}
              onXVar={(v) => setChartAxis(c.id, "xVar", v)}
              onYVar={(v) => setChartAxis(c.id, "yVar", v)}
              unitOf={unitOf}
              themeMode={theme}
              kbdActive={c.id === kbdChartId}
              onFocusPane={() => setFocusedChartId(c.id)}
              focusVisible={charts.length > 1}
            />
          ))}
        />
        <RunList
          runs={displayRuns}
          activeId={activeRun?.id ?? null}
          varyingNames={varying}
          onActivate={setActiveId}
          onRemove={removeRun}
          onClearAll={clearRuns}
        />

        {/* Tabel (uitklapbaar, toont de actieve run) */}
        <ResultTable
          data={activeRun?.data ?? []}
          cols={activeRun?.varNames ?? []}
          runLabel={activeRun ? "Run " + activeRun.number : undefined}
        />

        {/* Voorbeeldmodellen */}
        <ExamplesSection onLoad={loadExample} />

        {/* Leer modelleren */}
        <LearnSection
          open={learnOpen}
          onToggle={toggleLearnSection}
          done={progress.done}
          hasWork={(i) => !!progress.work[i]}
          copiedIdx={copiedIdx}
          expanded={expandedEx}
          onToggleExercise={toggleExercise}
          onStart={startExercise}
          onCopyLink={copyExerciseLink}
        />
      </div>

      {floatVisible && currentLearnIdx >= 0 && (
        <FloatCard
          exercise={LEARN_EXERCISES[currentLearnIdx]}
          index={currentLearnIdx}
          total={LEARN_EXERCISES.length}
          simulated={learnSimulated}
          onClose={closeFloat}
          onNext={nextExercise}
          onReadUitleg={() => scrollToExercise(currentLearnIdx)}
          onSimulate={() => commitRun(svRows, modelText, maxIter, runs)}
          error={status.kind === "err" ? status.msg : ""}
          resumedOwnWork={resumedOwnWork}
          hasOwnWork={!!progress.work[currentLearnIdx]}
          onRestart={() => startExercise(currentLearnIdx, "fresh")}
        />
      )}

      {resumeIdx !== null && (
        <ResumeDialog
          index={resumeIdx}
          title={LEARN_EXERCISES[resumeIdx].title}
          hasWork={!!progress.work[resumeIdx]}
          onResume={() => startExercise(resumeIdx, "resume")}
          onEmpty={startEmptyModel}
          onClose={() => setResumeIdx(null)}
        />
      )}

      <HelpPanel open={helpOpen} onClose={() => setHelpOpen(false)} />
    </>
  );
}
