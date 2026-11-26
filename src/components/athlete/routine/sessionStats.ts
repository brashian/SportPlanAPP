import type { Exercise } from "../../../types/models";
import type { RoutineProgress } from "./routineProgress";

export interface SessionStats {
  exercisesDone: number;
  totalExercises: number;
  // Series efectivas (solo ejercicios con detalle por serie). total = 0 si no hay detalle.
  effectiveDone: number;
  effectiveTotal: number;
}

// Resumen de la sesión para el festejo final. No calcula volumen a propósito:
// el coach puede cargar la carga como kg, RIR o porcentaje.
export function computeSessionStats(exercises: Exercise[], progress: RoutineProgress): SessionStats {
  const done = new Set(progress.exercises);
  const doneSets = new Set(progress.sets);
  let effectiveDone = 0;
  let effectiveTotal = 0;
  exercises.forEach((ex) => {
    (ex.setsDetail ?? []).forEach((s) => {
      if (s.type !== "efectiva") return;
      effectiveTotal += 1;
      if (doneSets.has(s.id) || done.has(ex.id)) effectiveDone += 1;
    });
  });
  return {
    exercisesDone: exercises.filter((ex) => done.has(ex.id)).length,
    totalExercises: exercises.length,
    effectiveDone,
    effectiveTotal,
  };
}
