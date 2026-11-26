import type { ExerciseSet, Laterality, MesocyclePhase, VolumeLevel } from "../../../types/models";

// Tipos de los formularios de AthleteDetailView, compartidos con sus modales.

export interface MacroFormData {
  name: string;
  startDate: string;
  endDate: string;
}

export interface MesoFormData {
  name: string;
  phase: MesocyclePhase;
  startDate: string;
  endDate: string;
}

// Formulario "Editar perfil": todo como texto (altura y peso se convierten al guardar)
export interface AthleteFormData {
  firstName: string;
  lastName: string;
  dni: string;
  birthDate: string;
  email: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  sport: string;
  position: string;
  dominantHand: Laterality | "";
  dominantFoot: Laterality | "";
  heightCm: string;
  weightKg: string;
  healthNotes: string;
}

export interface BlockExerciseForm {
  id: string;
  name: string;
  sets: string;
  reps: string;
  weight: string;
  groupId?: string;
  videoUrl?: string;
  setsDetail?: ExerciseSet[];
}

export interface BlockFormData {
  sessionType: string;
  intensity: number;
  volume: VolumeLevel;
  durationMinutes: number;
  notesHtml: string;
  exercises: BlockExerciseForm[];
}

export interface BlockContext {
  mesoId: string;
  date: string;
  name: string;
  existingId?: string;
}

// Mapeo "número de día de la plantilla" → día de la semana JS ("0" = domingo ... "6" = sábado)
export type DayMapping = Record<number, string>;
