import { expect, type Locator, type Page } from "@playwright/test";

// Inicia sesión y espera a que aparezca la pantalla de entrada (`ready`)
export async function login(page: Page, account: { email: string; password: string }, ready: (page: Page) => Locator) {
  await page.goto("/");
  await page.getByPlaceholder("tu@email.com").fill(account.email);
  await page.getByPlaceholder("••••••••").fill(account.password);
  await page.getByRole("button", { name: "Ingresar a la Plataforma" }).click();
  await expect(ready(page)).toBeVisible();
}

export const coachHome = (page: Page) => page.getByRole("button", { name: "Ver perfil de Juan Prueba" });
export const athleteHome = (page: Page) => page.getByRole("button", { name: "Iniciar Sesión" });

// Texto visible (las tablas de escritorio y las tarjetas de celular conviven en el DOM)
export const visibleText = (page: Page, text: string) => page.getByText(text).filter({ visible: true }).first();
