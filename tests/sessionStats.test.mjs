// Pruebas del resumen de fin de sesión. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { computeSessionStats } from "../src/components/athlete/routine/sessionStats.ts";

const ex1 = { id: "e1", name: "Sentadilla", reps: "", weight: "", setsDetail: [
  { id: "s1", type: "aproximacion", reps: "12", weight: "20", restSeconds: 60 },
  { id: "s2", type: "efectiva", reps: "8", weight: "70", restSeconds: 120 },
  { id: "s3", type: "efectiva", reps: "8", weight: "RIR 2", restSeconds: 120 },
] };
const ex2 = { id: "e2", name: "Press", reps: "10", weight: "50" }; // sin detalle

test("cuenta ejercicios hechos y series efectivas tildadas", () => {
  const stats = computeSessionStats([ex1, ex2], { exercises: ["e2"], sets: ["s1", "s2"] });
  assert.deepEqual(stats, { exercisesDone: 1, totalExercises: 2, effectiveDone: 1, effectiveTotal: 2 });
});

test("un ejercicio completo cuenta todas sus series efectivas", () => {
  const stats = computeSessionStats([ex1], { exercises: ["e1"], sets: [] });
  assert.equal(stats.effectiveDone, 2);
});

test("sin detalle por serie no hay series efectivas", () => {
  const stats = computeSessionStats([ex2], { exercises: ["e2"], sets: [] });
  assert.deepEqual(stats, { exercisesDone: 1, totalExercises: 1, effectiveDone: 0, effectiveTotal: 0 });
});

test("ignora ids que ya no están en la rutina", () => {
  const stats = computeSessionStats([ex2], { exercises: ["e2", "viejo"], sets: ["x"] });
  assert.equal(stats.exercisesDone, 1);
});
