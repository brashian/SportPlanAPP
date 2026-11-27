// Datos de prueba para los tests end-to-end. Solo escribe en los emuladores
// locales (proyecto "demo-sportplan"), nunca en la base real.
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";

export const PROJECT_ID = "demo-sportplan";
const AUTH_URL = "http://127.0.0.1:9099";

// Cuentas de prueba (solo existen en el emulador)
export const COACH = { email: "coach@e2e.test", password: "e2e-coach-123", name: "Coach Prueba" };
export const ATHLETE = { email: "atleta@e2e.test", password: "e2e-atleta-123", firstName: "Juan", lastName: "Prueba" };

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };

// Espera a que el emulador responda (hasta 60 s)
async function waitFor(url) {
  for (let i = 0; i < 120; i += 1) {
    try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error(`El emulador no respondió: ${url}`);
}

async function resetEmulators() {
  await Promise.all([waitFor(AUTH_URL), waitFor("http://127.0.0.1:8085")]);
  await fetch(`${AUTH_URL}/emulator/v1/projects/${PROJECT_ID}/accounts`, { method: "DELETE" });
  await fetch(`http://127.0.0.1:8085/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, { method: "DELETE" });
}

async function createAccount(email, password) {
  const res = await fetch(`${AUTH_URL}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = await res.json();
  if (!body.localId) throw new Error(`No se pudo crear ${email}: ${JSON.stringify(body)}`);
  return body.localId;
}

const exercise = (id, name, weight) => ({
  id, name, sets: "2", reps: "10", weight,
  setsDetail: [
    { id: `${id}-1`, type: "efectiva", reps: "10", weight, restSeconds: null },
    { id: `${id}-2`, type: "efectiva", reps: "10", weight, restSeconds: null },
  ],
});

const block = (date, sessionType) => ({
  id: `b-${date}`, mesocycleId: "meso1", date, sessionType, intensity: 7, volume: "Medio",
  durationMinutes: 60, notesHtml: "", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  exercises: [exercise("ex1", "Sentadilla", "60"), exercise("ex2", "Press banca", "40")],
});

export async function seed() {
  await resetEmulators();
  const coachUid = await createAccount(COACH.email, COACH.password);
  await createAccount(ATHLETE.email, ATHLETE.password);

  const env = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { host: "127.0.0.1", port: 8085, rules: readFileSync("firestore.rules", "utf8") },
  });
  const today = plusDays(0);
  // Miércoles de la semana que viene: así el atleta no aparece como "sin sesiones la semana próxima"
  const day = new Date().getDay(); // 0 domingo
  const nextWednesday = plusDays((day === 0 ? 1 : 8 - day) + 2);
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", coachUid), { role: "coach", isApproved: true });
    await setDoc(doc(db, "coaches", coachUid), { id: coachUid, name: COACH.name, email: COACH.email, role: "coach", isApproved: true, athleteIds: [] });
    await setDoc(doc(db, "athletes", "ath1"), {
      id: "ath1", coachId: coachUid, email: ATHLETE.email, phone: "",
      firstName: ATHLETE.firstName, lastName: ATHLETE.lastName, name: `${ATHLETE.firstName} ${ATHLETE.lastName}`,
    });
    await setDoc(doc(db, "macrocycles", "macro1"), {
      id: "macro1", athleteId: "ath1", name: "Temporada", startDate: plusDays(-30), endDate: plusDays(60),
      createdAt: new Date().toISOString(),
      mesocycles: [{ id: "meso1", macrocycleId: "macro1", name: "Base", phase: "Preparación General", startDate: plusDays(-14), endDate: plusDays(30), order: 0 }],
    });
    await setDoc(doc(db, "mesocycleBlocks", "meso1"), {
      coachId: coachUid, athleteId: "ath1",
      blocks: { [today]: block(today, "Fuerza"), [nextWednesday]: block(nextWednesday, "Fuerza") },
    });
  });
  await env.cleanup();
  return { coachUid, today };
}
