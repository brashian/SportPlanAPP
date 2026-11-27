import { defineConfig, devices } from "@playwright/test";

// Tests end-to-end: levantan los emuladores de Firebase (auth + firestore) y
// Vite apuntando a ellos. Nunca tocan la base real. Uso: npm run test:e2e
const PORT = 5174;

export default defineConfig({
  testDir: "./e2e",
  // Todos comparten los emuladores: de a uno y en orden
  workers: 1,
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "es-AR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true } },
  ],
  webServer: [
    {
      command: "firebase emulators:start --only firestore,auth --project demo-sportplan",
      // Auth arranca después de Firestore: se espera a ese (el seed además espera a los dos)
      url: "http://127.0.0.1:9099",
      reuseExistingServer: true,
      timeout: 120_000,
    },
    {
      // --mode e2e carga .env.e2e (VITE_USE_EMULATORS=true)
      command: `vite --mode e2e --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
