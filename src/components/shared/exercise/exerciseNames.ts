import { normalizeTestName } from "../../../utils/athleteTests";

// Ejercicios comunes para sugerir desde el primer día (después se suman los que usa el coach)
export const BASE_EXERCISES = [
  "Sentadilla", "Sentadilla frontal", "Sentadilla búlgara", "Prensa", "Peso muerto", "Peso muerto rumano",
  "Hip thrust", "Estocadas", "Step up", "Extensión de cuádriceps", "Curl femoral", "Gemelos",
  "Press banca", "Press inclinado", "Press militar", "Fondos", "Flexiones de brazos", "Remo con barra",
  "Remo con mancuerna", "Dominadas", "Jalón al pecho", "Face pull", "Curl de bíceps", "Extensión de tríceps",
  "Cargada de potencia", "Arranque", "Saltos al cajón", "Plancha", "Pallof press", "Rueda abdominal",
];

const key = normalizeTestName;

type ExerciseList = ReadonlyArray<{ name?: string }> | undefined | null;

// Nombres sin repetir (sin importar mayúsculas ni acentos): primero los que más usa
// el coach, después los de la lista base que todavía no usó.
export function collectExerciseNames(lists: ExerciseList[], base: readonly string[] = BASE_EXERCISES): string[] {
  const used = new Map<string, { name: string; count: number }>();
  lists.forEach((list) => {
    (list ?? []).forEach((ex) => {
      const name = ex.name?.trim();
      if (!name) return;
      const k = key(name);
      const entry = used.get(k);
      if (entry) entry.count += 1;
      else used.set(k, { name, count: 1 });
    });
  });
  const sortedUsed = [...used.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).map((e) => e.name);
  return [...sortedUsed, ...base.filter((name) => !used.has(key(name)))];
}

// Cantidad mínima de letras a cambiar para pasar de `a` a `b`
export function editDistance(a: string, b: string): number {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = above;
    }
  }
  return prev[b.length];
}

// "¿Quisiste decir...?": un nombre conocido muy parecido (pero no igual) al escrito.
// Hasta 2 letras de diferencia (1 en nombres cortos). null si coincide o no hay ninguno cerca.
export function similarExerciseName(name: string, known: readonly string[]): string | null {
  const k = key(name);
  if (k.length < 4) return null;
  if (known.some((n) => key(n) === k)) return null;
  const maxDistance = k.length <= 6 ? 1 : 2;
  let best: { name: string; distance: number } | null = null;
  known.forEach((n) => {
    const distance = editDistance(k, key(n));
    if (distance <= maxDistance && (!best || distance < best.distance)) best = { name: n, distance };
  });
  return best ? (best as { name: string }).name : null;
}
