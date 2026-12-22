// Pruebas de las reglas de Firestore contra el emulador.
// Uso: npm run test:rules  (levanta el emulador, corre esto y lo apaga)
import { readFileSync } from "node:fs";
import { after, before, beforeEach, describe, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where, writeBatch,
} from "firebase/firestore";

const COACH_A = "coachA";
const COACH_B = "coachB";
const ATHLETE_EMAIL = "atleta@demo.com";
const OTHER_EMAIL = "otro@demo.com";

let env;
const coachA = () => env.authenticatedContext(COACH_A, { email: "a@coach.com" }).firestore();
const coachB = () => env.authenticatedContext(COACH_B, { email: "b@coach.com" }).firestore();
const athlete = () => env.authenticatedContext("athleteUid", { email: ATHLETE_EMAIL }).firestore();
const stranger = () => env.authenticatedContext("strangerUid", { email: OTHER_EMAIL }).firestore();
const anon = () => env.unauthenticatedContext().firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-sportplan",
    firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8085 },
  });
});

after(async () => { await env.cleanup(); });

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "users", COACH_A), { role: "coach", isApproved: true });
    await setDoc(doc(db, "users", COACH_B), { role: "coach" });
    await setDoc(doc(db, "athletes", "a1"), { id: "a1", coachId: COACH_A, email: ATHLETE_EMAIL, name: "Atleta" });
    await setDoc(doc(db, "macrocycles", "m1"), { id: "m1", athleteId: "a1", mesocycles: [{ id: "meso1" }] });
    await setDoc(doc(db, "mesocycleBlocks", "meso1"), { coachId: COACH_A, athleteId: "a1", blocks: {} });
    await setDoc(doc(db, "mesocycleBlocks", "legacyMeso"), { blocks: {} });
    await setDoc(doc(db, "monthlyRoutines", "r1"), { athleteId: "a1", coachId: COACH_A, monthName: "Marzo", days: [] });
    await setDoc(doc(db, "routineTemplates", "t1"), { coachId: COACH_A, name: "Fuerza" });
    await setDoc(doc(db, "clubs", "c1"), { coachId: COACH_A, name: "Club", categories: [] });
    await setDoc(doc(db, "clubTrainings", "cat1_2026-03-02"), { coachId: COACH_A, teamId: "cat1" });
    await setDoc(doc(db, "sessionFeedback", "a1_2026-03-02"), {
      id: "a1_2026-03-02", athleteId: "a1", coachId: COACH_A, date: "2026-03-02", rpe: 7, seenByCoach: false,
    });
  });
});

const feedback = (overrides = {}) => ({
  id: "a1_2026-03-03", athleteId: "a1", coachId: COACH_A, mesocycleId: "meso1", blockId: "b1",
  date: "2026-03-03", sessionType: "Fuerza", rpe: 8, fatigue: 3, exercises: [], completedExerciseIds: [],
  notes: "", seenByCoach: false, createdAt: "x", updatedAt: "x", ...overrides,
});

describe("usuarios y coaches", () => {
  test("nadie puede escribir su rol en users", async () => {
    await assertFails(setDoc(doc(stranger(), "users", "strangerUid"), { role: "coach", isApproved: true }));
    await assertFails(updateDoc(doc(coachB(), "users", COACH_B), { isApproved: true }));
  });
  test("cada uno lee solo su users", async () => {
    await assertSucceeds(getDoc(doc(coachA(), "users", COACH_A)));
    await assertFails(getDoc(doc(coachB(), "users", COACH_A)));
  });
  test("registro de coach: solo pendiente y sin autoaprobarse", async () => {
    await assertSucceeds(setDoc(doc(stranger(), "coaches", "strangerUid"), { id: "strangerUid", role: "coach", isApproved: false }));
    await assertFails(setDoc(doc(stranger(), "coaches", "strangerUid"), { id: "strangerUid", role: "coach", isApproved: true }));
    await assertFails(updateDoc(doc(stranger(), "coaches", "strangerUid"), { isApproved: true }));
  });
  test("el login lee coaches/{uid} propio aunque no exista", async () => {
    await assertSucceeds(getDoc(doc(athlete(), "coaches", "athleteUid")));
  });
  test("sin sesión no se lee nada", async () => {
    await assertFails(getDoc(doc(anon(), "athletes", "a1")));
  });
});

