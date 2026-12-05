import type { SvRow } from "./engine";

/**
 * Voortgang bij "Leer modelleren", bewaard in de browser (localStorage):
 * - done: oefeningen die de leerling minstens één keer gesimuleerd heeft (vinkje);
 * - work: per oefening het eigen model van de leerling (alleen als het afwijkt van het startmodel);
 * - current: de oefening waar de leerling mee bezig was (voor de vraag "verder?" bij terugkomen).
 */
export interface LearnWork {
  sv: SvRow[];
  model: string;
  iter: number;
}

export interface LearnProgress {
  done: number[];
  work: Record<number, LearnWork>;
  current: number | null;
}

export const PROGRESS_KEY = "nh_learn_progress";
const OLD_UNLOCK_KEY = "nh_learn_unlocked"; // oud slotsysteem: aantal ontgrendelde oefeningen

export function emptyProgress(): LearnProgress {
  return { done: [], work: {}, current: null };
}

function validIdx(n: unknown, total: number): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n < total;
}

function sanitizeWork(w: unknown): LearnWork | null {
  if (!w || typeof w !== "object") return null;
  const o = w as { sv?: unknown; model?: unknown; iter?: unknown };
  if (!Array.isArray(o.sv) || typeof o.model !== "string") return null;
  const sv: SvRow[] = [];
  for (const r of o.sv) {
    if (!r || typeof r !== "object") return null;
    const row = r as { name?: unknown; value?: unknown; unit?: unknown };
    sv.push({ name: String(row.name ?? ""), value: String(row.value ?? ""), unit: String(row.unit ?? "") });
  }
  const iter = Math.floor(Number(o.iter));
  return { sv, model: o.model, iter: Number.isFinite(iter) && iter >= 1 ? iter : 1000 };
}

/** Leest en controleert opgeslagen voortgang; zet het oude slotsysteem om naar vinkjes. */
export function parseProgress(raw: string | null, oldUnlocked: string | null, total: number): LearnProgress {
  if (raw) {
    try {
      const d = JSON.parse(raw) as { done?: unknown; work?: unknown; current?: unknown };
      const done = Array.isArray(d.done) ? [...new Set(d.done.filter((n) => validIdx(n, total)))].sort((a, b) => a - b) : [];
      const work: Record<number, LearnWork> = {};
      if (d.work && typeof d.work === "object") {
        for (const [k, v] of Object.entries(d.work as Record<string, unknown>)) {
          const idx = Number(k);
          const w = sanitizeWork(v);
          if (validIdx(idx, total) && w) work[idx] = w;
        }
      }
      return { done, work, current: validIdx(d.current, total) ? d.current : null };
    } catch {
      /* kapotte opslag: begin leeg */
    }
  }
  // Oud: "n ontgrendeld" betekent dat oefening 1 t/m n-1 gesimuleerd zijn.
  const n = parseInt(oldUnlocked ?? "", 10);
  if (Number.isFinite(n) && n > 1) {
    const done: number[] = [];
    for (let i = 0; i < Math.min(n - 1, total); i++) done.push(i);
    return { ...emptyProgress(), done };
  }
  return emptyProgress();
}

export function loadProgress(total: number): LearnProgress {
  try {
    return parseProgress(localStorage.getItem(PROGRESS_KEY), localStorage.getItem(OLD_UNLOCK_KEY), total);
  } catch {
    return emptyProgress();
  }
}

export function persistProgress(p: LearnProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    /* opslag kan vol/geblokkeerd zijn */
  }
}

export function markDone(p: LearnProgress, idx: number): LearnProgress {
  if (p.done.includes(idx)) return p;
  return { ...p, done: [...p.done, idx].sort((a, b) => a - b) };
}

export function sameWork(a: LearnWork, b: LearnWork): boolean {
  return (
    a.model === b.model &&
    a.iter === b.iter &&
    a.sv.length === b.sv.length &&
    a.sv.every((r, i) => r.name === b.sv[i].name && r.value === b.sv[i].value && r.unit === b.sv[i].unit)
  );
}

/** Bewaart het eigen werk; gelijk aan het startmodel betekent: niets eigens (wordt verwijderd). */
export function setWork(p: LearnProgress, idx: number, work: LearnWork, start: LearnWork): LearnProgress {
  const prev = p.work[idx];
  if (sameWork(work, start)) {
    if (!prev) return p;
    const rest = { ...p.work };
    delete rest[idx];
    return { ...p, work: rest };
  }
  if (prev && sameWork(prev, work)) return p;
  return { ...p, work: { ...p.work, [idx]: { sv: work.sv.map((r) => ({ ...r })), model: work.model, iter: work.iter } } };
}

export function clearWork(p: LearnProgress, idx: number): LearnProgress {
  if (!p.work[idx]) return p;
  const rest = { ...p.work };
  delete rest[idx];
  return { ...p, work: rest };
}

export function setCurrent(p: LearnProgress, idx: number | null): LearnProgress {
  return p.current === idx ? p : { ...p, current: idx };
}

// ─── Deellink naar één oefening: ?oefening=7 (1-based) ─────────────────────
export function parseExerciseParam(search: string, total: number): number | null {
  const v = new URLSearchParams(search).get("oefening");
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= total ? n - 1 : null;
}

export function buildExerciseUrl(idx: number): string {
  return location.origin + location.pathname + "?oefening=" + (idx + 1);
}
