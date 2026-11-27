// Pruebas del panel "Requiere atención". Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { athleteAttention, attentionWindow, needsAttention } from "../src/utils/attention.ts";

const w = attentionWindow("2026-11-26"); // jueves
const fb = (exercises) => ({ date: "2026-11-25", exercises });
const ex = (feel, plannedWeight = "", weightUsed = "") => ({ exerciseId: "e", name: "X", feel, plannedWeight, weightUsed });

test("ventana: la semana que viene (lunes a domingo)", () => {
  assert.equal(w.nextWeekStart, "2026-11-30");
  assert.equal(w.nextWeekEnd, "2026-12-06");
  assert.equal(attentionWindow("2026-11-29").nextWeekStart, "2026-11-30"); // domingo → mañana
});

test("semana que viene sin sesiones", () => {
  assert.equal(athleteAttention(["2026-11-24"], [], w).nextWeekEmpty, true);
  assert.equal(athleteAttention(["2026-12-03"], [], w).nextWeekEmpty, false);
});

test("pesos nuevos y 'Pesado' salen del feedback sin ver", () => {
  const a = athleteAttention(["2026-12-01"], [fb([ex("Pesado", "100", "105"), ex("Pesado"), ex("Justo", "60", "60")])], w);
  assert.deepEqual([a.unseenFeedback, a.newWeights, a.heavy], [1, 1, 2]);
  assert.equal(needsAttention(a), true);
});

test("todo en orden: no requiere atención", () => {
  const a = athleteAttention(["2026-11-24", "2026-12-01"], [], w);
  assert.equal(needsAttention(a), false);
  // Un solo "Pesado" no alcanza
  assert.equal(needsAttention({ ...a, heavy: 1 }), false);
});
