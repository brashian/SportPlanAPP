// Pruebas de las sugerencias de nombres de ejercicios. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { collectExerciseNames, editDistance, similarExerciseName } from "../src/components/shared/exercise/exerciseNames.ts";

test("junta sin repetir, los más usados primero y después la lista base", () => {
  const names = collectExerciseNames(
    [[{ name: "Remo" }, { name: "Sentadilla" }], [{ name: "sentadilla " }, { name: "" }], undefined],
    ["Sentadilla", "Plancha"],
  );
  assert.deepEqual(names, ["Sentadilla", "Remo", "Plancha"]);
});

test("distancia entre palabras", () => {
  assert.equal(editDistance("sentadila", "sentadilla"), 1);
  assert.equal(editDistance("remo", "remo"), 0);
  assert.equal(editDistance("press", "prensa"), 2);
});

test("¿Quisiste decir...? solo con nombres muy parecidos", () => {
  const known = ["Sentadilla", "Press banca", "Remo", "Prensa"];
  assert.equal(similarExerciseName("Sentadila", known), "Sentadilla");
  assert.equal(similarExerciseName("press vanca", known), "Press banca");
  assert.equal(similarExerciseName("SENTADÍLLA", known), null); // es el mismo
  assert.equal(similarExerciseName("Sentadilla búlgara", known), null); // es otro ejercicio
  assert.equal(similarExerciseName("Remos", known), "Remo");
  assert.equal(similarExerciseName("Remo alto", known), null); // es otro ejercicio
  assert.equal(similarExerciseName("Rem", known), null); // muy corto: no se sugiere
  assert.equal(similarExerciseName("Pressa", known), "Prensa");
});
