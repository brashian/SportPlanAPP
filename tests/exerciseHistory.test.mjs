// Pruebas del historial por ejercicio y los récords. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildExerciseHistory } from "../src/utils/exerciseHistory.ts";

const block = (date, exercises, id = `b-${date}`) => ({
  id, mesocycleId: "m", date, sessionType: "Fuerza", intensity: 7, volume: "Medio", durationMinutes: 60,
  notesHtml: "", createdAt: "", updatedAt: "", exercises,
});
const squat = (id, sets) => ({ id, name: "Sentadilla", reps: "", weight: "", setsDetail: sets });
const set = (id, type, reps, weight) => ({ id, type, reps, weight, restSeconds: 90 });
const log = (date, exerciseIds, setIds = []) => ({
  id: `a_${date}`, athleteId: "a", coachId: "c", mesocycleId: "m", blockId: `b-${date}`, date,
  completedExerciseIds: exerciseIds, completedSetIds: setIds, totalExercises: 1, completed: true, completedAt: null, updatedAt: "",
});
const fb = (date, exerciseId, weightUsed, feel = null, plannedWeight = "") => ({
  id: `a_${date}`, athleteId: "a", coachId: "c", mesocycleId: "m", blockId: "", date, sessionType: "",
  rpe: 7, fatigue: 3, notes: "Buena sesión", completedExerciseIds: [], seenByCoach: false, createdAt: "", updatedAt: "",
  exercises: [{ exerciseId, name: "Sentadilla", plannedWeight, feel, weightUsed }],
});

test("récord con la serie efectiva tildada más pesada (no las aproximaciones)", () => {
  const blocks = [block("2026-03-02", [squat("e1", [set("s1", "aproximacion", "10", "200"), set("s2", "efectiva", "5", "100"), set("s3", "efectiva", "3", "110")])])];
  const [h] = buildExerciseHistory(blocks, { "2026-03-02": log("2026-03-02", [], ["s1", "s2"]) }, {}, "2026-03-10");
  assert.equal(h.record.kg, 100); // s3 sin tildar, s1 es aproximación
  assert.equal(h.record.reps, "5");
  assert.equal(h.sessions[0].setsDone, 1);
});

test("el peso informado en el feedback puede ser el récord", () => {
  const blocks = [block("2026-03-02", [squat("e1", [set("s2", "efectiva", "5", "100")])])];
  const [h] = buildExerciseHistory(blocks, { "2026-03-02": log("2026-03-02", ["e1"]) }, { "2026-03-02": fb("2026-03-02", "e1", "105 kg", "Pesado", "100") }, "2026-03-10");
  assert.equal(h.record.kg, 105);
  assert.equal(h.record.source, "feedback");
  assert.equal(h.feels.Pesado, 1);
  assert.equal(h.newWeights, 1);
  assert.equal(h.sessions[0].sessionNotes, "Buena sesión");
});

test("RIR y porcentajes no cuentan como kg; sesiones futuras no entran", () => {
  const blocks = [
    block("2026-03-02", [squat("e1", [set("s1", "efectiva", "8", "RIR 2")])]),
    block("2026-04-01", [squat("e2", [set("s9", "efectiva", "1", "200")])]),
  ];
  const [h] = buildExerciseHistory(blocks, { "2026-03-02": log("2026-03-02", ["e1"]), "2026-04-01": log("2026-04-01", ["e2"]) }, {}, "2026-03-10");
  assert.equal(h.planned, 1);
  assert.equal(h.record, null);
});

test("une por nombre normalizado y cuenta hechas sobre planificadas", () => {
  const blocks = [
    block("2026-03-02", [{ id: "a", name: "sentadilla", sets: "3", reps: "8", weight: "90" }]),
    block("2026-03-05", [{ id: "b", name: "Sentadilla ", sets: "3", reps: "8", weight: "95" }]),
  ];
  const [h] = buildExerciseHistory(blocks, { "2026-03-02": log("2026-03-02", ["a"]) }, {}, "2026-03-10");
  assert.equal(h.planned, 2);
  assert.equal(h.done, 1);
  assert.equal(h.record.kg, 90); // el de 95 no se hizo
  assert.deepEqual(h.last, { kg: 90, date: "2026-03-02" });
});

test("estadísticas dentro del período; fuera del período no aparece", async () => {
  const { statsInPeriod } = await import("../src/utils/exerciseHistory.ts");
  const blocks = [
    block("2026-01-05", [{ id: "a", name: "Remo", sets: "3", reps: "10", weight: "50" }]),
    block("2026-03-02", [{ id: "b", name: "Remo", sets: "3", reps: "10", weight: "55" }]),
    block("2026-03-04", [{ id: "c", name: "Remo", sets: "3", reps: "10", weight: "55" }]),
  ];
  const [h] = buildExerciseHistory(blocks, { "2026-01-05": log("2026-01-05", ["a"]), "2026-03-02": log("2026-03-02", ["b"]) }, {}, "2026-03-10");
  assert.deepEqual(statsInPeriod(h, "2026-03-01", "2026-03-10"), { planned: 2, done: 1, feels: { Liviano: 0, Justo: 0, Pesado: 0 }, newWeights: 0 });
  assert.equal(statsInPeriod(h, "2026-02-01", "2026-02-28"), null);
  assert.equal(statsInPeriod(h, null, "2026-03-10").planned, 3);
  assert.equal(h.record.kg, 55); // el récord sigue mirando todo
});
