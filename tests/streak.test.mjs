// Pruebas de la racha. Uso: npm run test:streak
import assert from "node:assert/strict";
import { test } from "node:test";
import { computeStreak, weekBounds } from "../src/utils/streak.ts";

const run = (planned, done, today = "2026-11-26", week = ["2026-11-23", "2026-11-29"]) =>
  computeStreak(planned, new Set(done), today, week[0], week[1]);

test("cuenta sesiones cumplidas seguidas y el descanso no corta", () => {
  // Lun, Mié, Vie, Lun, Mié(hoy): todas cumplidas
  const r = run(["2026-11-16", "2026-11-18", "2026-11-20", "2026-11-23", "2026-11-26"],
    ["2026-11-16", "2026-11-18", "2026-11-20", "2026-11-23", "2026-11-26"]);
  assert.equal(r.current, 5);
  assert.equal(r.best, 5);
  assert.equal(r.todayStatus, "done");
});

test("la sesión de hoy pendiente no corta la racha", () => {
  const r = run(["2026-11-20", "2026-11-23", "2026-11-26"], ["2026-11-20", "2026-11-23"]);
  assert.equal(r.current, 2);
  assert.equal(r.todayStatus, "pending");
});

test("una sesión pasada sin cumplir corta la racha, pero queda la mejor", () => {
  const r = run(["2026-11-10", "2026-11-12", "2026-11-14", "2026-11-17", "2026-11-20", "2026-11-23"],
    ["2026-11-10", "2026-11-12", "2026-11-14", "2026-11-20", "2026-11-23"]);
  assert.equal(r.current, 2); // se cortó el 17
  assert.equal(r.best, 3);
});

test("día de descanso hoy", () => {
  const r = run(["2026-11-23", "2026-11-25", "2026-11-27"], ["2026-11-23", "2026-11-25"]);
  assert.equal(r.todayStatus, "rest");
  assert.equal(r.current, 2);
  assert.equal(r.weekPlanned, 3);
  assert.equal(r.weekDone, 2);
});

test("sesiones futuras no cuentan; sin historial la racha es 0", () => {
  const r = run(["2026-11-28", "2026-11-30"], []);
  assert.equal(r.current, 0);
  assert.equal(r.best, 0);
  assert.equal(r.lastCompletedDate, null);
});

test("fechas repetidas y desordenadas", () => {
  const r = run(["2026-11-23", "2026-11-20", "2026-11-23"], ["2026-11-23", "2026-11-20"]);
  assert.equal(r.current, 2);
  assert.equal(r.lastCompletedDate, "2026-11-23");
});

test("weekBounds: lunes a domingo, incluso un domingo", () => {
  assert.deepEqual(weekBounds(new Date("2026-11-26T12:00:00")), { weekStart: "2026-11-23", weekEnd: "2026-11-29" });
  assert.deepEqual(weekBounds(new Date("2026-11-29T12:00:00")), { weekStart: "2026-11-23", weekEnd: "2026-11-29" });
});
