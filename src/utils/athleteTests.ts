import type { AthleteTest, TestKind } from "../types/models";

export const MAX_TEST_REPS = 12;

// "Sentadilla", "sentadilla " y "SENTADÍLLA" son la misma prueba
export function normalizeTestName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

// 1RM estimado (Epley): un 1RM es el peso tal cual
export function estimate1RM(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

// Valor con el que se comparan los testeos de una misma prueba
export function testScore(test: Pick<AthleteTest, "kind" | "reps" | "weightKg" | "valueCm">): number | null {
  if (test.kind === "salto") return test.valueCm ?? null;
  if (test.weightKg === null || test.weightKg === undefined) return null;
  return estimate1RM(test.weightKg, test.reps ?? 1);
}

export interface TestPoint {
  date: string;
  score: number;
  test: AthleteTest;
}

export interface TestGroup {
  key: string; // nombre normalizado + tipo
  kind: TestKind;
  exercise: string; // el nombre como se cargó la última vez
  points: TestPoint[]; // de más viejo a más nuevo
  latest: TestPoint;
  previous: TestPoint | null;
  delta: number | null; // latest - previous (en kg de 1RM estimado o en cm)
  best: TestPoint;
}

const byDateThenCreated = (a: AthleteTest, b: AthleteTest) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);

// Agrupa por prueba (y tipo), ordenadas por el testeo más reciente primero
export function groupTests(tests: AthleteTest[]): TestGroup[] {
  const groups = new Map<string, TestPoint[]>();
  [...tests].sort(byDateThenCreated).forEach((test) => {
    const score = testScore(test);
    if (score === null) return;
    const key = `${test.kind}:${normalizeTestName(test.exercise)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push({ date: test.date, score, test });
  });

  return [...groups.entries()]
    .map(([key, points]) => {
      const latest = points[points.length - 1];
      const previous = points.length > 1 ? points[points.length - 2] : null;
      return {
        key,
        kind: latest.test.kind,
        exercise: latest.test.exercise.trim(),
        points,
        latest,
        previous,
        delta: previous ? Math.round((latest.score - previous.score) * 10) / 10 : null,
        best: points.reduce((best, p) => (p.score > best.score ? p : best)),
      };
    })
    .sort((a, b) => b.latest.date.localeCompare(a.latest.date) || a.exercise.localeCompare(b.exercise));
}

// Nombres ya usados con ese tipo (para sugerir), sin repetidos
export function usedTestNames(tests: AthleteTest[], kind: TestKind): string[] {
  const seen = new Map<string, string>();
  tests.filter((t) => t.kind === kind).forEach((t) => seen.set(normalizeTestName(t.exercise), t.exercise.trim()));
  return [...seen.values()];
}
