// Pruebas del detalle por serie. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { applySetCount, summarizeValues, updateSet } from "../src/components/shared/exercise/exerciseSets.ts";

function pyramid() {
  let ex = applySetCount({ id: "e", name: "Sentadilla", reps: "10", weight: "60" }, "4");
  const ids = ex.setsDetail.map((s) => s.id);
  ex = updateSet(ex, ids[0], { type: "aproximacion", reps: "12", weight: "20" });
  ex = updateSet(ex, ids[1], { reps: "10", weight: "60" });
  ex = updateSet(ex, ids[2], { reps: "8", weight: "70" });
  ex = updateSet(ex, ids[3], { reps: "6", weight: "80" });
  return ex;
}

test("pirámide: reps y carga en el orden de las series (no se invierten)", () => {
  const ex = pyramid();
  assert.equal(ex.reps, "10/8/6");
  assert.equal(ex.weight, "60/70/80");
  assert.equal(ex.sets, "4"); // el campo Series sigue contando todas (controla el detalle)
});

test("series iguales: un solo valor", () => {
  const ex = applySetCount({ id: "e", name: "Press", reps: "8", weight: "60" }, "3");
  assert.equal(ex.reps, "8");
  assert.equal(ex.weight, "60");
});

test("solo cambia el peso", () => {
  let ex = applySetCount({ id: "e", name: "Press", reps: "8", weight: "60" }, "2");
  ex = updateSet(ex, ex.setsDetail[1].id, { weight: "70" });
  assert.equal(ex.reps, "8");
  assert.equal(ex.weight, "60/70");
});

test("valores de texto y vacíos", () => {
  assert.equal(summarizeValues(["RIR 2", "RIR 2"]), "RIR 2");
  assert.equal(summarizeValues(["AMRAP", "8"]), "AMRAP/8");
  assert.equal(summarizeValues(["", "60"]), "-/60");
  assert.equal(summarizeValues(["", ""]), "");
  assert.equal(summarizeValues(["8-10"]), "8-10");
});

test("sin series efectivas: resume las de aproximación", () => {
  let ex = applySetCount({ id: "e", name: "Movilidad", reps: "10", weight: "" }, "2");
  for (const s of ex.setsDetail) ex = updateSet(ex, s.id, { type: "aproximacion" });
  assert.equal(ex.reps, "10");
});
