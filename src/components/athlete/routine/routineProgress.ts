import type { Exercise } from "../../../types/models";

// Progreso de una rutina: ejercicios completos y series tildadas.
// Reglas:
// - Tildar todas las series de un ejercicio lo completa.
// - Tildar el ejercicio marca todas sus series; destildarlo las desmarca.
// - Destildar una serie hace que el ejercicio deje de estar completo.
export interface RoutineProgress {
  exercises: string[];
  sets: string[];
}

const setIdsOf = (ex: Exercise) => (ex.setsDetail ?? []).map((s) => s.id);

export function toggleSetDone(progress: RoutineProgress, ex: Exercise, setId: string): RoutineProgress {
  if (progress.sets.includes(setId)) {
    return {
      sets: progress.sets.filter((id) => id !== setId),
      exercises: progress.exercises.filter((id) => id !== ex.id),
    };
  }
  const sets = [...progress.sets, setId];
  const allDone = setIdsOf(ex).every((id) => sets.includes(id));
  const exercises = allDone && !progress.exercises.includes(ex.id) ? [...progress.exercises, ex.id] : progress.exercises;
  return { sets, exercises };
}

export function toggleExerciseDone(progress: RoutineProgress, ex: Exercise): RoutineProgress {
  const ids = setIdsOf(ex);
  if (progress.exercises.includes(ex.id)) {
    return {
      exercises: progress.exercises.filter((id) => id !== ex.id),
      sets: progress.sets.filter((id) => !ids.includes(id)),
    };
  }
  return {
    exercises: [...progress.exercises, ex.id],
    sets: [...progress.sets, ...ids.filter((id) => !progress.sets.includes(id))],
  };
}

export interface NextSet {
  exerciseId: string;
  exerciseName: string;
  label: string; // "Serie 2", "Aprox 1"
  reps: string;
  weight: string;
}

// Próxima serie sin tildar: primero en el mismo ejercicio, después en los siguientes
export function findNextSet(
  exercises: Exercise[], progress: RoutineProgress, fromExerciseId: string, labelsFor: (ex: Exercise) => string[],
): NextSet | null {
  const start = Math.max(0, exercises.findIndex((e) => e.id === fromExerciseId));
  for (let i = start; i < exercises.length; i++) {
    const ex = exercises[i];
    if (progress.exercises.includes(ex.id)) continue;
    const sets = ex.setsDetail ?? [];
    const labels = labelsFor(ex);
    const idx = sets.findIndex((s) => !progress.sets.includes(s.id));
    if (idx !== -1) {
      return { exerciseId: ex.id, exerciseName: ex.name, label: labels[idx], reps: sets[idx].reps, weight: sets[idx].weight };
    }
  }
  return null;
}

// Próximo ejercicio sin completar después de `afterId` (para desplegar sus series)
export function findNextOpenExercise(exercises: Exercise[], progress: RoutineProgress, afterId: string): string | null {
  const from = exercises.findIndex((e) => e.id === afterId);
  for (let i = from + 1; i < exercises.length; i++) {
    const ex = exercises[i];
    if (!progress.exercises.includes(ex.id)) return ex.id;
  }
  return null;
}