describe("atletas", () => {
  test("el coach lista sus atletas y no los de otro", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "athletes"), where("coachId", "==", COACH_A))));
    await assertFails(getDocs(query(collection(coachB(), "athletes"), where("coachId", "==", COACH_A))));
    await assertFails(getDoc(doc(coachB(), "athletes", "a1")));
  });
  test("el atleta encuentra su ficha por email", async () => {
    await assertSucceeds(getDocs(query(collection(athlete(), "athletes"), where("email", "==", ATHLETE_EMAIL))));
    await assertFails(getDocs(query(collection(stranger(), "athletes"), where("email", "==", ATHLETE_EMAIL))));
  });
  test("solo un coach aprobado crea atletas a su nombre", async () => {
    await assertSucceeds(setDoc(doc(coachA(), "athletes", "a2"), { coachId: COACH_A, email: "x@y.com" }));
    await assertSucceeds(setDoc(doc(coachB(), "athletes", "b1"), { coachId: COACH_B, email: "x@y.com" })); // isApproved ausente = aprobado
    await assertFails(setDoc(doc(stranger(), "athletes", "s1"), { coachId: "strangerUid", email: ATHLETE_EMAIL }));
    await assertFails(setDoc(doc(coachB(), "athletes", "a3"), { coachId: COACH_A, email: "x@y.com" }));
  });
  test("otro coach no edita ni roba un atleta", async () => {
    await assertFails(updateDoc(doc(coachB(), "athletes", "a1"), { coachId: COACH_B }));
    await assertFails(updateDoc(doc(coachA(), "athletes", "a1"), { coachId: COACH_B }));
    await assertSucceeds(updateDoc(doc(coachA(), "athletes", "a1"), { name: "Nuevo" }));
  });
});

describe("macrociclos", () => {
  test("consulta por atleta: coach dueño y atleta sí, otro coach no", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "macrocycles"), where("athleteId", "==", "a1"))));
    await assertSucceeds(getDocs(query(collection(athlete(), "macrocycles"), where("athleteId", "==", "a1"))));
    await assertFails(getDocs(query(collection(coachB(), "macrocycles"), where("athleteId", "==", "a1"))));
  });
  test("consulta 'in' de la lista de atletas", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "macrocycles"), where("athleteId", "in", ["a1"]))));
  });
  test("crear y editar solo para el coach del atleta", async () => {
    await assertSucceeds(setDoc(doc(coachA(), "macrocycles", "m2"), { athleteId: "a1", mesocycles: [] }));
    await assertFails(setDoc(doc(coachB(), "macrocycles", "m3"), { athleteId: "a1", mesocycles: [] }));
    await assertFails(updateDoc(doc(athlete(), "macrocycles", "m1"), { name: "x" }));
  });
});

describe("bloques del mesociclo", () => {
  test("lectura: dueño y atleta sí, otro coach no; mesociclo sin bloques sí", async () => {
    await assertSucceeds(getDoc(doc(coachA(), "mesocycleBlocks", "meso1")));
    await assertSucceeds(getDoc(doc(athlete(), "mesocycleBlocks", "meso1")));
    await assertFails(getDoc(doc(coachB(), "mesocycleBlocks", "meso1")));
    await assertSucceeds(getDoc(doc(coachA(), "mesocycleBlocks", "noExiste")));
  });
  test("legacy (sin dueño): se lee y se migra", async () => {
    await assertSucceeds(getDoc(doc(coachB(), "mesocycleBlocks", "legacyMeso")));
    await assertSucceeds(setDoc(doc(coachA(), "mesocycleBlocks", "legacyMeso"), { coachId: COACH_A, athleteId: "a1" }, { merge: true }));
  });
  test("escritura: el dueño sí, otro coach no ni a nombre ajeno", async () => {
    await assertSucceeds(setDoc(doc(coachA(), "mesocycleBlocks", "meso1"), { coachId: COACH_A, athleteId: "a1", blocks: { d: {} } }, { merge: true }));
    await assertFails(setDoc(doc(coachB(), "mesocycleBlocks", "meso1"), { coachId: COACH_B, athleteId: "a1", blocks: {} }, { merge: true }));
    await assertFails(setDoc(doc(coachB(), "mesocycleBlocks", "nuevo"), { coachId: COACH_B, athleteId: "a1", blocks: {} }));
    await assertFails(setDoc(doc(athlete(), "mesocycleBlocks", "meso1"), { coachId: COACH_A, athleteId: "a1", blocks: {} }, { merge: true }));
  });
  test("borrado en lote del atleta completo (incluye mesociclo sin bloques)", async () => {
    const db = coachA();
    const batch = writeBatch(db);
    batch.delete(doc(db, "mesocycleBlocks", "meso1"));
    batch.delete(doc(db, "mesocycleBlocks", "noExiste"));
    batch.delete(doc(db, "macrocycles", "m1"));
    batch.delete(doc(db, "monthlyRoutines", "r1"));
    batch.delete(doc(db, "athletes", "a1"));
    await assertSucceeds(batch.commit());
  });
});

