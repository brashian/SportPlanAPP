import { expect, test } from "@playwright/test";
import { COACH, seed } from "./seed.mjs";
import { coachHome, login } from "./helpers";

test.beforeEach(async ({ page }) => {
  await seed();
  await login(page, COACH, coachHome);
});

test("el coach crea, edita y borra ejercicios, y vuelve al original", async ({ page }) => {
  await page.goto("/glosario");
  await page.getByRole("button", { name: "Nuevo ejercicio" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Bloqueo en salto");
  await page.getByRole("button", { name: "Agregar variante" }).click();
  await page.getByLabel("Nombre de la variante").fill("Bloqueo a una mano");
  await page.getByLabel("Link del video de la variante").fill("https://youtu.be/abcdefghijk");
  await page.getByRole("button", { name: "Guardar ejercicio" }).click();
  await expect(page.getByText("Ejercicio guardado.")).toBeVisible();

  // Sigue ahí después de recargar: quedó guardado en la base
  await page.reload();
  await page.getByLabel("Buscar ejercicio").fill("bloqueo");
  await expect(page.getByRole("heading", { name: "Bloqueo en salto" })).toBeVisible();
  await expect(page.getByText("Bloqueo a una mano")).toBeVisible();
  await page.getByRole("button", { name: "Eliminar Bloqueo en salto" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByRole("heading", { name: "Bloqueo en salto" })).toBeHidden();

  await page.getByLabel("Buscar ejercicio").fill("dead bug");
  await page.getByRole("button", { name: "Editar Dead bug" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Dead bug lento");
  await page.getByRole("button", { name: "Guardar ejercicio" }).click();
  await expect(page.getByText("Tu copia")).toBeVisible();
  await page.getByRole("button", { name: "Volver al original de Dead bug lento" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByRole("heading", { name: "Dead bug", exact: true })).toBeVisible();
});

test("elige una variante del glosario para la sesión de un atleta", async ({ page }) => {
  await coachHome(page).click();
  await page.getByRole("button", { name: "Ver Calendario" }).click();
  await page.getByRole("button", { name: /Semana 3/ }).first().click();
  await page.getByRole("button", { name: "Cargar Sesión" }).first().click();
  await page.getByPlaceholder("Ej: Empuje y Tríceps").fill("Piernas");

  await page.getByRole("button", { name: "Elegir del glosario" }).click();
  await page.getByLabel("Buscar ejercicio").fill("goblet");
  await page.getByLabel("Buscar ejercicio").press("Enter"); // no guarda la sesión
  await page.getByRole("button", { name: "Agregar Sentadilla goblet" }).click();
  await expect(page.getByText("1 agregado")).toBeVisible();
  // Escape cierra el glosario pero no el editor de atrás
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Elegir del glosario" })).toBeHidden();

  await expect(page.getByLabel("Nombre del ejercicio").last()).toHaveValue("Sentadilla goblet");
  await expect(page.getByLabel("Link del video demostrativo").last()).toHaveValue(/youtube\.com\/watch\?v=/);
  await expect(page.getByRole("textbox", { name: "Cantidad de series" }).last()).toHaveValue("");
  await expect(page.getByLabel("Repeticiones").last()).toHaveValue("");
  await page.getByRole("button", { name: "Guardar Sesión" }).click();
  await expect(page.getByText("Entrenamiento guardado.")).toBeVisible();
});

test("elige del glosario en una plantilla y en una rutina mensual", async ({ page }) => {
  await page.goto("/library");
  await page.getByRole("button", { name: "Nueva Plantilla" }).click();
  await page.getByRole("button", { name: "Elegir del glosario" }).click();
  await page.getByRole("button", { name: "Agregar Hip thrust", exact: true }).click();
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByLabel("Nombre del ejercicio")).toHaveValue("Hip thrust");

  await page.goto("/athletes/ath1");
  await page.getByRole("button", { name: "Crear Rutina Nueva" }).click();
  await page.getByRole("button", { name: "Elegir del glosario" }).click();
  await page.getByRole("button", { name: "Agregar Bird dog", exact: true }).click();
  await page.getByRole("button", { name: "Agregar Slam", exact: true }).click();
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByLabel("Nombre del ejercicio")).toHaveCount(2);
});
