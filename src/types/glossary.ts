// ============================================================================
// GLOSARIO DE EJERCICIOS (solo lo ve el coach)
// La lista inicial es código (src/data/baseExercises.ts) y es igual para todos.
// Lo que carga o edita un coach vive en la colección "exercises", a su nombre.
// ============================================================================

export type ExerciseCategory =
  | "Rodilla dominante"
  | "Cadera dominante"
  | "Empuje"
  | "Tracción"
  | "Potencia"
  | "Pliometría"
  | "Lanzamientos"
  | "Velocidad y agilidad"
  | "Core"
  | "Prevención y accesorios";

export const EXERCISE_CATEGORIES: ExerciseCategory[] = [
  "Rodilla dominante", "Cadera dominante", "Empuje", "Tracción", "Potencia",
  "Pliometría", "Lanzamientos", "Velocidad y agilidad", "Core", "Prevención y accesorios",
];

export interface ExerciseVariant {
  id: string;
  name: string; // nombre completo ("Sentadilla frontal"): es el que se copia a la rutina
  videoUrl: string; // "" si todavía no tiene
}

export interface GlossaryExercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  description: string;
  videoUrl: string;
  variants: ExerciseVariant[];
  // Solo en los documentos del coach
  coachId?: string;
  baseId?: string; // es la copia editada de este ejercicio de la lista inicial
  updatedAt?: string;
}

export type GlossaryExerciseInput = Pick<GlossaryExercise, "name" | "category" | "description" | "videoUrl" | "variants">;

// Lo único que se copia a una rutina: series, reps, carga y bloque los pone el coach
export interface GlossaryPick {
  name: string;
  videoUrl: string;
}
