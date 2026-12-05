import { describe, expect, it } from "vitest";

import { simulate } from "./engine";
import { LEARN_EXERCISES } from "./learnExercises";

// Oefeningen die voortbouwen op de vorige: hun startmodel moet meteen draaien.
// (Bij de andere moet de leerling eerst zelf startwaarden toevoegen.)
const START_DRAAIT = [1, 2, 3, 4, 5, 7, 8, 10];

describe("leeroefeningen", () => {
  LEARN_EXERCISES.forEach((ex, i) => {
    it(`${i + 1} ${ex.title}: oplossing draait zonder fout`, () => {
      expect(simulate(ex.solSv, ex.solModel.split("\n"), ex.solIter).error).toBeFalsy();
    });
    if (START_DRAAIT.includes(i + 1)) {
      it(`${i + 1} ${ex.title}: startmodel draait zonder fout`, () => {
        expect(simulate(ex.startSv, ex.startModel.split("\n"), ex.startIter).error).toBeFalsy();
      });
    }
  });
});
