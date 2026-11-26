// Pruebas del progreso por serie. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { findNextOpenExercise, findNextSet, toggleExerciseDone, toggleSetDone } from "../src/components/athlete/routine/routineProgress.ts";

const ex1 = { id: "e1", name: "Sentadilla", reps: "", weight: "", setsDetail: [
  { id: "s1", type: "aproximacion", reps: "12", weight: "20", restSeconds: 60 },
  { id: "s2", type: "efectiva", reps: "8", weight: "70", restSeconds: 120 },
] };
const ex2 = { id: "e2", name: "Press", reps: "10", weight: "50" }; // sin detalle
const ex3 = { id: "e3", name: "Remo", reps: "", weight: "", setsDetail: [
  { id: "r1", type: "efectiva", reps: "10", weight: "40", restSeconds: 90 },
] };
const labels = (ex) => (ex.setsDetail ?? []).map((s, i) => `S${i + 1}`);
const empty = { exercises: [], sets: [] };

test("tildar todas las series completa el ejercicio", () => {
  let p = toggleSetDone(empty, ex1, "s1");
  assert.deepEqual(p.exercises, []);
  p = toggleSetDone(p, ex1, "s2");
  assert.deepEqual(p.exercises, ["e1"]);
});

test("destildar una serie descompleta el ejercicio", () => {
  let p = toggleExerciseDone(empty, ex1);
  assert.deepEqual(p.sets.sort(), ["s1", "s2"]);
  p = toggleSetDone(p, ex1, "s2");
  assert.deepEqual(p.exercises, []);
  assert.deepEqual(p.sets, ["s1"]);
});

test("el tilde del ejercicio marca y desmarca todas sus series", () => {
  let p = toggleSetDone(empty, ex1, "s1");
  p = toggleExerciseDone(p, ex1);
  assert.deepEqual(p.sets.sort(), ["s1", "s2"]);
  p = toggleExerciseDone(p, ex1);
  assert.deepEqual(p, { exercises: [], sets: [] });
});

test("ejercicio sin detalle: se completa con su tilde", () => {
  const p = toggleExerciseDone(empty, ex2);
  assert.deepEqual(p, { exercises: ["e2"], sets: [] });
});

test("próxima serie: misma ejercicio y después los siguientes", () => {
  let p = toggleSetDone(empty, ex1, "s1");
  assert.equal(findNextSet([ex1, ex2, ex3], p, "e1", labels)?.label, "S2");
  p = toggleSetDone(p, ex1, "s2");
  const next = findNextSet([ex1, ex2, ex3], p, "e1", labels);
  assert.equal(next?.exerciseId, "e3"); // salta el ejercicio sin detalle
  assert.equal(next?.reps, "10");
});

test("próximo ejercicio a desplegar", () => {
  const p = toggleExerciseDone(empty, ex2);
  assert.equal(findNextOpenExercise([ex1, ex2, ex3], p, "e1"), "e3");
  assert.equal(findNextOpenExercise([ex1, ex2, ex3], p, "e3"), null);
});
