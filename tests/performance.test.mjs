// Pruebas de cumplimiento y esfuerzo por período. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, adherence, effort, periodFor } from "../src/utils/performance.ts";

test("sumar y restar días cruza meses y años", () => {
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2025-12-31", 1), "2026-01-01");
});

test("período de 4 semanas y el anterior del mismo largo", () => {
  const p = periodFor("2026-03-28", 4);
  assert.equal(p.start, "2026-03-01");
  assert.equal(p.prevEnd, "2026-02-28");
  assert.equal(p.prevStart, "2026-02-01");
  assert.equal(periodFor("2026-03-28", null).start, null);
});

test("cumplimiento solo dentro del período", () => {
  const planned = ["2026-02-20", "2026-03-02", "2026-03-04", "2026-03-06", "2026-03-30"];
  const done = new Set(["2026-02-20", "2026-03-02", "2026-03-06"]);
  assert.deepEqual(adherence(planned, done, "2026-03-01", "2026-03-28"), { planned: 3, done: 2, pct: 67 });
  assert.deepEqual(adherence([], done, null, "2026-03-28"), { planned: 0, done: 0, pct: null });
});

test("promedios de RPE y fatiga ignoran los vacíos", () => {
  const f = (date, rpe, fatigue) => ({ date, rpe, fatigue });
  const e = effort([f("2026-03-02", 8, 4), f("2026-03-04", 7, null), f("2026-03-05", null, null), f("2026-01-01", 2, 1)], "2026-03-01", "2026-03-28");
  assert.deepEqual(e, { rpe: 7.5, fatigue: 4, count: 3 });
});