describe("plantillas, rutinas y clubes", () => {
  test("rutinas del atleta: consulta con coachId", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "monthlyRoutines"), where("athleteId", "==", "a1"), where("coachId", "==", COACH_A))));
    await assertFails(getDocs(query(collection(coachB(), "monthlyRoutines"), where("athleteId", "==", "a1"))));
  });
  test("plantillas y clubes: solo el dueño", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "routineTemplates"), where("coachId", "==", COACH_A))));
    await assertFails(getDoc(doc(coachB(), "routineTemplates", "t1")));
    await assertSucceeds(getDocs(query(collection(coachA(), "clubs"), where("coachId", "==", COACH_A))));
    await assertFails(deleteDoc(doc(coachB(), "clubs", "c1")));
  });
  test("glosario: cada coach ve y edita solo sus ejercicios", async () => {
    const exercise = (coachId, data = {}) => ({
      coachId, name: "Sentadilla", category: "Rodilla dominante", description: "", videoUrl: "", variants: [], ...data,
    });
    await assertSucceeds(setDoc(doc(coachA(), "exercises", "e1"), exercise(COACH_A)));
    await assertSucceeds(updateDoc(doc(coachA(), "exercises", "e1"), { name: "Sentadilla propia" }));
    await assertSucceeds(getDocs(query(collection(coachA(), "exercises"), where("coachId", "==", COACH_A))));
    await assertFails(getDocs(collection(coachA(), "exercises")));
    // Otro coach: ni leer, ni editar, ni pisar, ni borrar, ni crear a nombre ajeno
    await assertFails(getDoc(doc(coachB(), "exercises", "e1")));
    await assertFails(updateDoc(doc(coachB(), "exercises", "e1"), { name: "x" }));
    await assertFails(setDoc(doc(coachB(), "exercises", "e1"), exercise(COACH_B)));
    await assertFails(deleteDoc(doc(coachB(), "exercises", "e1")));
    await assertFails(setDoc(doc(coachB(), "exercises", "e2"), exercise(COACH_A)));
    // No se regala a otro coach ni se guarda sin nombre
    await assertFails(updateDoc(doc(coachA(), "exercises", "e1"), { coachId: COACH_B }));
    await assertFails(setDoc(doc(coachA(), "exercises", "e3"), exercise(COACH_A, { name: "" })));
    // El atleta no ve el glosario ni puede cargar ejercicios
    await assertFails(getDoc(doc(athlete(), "exercises", "e1")));
    await assertFails(setDoc(doc(athlete(), "exercises", "e4"), exercise("athleteUid")));
    await assertSucceeds(deleteDoc(doc(coachA(), "exercises", "e1")));
  });
  test("entrenamientos de club: consulta con coachId y día vacío", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "clubTrainings"), where("teamId", "==", "cat1"), where("coachId", "==", COACH_A))));
    await assertFails(getDocs(query(collection(coachB(), "clubTrainings"), where("teamId", "==", "cat1"))));
    await assertSucceeds(getDoc(doc(coachA(), "clubTrainings", "cat1_2026-03-09")));
    await assertSucceeds(setDoc(doc(coachA(), "clubTrainings", "cat1_2026-03-09"), { coachId: COACH_A, teamId: "cat1" }, { merge: true }));
    await assertFails(setDoc(doc(coachB(), "clubTrainings", "cat1_2026-03-02"), { coachId: COACH_B, teamId: "cat1" }, { merge: true }));
  });
});

