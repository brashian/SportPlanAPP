// Pruebas de los testeos físicos. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { estimate1RM, groupTests, normalizeTestName, testScore, usedTestNames } from "../src/utils/athleteTests.ts";

const t = (over) => ({
  id: Math.random().toString(36).slice(2), athleteId: "a", coachId: "c", kind: "fuerza",
  exercise: "Sentadilla", reps: 1, weightKg: 100, valueCm: null, notes: "",
  createdAt: "2026-01-01T00:00:00Z", updatedAt: "", date: "2026-01-01", ...over,
});

test("1RM estimado (Epley)", () => {
  assert.equal(estimate1RM(100, 1), 100);
  assert.equal(estimate1RM(120, 3), 132);
  assert.equal(estimate1RM(100, 5), 116.7);
});

test("puntaje: fuerza usa 1RM estimado, salto usa cm", () => {
  assert.equal(testScore(t({ reps: 3, weightKg: 120 })), 132);
  assert.equal(testScore(t({ kind: "salto", valueCm: 42.5, weightKg: null, reps: null })), 42.5);
  assert.equal(testScore(t({ weightKg: null })), null);
});

test("nombres equivalentes se agrupan", () => {
  assert.equal(normalizeTestName("  Sentadílla   Trasera "), "sentadilla trasera");
  const groups = groupTests([t({ exercise: "sentadilla" }), t({ exercise: "Sentadilla ", date: "2026-03-01" })]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].points.length, 2);
});

test("último, anterior, diferencia y mejor", () => {
  const groups = groupTests([
    t({ date: "2026-01-10", reps: 1, weightKg: 100 }),
    t({ date: "2026-03-10", reps: 3, weightKg: 100 }), // 110
    t({ date: "2026-02-10", reps: 1, weightKg: 115 }),
  ]);
  const g = groups[0];
  assert.equal(g.latest.date, "2026-03-10");
  assert.equal(g.previous.date, "2026-02-10");
  assert.equal(g.delta, -5);
  assert.equal(g.best.score, 115);
});

test("fuerza y salto con el mismo nombre van separados; más reciente primero", () => {
  const groups = groupTests([
    t({ exercise: "CMJ", kind: "salto", valueCm: 40, date: "2026-01-01" }),
    t({ exercise: "Press banca", date: "2026-05-01" }),
    t({ exercise: "CMJ", date: "2026-02-01" }),
  ]);
  assert.deepEqual(groups.map((g) => g.key), ["fuerza:press banca", "fuerza:cmj", "salto:cmj"]);
});

test("nombres usados por tipo, sin repetir", () => {
  const names = usedTestNames([t({ exercise: "Sentadilla" }), t({ exercise: "sentadilla" }), t({ kind: "salto", exercise: "CMJ" })], "fuerza");
  assert.equal(names.length, 1);
});
