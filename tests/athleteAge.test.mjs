// Pruebas de la edad del atleta. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { athleteAge } from "../src/types/models.ts";

const today = new Date(2026, 10, 26); // 26/11/2026

test("cumple años más adelante en el año", () => {
  assert.equal(athleteAge("2000-12-01", today), 25);
});

test("ya cumplió este año (incluido hoy)", () => {
  assert.equal(athleteAge("2000-11-26", today), 26);
  assert.equal(athleteAge("2000-03-10", today), 26);
});

test("sin fecha o con fecha inválida no hay edad", () => {
  assert.equal(athleteAge(undefined, today), null);
  assert.equal(athleteAge("", today), null);
  assert.equal(athleteAge("10/03/2000", today), null);
  assert.equal(athleteAge("2030-01-01", today), null);
});
