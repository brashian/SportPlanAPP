import { expect, test } from "@playwright/test";
import { ATHLETE, COACH, seed } from "./seed.mjs";
import { athleteHome, coachHome, login } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => { await seed(); });

test("el atleta hace la sesión de hoy y le manda el feedback al coach", async ({ page }) => {
  await login(page, ATHLETE, athleteHome);
  await athleteHome(page).click();

  await page.getByRole("button", { name: "Marcar Sentadilla como completado" }).click();
  await page.getByRole("button", { name: "Marcar Press banca como completado" }).click();
  // Al completar todo aparece el resumen solo
  await expect(page.getByText("¡Sesión completada!")).toBeVisible();

  await page.getByRole("button", { name: "8", exact: true }).click();
  await page.getByRole("button", { name: "Cansado" }).click();
  await page.getByPlaceholder("Ej: me molestó la rodilla en la sentadilla").fill("Todo bien");
  await page.getByRole("button", { name: "Enviar a mi coach" }).click();
  await expect(page.getByRole("button", { name: "Enviado a tu coach" })).toBeVisible();
});

test("el coach ve el feedback en Requiere atención", async ({ page }) => {
  await login(page, COACH, coachHome);
  await expect(page.getByText("Requiere atención")).toBeVisible();
  await page.getByRole("button", { name: "1 feedback sin ver" }).click();
  await expect(page).toHaveURL(/\/athletes\/ath1/);
});
