import { describe, expect, it } from "vitest";

import {
  clearWork,
  emptyProgress,
  markDone,
  parseExerciseParam,
  parseProgress,
  setWork,
  type LearnWork,
} from "./learnProgress";

const start: LearnWork = { sv: [{ name: "t", value: "0", unit: "s" }], model: "", iter: 100 };
const eigen: LearnWork = { sv: [{ name: "t", value: "0", unit: "s" }], model: "t = t + dt", iter: 100 };

describe("parseProgress", () => {
  it("begint leeg zonder opslag", () => {
    expect(parseProgress(null, null, 13)).toEqual(emptyProgress());
  });
  it("zet het oude slot om naar vinkjes", () => {
    expect(parseProgress(null, "4", 13).done).toEqual([0, 1, 2]);
    expect(parseProgress(null, "1", 13).done).toEqual([]);
  });
  it("leest opgeslagen voortgang en gooit ongeldige waarden weg", () => {
    const raw = JSON.stringify({ done: [2, 0, 2, 99, "x"], work: { 1: eigen, 50: eigen, 3: { model: 5 } }, current: 1 });
    const p = parseProgress(raw, "9", 13);
    expect(p.done).toEqual([0, 2]);
    expect(Object.keys(p.work)).toEqual(["1"]);
    expect(p.current).toBe(1);
  });
  it("overleeft kapotte opslag", () => {
    expect(parseProgress("{kapot", null, 13)).toEqual(emptyProgress());
  });
});

describe("bijwerken", () => {
  it("markDone voegt één keer toe", () => {
    const p = markDone(markDone(emptyProgress(), 3), 3);
    expect(p.done).toEqual([3]);
  });
  it("setWork bewaart alleen eigen werk", () => {
    let p = setWork(emptyProgress(), 0, start, start);
    expect(p.work[0]).toBeUndefined();
    p = setWork(p, 0, eigen, start);
    expect(p.work[0].model).toBe("t = t + dt");
    p = setWork(p, 0, start, start); // terug naar het startmodel = niets eigens meer
    expect(p.work[0]).toBeUndefined();
  });
  it("clearWork wist het werk van één oefening", () => {
    const p = clearWork(setWork(emptyProgress(), 2, eigen, start), 2);
    expect(p.work[2]).toBeUndefined();
  });
});

describe("parseExerciseParam", () => {
  it("leest ?oefening= als 1-based nummer", () => {
    expect(parseExerciseParam("?oefening=7", 13)).toBe(6);
    expect(parseExerciseParam("?oefening=0", 13)).toBeNull();
    expect(parseExerciseParam("?oefening=14", 13)).toBeNull();
    expect(parseExerciseParam("?oefening=abc", 13)).toBeNull();
    expect(parseExerciseParam("", 13)).toBeNull();
  });
});
