// Navegación con flechas en pestañas y radio buttons. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { rovingIndex } from "../src/utils/rovingFocus.ts";

test("las flechas avanzan y retroceden dando la vuelta", () => {
  assert.equal(rovingIndex("ArrowRight", 0, 4), 1);
  assert.equal(rovingIndex("ArrowRight", 3, 4), 0);
  assert.equal(rovingIndex("ArrowLeft", 0, 4), 3);
  assert.equal(rovingIndex("ArrowDown", 1, 3), 2);
  assert.equal(rovingIndex("ArrowUp", 0, 3), 2);
});

test("Inicio y Fin van a los extremos; otras teclas no hacen nada", () => {
  assert.equal(rovingIndex("Home", 2, 4), 0);
  assert.equal(rovingIndex("End", 0, 4), 3);
  assert.equal(rovingIndex("Enter", 1, 4), null);
  assert.equal(rovingIndex("ArrowRight", 0, 0), null);
});
