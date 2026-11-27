import { expect, test } from "@playwright/test";
import { COACH, seed } from "./seed.mjs";
import { coachHome, login, visibleText } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => { await seed(); });

test.beforeEach(async ({ page }) => {
  await login(page, COACH, coachHome);
  await coachHome(page).click();
  await expect(page).toHaveURL(/\/athletes\/ath1/);
});

test("el coach abre al atleta y recorre sus pestañas", async ({ page }) => {
  await page.getByRole("tab", { name: "Rendimiento" }).click();
  await expect(visibleText(page, "Cumplimiento")).toBeVisible();
  await expect(visibleText(page, "Sentadilla")).toBeVisible();
  // "Todo" carga el historial completo
  await page.getByRole("radio", { name: "Todo" }).click();
  await expect(visibleText(page, "Sentadilla")).toBeVisible();

  await page.getByRole("tab", { name: "Testeos" }).click();
  await expect(page).toHaveURL(/tab=testeos/);
  await page.getByRole("tab", { name: "Perfil" }).click();
  await expect(page).toHaveURL(/tab=perfil/);
  await page.getByRole("tab", { name: "Planificación" }).click();
  await expect(page.getByRole("button", { name: "Ver Calendario" })).toBeVisible();
});

test("pestañas y período se manejan con el teclado", async ({ page }) => {
  const planning = page.getByRole("tab", { name: "Planificación" });
  await planning.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Rendimiento" })).toBeFocused();
  await expect(page).toHaveURL(/tab=rendimiento/);
  await page.keyboard.press("End");
  await expect(page.getByRole("tab", { name: "Perfil" })).toBeFocused();
  await page.keyboard.press("ArrowRight"); // da la vuelta
  await expect(planning).toBeFocused();
  // Solo la pestaña activa entra en el orden de Tab
  await expect(page.getByRole("tab", { name: "Rendimiento" })).toHaveAttribute("tabindex", "-1");

  await page.getByRole("tab", { name: "Rendimiento" }).click();
  const fourWeeks = page.getByRole("radio", { name: "4 semanas" });
  await fourWeeks.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "12 semanas" })).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(fourWeeks).toHaveAttribute("aria-checked", "true");
  await expect(fourWeeks).toBeFocused();
});

test("el coach crea, edita y borra una rutina del historial del atleta", async ({ page }) => {
  await page.getByRole("button", { name: "Crear Rutina Nueva" }).click();
  await page.getByPlaceholder("Ej: Fuerza Hipertrofia - Mes 1").fill("Mes de prueba");
  await page.getByRole("button", { name: "Añadir Ejercicio" }).click();
  await page.getByPlaceholder("Press Banco").first().fill("Remo");
  await page.getByRole("button", { name: "Guardar Rutina" }).click();
  await expect(page.getByText("¡Rutina guardada!")).toBeVisible();
  await page.getByRole("button", { name: "Cerrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Mes de prueba" })).toBeVisible();

  // La tarjeta: el div más chico que tiene el título y el botón Editar
  const card = page.locator("div")
    .filter({ has: page.getByRole("heading", { name: "Mes de prueba" }) })
    .filter({ has: page.getByRole("button", { name: "Editar" }) })
    .last();
  await card.getByRole("button", { name: "Editar" }).click();
  await page.getByPlaceholder("Ej: Fuerza Hipertrofia - Mes 1").fill("Mes editado");
  await page.getByRole("button", { name: "Actualizar Rutina" }).click();
  await expect(page.getByRole("heading", { name: "Mes editado" })).toBeVisible();

  await page.getByRole("button", { name: "Eliminar rutina Mes editado" }).click();
  await page.getByRole("button", { name: "Sí, borrar" }).click();
  await expect(page.getByText("Rutina eliminada.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mes editado" })).toBeHidden();
});

test("el coach carga una sesión y la app le corrige el nombre del ejercicio", async ({ page }) => {
  await page.getByRole("button", { name: "Ver Calendario" }).click();
  // El mesociclo empieza 2 semanas antes de hoy: la semana de hoy es la 3
  await page.getByRole("button", { name: /Semana 3/ }).first().click();
  await page.getByRole("button", { name: "Cargar Sesión" }).first().click();

  await page.getByPlaceholder("Ej: Empuje y Tríceps").fill("Tirón");
  await page.getByRole("button", { name: "Agregar Ejercicio" }).click();
  // Con sugerencias (datalist) el campo es un combobox
  const name = page.getByLabel("Nombre del ejercicio").last();
  await name.fill("Sentadila");
  await name.press("Tab");
  await page.getByRole("button", { name: /Quisiste decir Sentadilla/ }).click();
  await expect(name).toHaveValue("Sentadilla");

  // Al cargar las series se abre el detalle serie a serie
  await page.getByRole("textbox", { name: "Cantidad de series" }).last().fill("3");
  await expect(page.getByText("3 series", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Guardar Sesión" }).click();
  await expect(page.getByText("Entrenamiento guardado.")).toBeVisible();
});