describe("feedback del atleta", () => {
  test("el atleta crea y edita el suyo", async () => {
    await assertSucceeds(setDoc(doc(athlete(), "sessionFeedback", "a1_2026-03-03"), feedback()));
    await assertSucceeds(setDoc(doc(athlete(), "sessionFeedback", "a1_2026-03-02"), feedback({ id: "a1_2026-03-02", date: "2026-03-02", rpe: 9 })));
  });
  test("no puede mandarlo a otro coach ni hacerse pasar por otro atleta", async () => {
    await assertFails(setDoc(doc(athlete(), "sessionFeedback", "a1_2026-03-03"), feedback({ coachId: COACH_B })));
    await assertFails(setDoc(doc(stranger(), "sessionFeedback", "a1_2026-03-03"), feedback()));
    await assertFails(setDoc(doc(athlete(), "sessionFeedback", "otro_id"), feedback()));
  });
  test("el coach lee (con filtro coachId) y solo marca como visto", async () => {
    await assertSucceeds(getDocs(query(collection(coachA(), "sessionFeedback"), where("athleteId", "==", "a1"), where("coachId", "==", COACH_A))));
    await assertSucceeds(getDocs(query(collection(coachA(), "sessionFeedback"), where("coachId", "==", COACH_A), where("seenByCoach", "==", false))));
    await assertSucceeds(updateDoc(doc(coachA(), "sessionFeedback", "a1_2026-03-02"), { seenByCoach: true }));
    await assertFails(updateDoc(doc(coachA(), "sessionFeedback", "a1_2026-03-02"), { rpe: 1 }));
  });
  test("el atleta lista el suyo; otro coach no ve nada", async () => {
    await assertSucceeds(getDocs(query(collection(athlete(), "sessionFeedback"), where("athleteId", "==", "a1"))));
    await assertFails(getDocs(query(collection(coachB(), "sessionFeedback"), where("athleteId", "==", "a1"))));
  });
});

const sessionLog = (overrides = {}) => ({
  id: "a1_2026-03-03", athleteId: "a1", coachId: COACH_A, mesocycleId: "meso1", blockId: "b1", date: "2026-03-03",
  completedExerciseIds: ["e1"], totalExercises: 1, completed: true, completedAt: "x", updatedAt: "x", ...overrides,
});
const stats = (overrides = {}) => ({
  athleteId: "a1", coachId: COACH_A, currentStreak: 5, bestStreak: 8, lastCompletedDate: "2026-03-03",
  weekPlanned: 3, weekDone: 2, updatedAt: "x", ...overrides,
});

describe("progreso y racha", () => {
  test("el atleta guarda y lista su progreso", async () => {
    await assertSucceeds(setDoc(doc(athlete(), "sessionLogs", "a1_2026-03-03"), sessionLog()));
    await assertSucceeds(setDoc(doc(athlete(), "sessionLogs", "a1_2026-03-03"), sessionLog({ completed: false })));
    await assertSucceeds(getDocs(query(collection(athlete(), "sessionLogs"), where("athleteId", "==", "a1"))));
  });
  test("nadie escribe el progreso de otro ni a nombre de otro coach", async () => {
    await assertFails(setDoc(doc(stranger(), "sessionLogs", "a1_2026-03-03"), sessionLog()));
    await assertFails(setDoc(doc(athlete(), "sessionLogs", "a1_2026-03-03"), sessionLog({ coachId: COACH_B })));
    await assertFails(setDoc(doc(athlete(), "sessionLogs", "otro_id"), sessionLog()));
    await assertFails(setDoc(doc(coachA(), "sessionLogs", "a1_2026-03-03"), sessionLog()));
  });
  test("el atleta publica su racha; el coach la lee pero no la cambia", async () => {
    await assertSucceeds(setDoc(doc(athlete(), "athleteStats", "a1"), stats()));
    await assertSucceeds(getDoc(doc(coachA(), "athleteStats", "a1")));
    await assertSucceeds(getDocs(query(collection(coachA(), "athleteStats"), where("coachId", "==", COACH_A))));
    await assertFails(setDoc(doc(coachA(), "athleteStats", "a1"), stats({ currentStreak: 99 })));
  });
  test("otro coach no ve la racha; nadie la escribe por otro atleta", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "athleteStats", "a1"), stats()));
    await assertFails(getDoc(doc(coachB(), "athleteStats", "a1")));
    await assertFails(setDoc(doc(stranger(), "athleteStats", "a1"), stats()));
    await assertFails(setDoc(doc(athlete(), "athleteStats", "a1"), stats({ coachId: COACH_B })));
  });
  test("el coach lista el progreso reciente de sus atletas (panel Requiere atención)", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "sessionLogs", "a1_2026-03-03"), sessionLog()));
    await assertSucceeds(getDocs(query(collection(coachA(), "sessionLogs"), where("coachId", "==", COACH_A), where("date", ">=", "2026-03-01"))));
    await assertFails(getDocs(query(collection(coachB(), "sessionLogs"), where("coachId", "==", COACH_A), where("date", ">=", "2026-03-01"))));
  });
  test("racha que todavía no existe: el coach la consulta sin error", async () => {
    await assertSucceeds(getDoc(doc(coachA(), "athleteStats", "sinDatos")));
  });
  test("al eliminar al atleta, el coach dueño borra su progreso, racha y feedback", async () => {
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "sessionLogs", "a1_2026-03-03"), sessionLog());
      await setDoc(doc(ctx.firestore(), "athleteStats", "a1"), stats());
    });
    // Otro coach y el atleta no pueden
    for (const db of [coachB(), athlete(), stranger()]) {
      await assertFails(deleteDoc(doc(db, "sessionLogs", "a1_2026-03-03")));
      await assertFails(deleteDoc(doc(db, "athleteStats", "a1")));
      await assertFails(deleteDoc(doc(db, "sessionFeedback", "a1_2026-03-02")));
    }
    await assertSucceeds(getDocs(query(collection(coachA(), "sessionLogs"), where("athleteId", "==", "a1"), where("coachId", "==", COACH_A))));
    // Rendimiento: últimos 6 meses
    await assertSucceeds(getDocs(query(collection(coachA(), "sessionLogs"), where("athleteId", "==", "a1"), where("coachId", "==", COACH_A), where("date", ">=", "2026-01-01"))));
    const owner = coachA();
    const batch = writeBatch(owner);
    batch.delete(doc(owner, "sessionLogs", "a1_2026-03-03"));
    batch.delete(doc(owner, "athleteStats", "a1"));
    batch.delete(doc(owner, "sessionFeedback", "a1_2026-03-02"));
    await assertSucceeds(batch.commit());
  });
});

