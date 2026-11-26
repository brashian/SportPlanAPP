// Pruebas del formulario de perfil del atleta. Uso: npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { athleteToForm, formToAthleteInput } from "../src/components/coach/athlete-detail/athleteForm.ts";

const base = { id: "a1", coachId: "c1", email: "a@b.com", sport: "Vóley", macrocycles: [] };

test("atleta viejo con solo 'name': se separa por el primer espacio", () => {
  const form = athleteToForm({ ...base, firstName: "", lastName: "", name: "Juan Pablo Pérez" });
  assert.equal(form.firstName, "Juan");
  assert.equal(form.lastName, "Pablo Pérez");
});

test("atleta con nombre y apellido: se respetan", () => {
  const form = athleteToForm({ ...base, firstName: "Ana", lastName: "Gómez", name: "Otra Cosa" });
  assert.deepEqual([form.firstName, form.lastName], ["Ana", "Gómez"]);
});

test("altura y peso: coma decimal, vacíos e inválidos", () => {
  const form = athleteToForm({ ...base, firstName: "A", lastName: "B" });
  assert.equal(formToAthleteInput({ ...form, weightKg: "72,5" }).weightKg, 72.5);
  assert.equal(formToAthleteInput({ ...form, heightCm: "" }).heightCm, null);
  assert.equal(formToAthleteInput({ ...form, heightCm: "abc" }).heightCm, null);
});

test("ida y vuelta conserva la ficha", () => {
  const athlete = {
    ...base, firstName: "Ana", lastName: "Gómez", dni: "30111222", birthDate: "2001-05-04",
    heightCm: 178, weightKg: 70, dominantHand: "Derecha", dominantFoot: null, position: "Armadora",
  };
  const input = formToAthleteInput(athleteToForm(athlete));
  assert.equal(input.dni, "30111222");
  assert.equal(input.heightCm, 178);
  assert.equal(input.dominantHand, "Derecha");
  assert.equal(input.dominantFoot, null);
});