const athleteTest = (overrides = {}) => ({
  id: "t1", athleteId: "a1", coachId: COACH_A, date: "2026-03-10", kind: "fuerza", exercise: "Sentadilla",
  reps: 3, weightKg: 120, valueCm: null, notes: "", createdAt: "x", updatedAt: "x", ...overrides,
});

describe("testeos", () => {
  test("el coach dueño carga, edita, lista y borra testeos", async () => {
    await assertSucceeds(setDoc(doc(coachA(), "athleteTests", "t1"), athleteTest()));
    await assertSucceeds(updateDoc(doc(coachA(), "athleteTests", "t1"), { weightKg: 125 }));
    await assertSucceeds(getDocs(query(collection(coachA(), "athleteTests"), where("athleteId", "==", "a1"), where("coachId", "==", COACH_A))));
    await assertSucceeds(deleteDoc(doc(coachA(), "athleteTests", "t1")));
  });
  test("el atleta lista sus testeos pero no los escribe", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "athleteTests", "t1"), athleteTest()));
    await assertSucceeds(getDocs(query(collection(athlete(), "athleteTests"), where("athleteId", "==", "a1"))));
    await assertFails(setDoc(doc(athlete(), "athleteTests", "t2"), athleteTest({ id: "t2" })));
    await assertFails(updateDoc(doc(athlete(), "athleteTests", "t1"), { weightKg: 200 }));
    await assertFails(deleteDoc(doc(athlete(), "athleteTests", "t1")));
  });
  test("otro coach no ve ni toca testeos ajenos", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "athleteTests", "t1"), athleteTest()));
    await assertFails(getDoc(doc(coachB(), "athleteTests", "t1")));
    await assertFails(setDoc(doc(coachB(), "athleteTests", "t2"), athleteTest({ id: "t2", coachId: COACH_B })));
    await assertFails(deleteDoc(doc(coachB(), "athleteTests", "t1")));
  });
  test("no se cargan a nombre de otro ni con datos inválidos", async () => {
    await assertFails(setDoc(doc(coachA(), "athleteTests", "t1"), athleteTest({ coachId: COACH_B })));
    await assertFails(setDoc(doc(coachA(), "athleteTests", "t1"), athleteTest({ kind: "velocidad" })));
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "athleteTests", "t1"), athleteTest()));
    await assertFails(updateDoc(doc(coachA(), "athleteTests", "t1"), { athleteId: "otro" }));
  });
  test("sin sesión o un extraño: nada", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "athleteTests", "t1"), athleteTest()));
    await assertFails(getDoc(doc(anon(), "athleteTests", "t1")));
    await assertFails(getDoc(doc(stranger(), "athleteTests", "t1")));
  });
});

describe("todo lo demás", () => {
  test("colecciones no listadas quedan denegadas", async () => {
    await assertFails(getDoc(doc(coachA(), "dailyBlocks", "x")));
    await assertFails(setDoc(doc(coachA(), "loQueSea", "x"), { a: 1 }));
  });
});
