// ============================================================================
// MODELO DE DATOS
// Jerarquía: Coach -> Athlete -> Macrocycle -> Mesocycle -> Week (calculada) -> DailyBlock
// ============================================================================

export type UserRole = "coach" | "athlete";

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email?: string;
  avatarUrl?: string;
}

// ----------------------------------------------------------------------------
// Fases estrictas de un Mesociclo
// ----------------------------------------------------------------------------
export type MesocyclePhase =
  | "Preparación General"
  | "Preparación Específica"
  | "Pre-Competitiva"
  | "Competitiva"
  | "Transición";

export const MESOCYCLE_PHASES: MesocyclePhase[] = [
  "Preparación General",
  "Preparación Específica",
  "Pre-Competitiva",
  "Competitiva",
  "Transición",
];

export type VolumeLevel = "Bajo" | "Medio" | "Alto";
export const VOLUME_LEVELS: VolumeLevel[] = ["Bajo", "Medio", "Alto"];

// ----------------------------------------------------------------------------
// Ejercicio y sus series
// ----------------------------------------------------------------------------
export type SetType = "aproximacion" | "efectiva";

export interface ExerciseSet {
  id: string;
  type: SetType;
  reps: string; // "10", "8-10", "AMRAP"
  weight: string; // "40", "40 kg", "RIR 2", "70%"
  restSeconds: number | null; // descanso después de esta serie
}

export interface Exercise {
  id: string;
  name: string;
  // Resumen (se completa solo cuando hay setsDetail). Los ejercicios viejos solo tienen esto.
  sets?: string;
  reps: string;
  weight: string;
  groupId?: string;
  videoUrl?: string;
  // Detalle serie a serie (opcional: ausente en los ejercicios cargados antes de esta función)
  setsDetail?: ExerciseSet[];
}

// ----------------------------------------------------------------------------
// Bloque de entrenamiento diario (unidad mínima editable)
// ----------------------------------------------------------------------------
export interface DailyBlock {
  id: string;
  mesocycleId: string;
  date: string; // ISO "yyyy-MM-dd"
  sessionType: string; // Ej: "Fuerza", "Técnico", "Táctico", "Recuperación"
  intensity: number; // Escala 1-10
  volume: "Bajo" | "Medio" | "Alto";
  durationMinutes: number;
  notesHtml: string; 
  createdAt: string;
  updatedAt: string;
  exercises?: Exercise[];
}

// ----------------------------------------------------------------------------
// Día (contenedor de N bloques)
// ----------------------------------------------------------------------------
export interface DayPlan {
  date: string; // ISO "yyyy-MM-dd"
  dayOfWeek: number; // 0 (domingo) - 6 (sábado)
  blocks: DailyBlock[];
}

// ----------------------------------------------------------------------------
// Semana — SIEMPRE calculada en runtime a partir de las fechas del Mesociclo.
// ----------------------------------------------------------------------------
export interface Week {
  weekNumber: number; // 1, 2, 3...
  startDate: string; // ISO
  endDate: string; // ISO
  days: DayPlan[]; // longitud 7
}

// ----------------------------------------------------------------------------
// Mesociclo
// ----------------------------------------------------------------------------
export interface Mesocycle {
  id: string;
  macrocycleId: string;
  name: string;
  phase: MesocyclePhase;
  startDate: string; // ISO
  endDate: string; // ISO
  order: number; // posición para drag-and-drop
}

export type DailyBlocksMap = Record<string /* yyyy-MM-dd */, DailyBlock[]>;

// ----------------------------------------------------------------------------
// Macrociclo
// ----------------------------------------------------------------------------
export interface Macrocycle {
  id: string;
  athleteId: string;
  name: string;
  startDate: string; // ISO
  endDate: string; // ISO
  createdAt: string; 
  mesocycles: Mesocycle[];
}

// ----------------------------------------------------------------------------
// Atleta
// ----------------------------------------------------------------------------
export type Laterality = "Derecha" | "Izquierda" | "Ambas";
export const LATERALITIES: Laterality[] = ["Derecha", "Izquierda", "Ambas"];

// Datos de la ficha del atleta (los carga el coach; el atleta los ve en solo lectura).
// Todos opcionales: los atletas creados antes de la ficha no los tienen.
export interface AthleteProfile {
  dni?: string;
  birthDate?: string; // ISO "yyyy-MM-dd"
  position?: string; // posición o puesto
  heightCm?: number | null;
  weightKg?: number | null;
  dominantHand?: Laterality | null;
  dominantFoot?: Laterality | null;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  healthNotes?: string; // lesiones, alergias, etc.
}

export interface Athlete extends AthleteProfile {
  id: string;
  firstName: string;
  lastName: string;
  name?: string;
  email: string;
  coachId: string;
  avatarUrl?: string;
  sport: string;
  phone?: string;
  macrocycles: Macrocycle[];
}

export function athleteFullName(athlete: Pick<Athlete, "firstName" | "lastName">): string {
  return `${athlete.firstName} ${athlete.lastName}`.trim();
}

// Lo que guarda el coach al crear o editar un atleta
export type AthleteInput = Pick<Athlete, "firstName" | "lastName" | "sport"> & { email?: string; phone?: string } & AthleteProfile;

// Edad en años cumplidos a partir de "yyyy-MM-dd" (null si no hay fecha válida)
export function athleteAge(birthDate?: string, today: Date = new Date()): number | null {
  const m = birthDate?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < mo || (today.getMonth() + 1 === mo && today.getDate() < d)) age -= 1;
  return age >= 0 && age < 120 ? age : null;
}

export interface Coach {
  id: string;
  name: string;
  email: string;
  athleteIds: string[];
  isApproved?: boolean;
}

// ============================================================================
// MÓDULO 2: Planificación del Club (independiente)
// ============================================================================
export type ClubSport = "Vóley" | "Beach Vóley";

export interface Team {
  id: string;
  coachId: string;
  sport: ClubSport;
  category: string; 
}

export interface ClubSession {
  id: string;
  teamId: string;
  date: string; // ISO
  sessionType: string;
  intensity: number;
  volume: VolumeLevel;
  durationMinutes: number;
  notesHtml: string;
}

export interface TemplateDay {
  dayNumber: number; 
  sessionType: string;
  exercises: Exercise[];
  notesHtml: string;
}

export interface RoutineTemplate {
  id: string;
  coachId: string;
  name: string;
  daysCount: number;
  days: TemplateDay[];
  createdAt: string;
}

// ----------------------------------------------------------------------------
// Feedback del atleta sobre una sesión (colección "sessionFeedback")
// Un documento por atleta y por día: id = `${athleteId}_${date}`
// ----------------------------------------------------------------------------
export type ExerciseFeel = "Liviano" | "Justo" | "Pesado" | "No lo hice";
export const EXERCISE_FEELS: ExerciseFeel[] = ["Liviano", "Justo", "Pesado", "No lo hice"];

// 1 = Fresco ... 5 = Agotado
export const FATIGUE_LABELS = ["Fresco", "Bien", "Normal", "Cansado", "Agotado"] as const;

export interface ExerciseFeedback {
  exerciseId: string;
  name: string;
  plannedWeight: string; // lo que cargó el coach (referencia para detectar pesos nuevos)
  feel: ExerciseFeel | null;
  weightUsed: string; // "" si no lo informó
}

export interface SessionFeedback {
  id: string;
  athleteId: string;
  coachId: string;
  mesocycleId: string;
  blockId: string;
  date: string; // ISO "yyyy-MM-dd"
  sessionType: string;
  rpe: number | null; // esfuerzo percibido 1-10
  fatigue: number | null; // 1-5 (ver FATIGUE_LABELS)
  exercises: ExerciseFeedback[];
  completedExerciseIds: string[];
  notes: string;
  seenByCoach: boolean;
  createdAt: string;
  updatedAt: string;
}

// Peso nuevo = el atleta informó un peso distinto del planificado
export function isNewWeight(ex: Pick<ExerciseFeedback, "plannedWeight" | "weightUsed">): boolean {
  const used = ex.weightUsed.trim().toLowerCase();
  return used !== "" && used !== ex.plannedWeight.trim().toLowerCase();
}

// ----------------------------------------------------------------------------
// Progreso de sesiones y racha del atleta
// ----------------------------------------------------------------------------
// sessionLogs/{athleteId}_{date}: progreso de una sesión (se guarda solo al tildar)
export interface SessionLog {
  id: string;
  athleteId: string;
  coachId: string;
  mesocycleId: string;
  blockId: string;
  date: string; // ISO "yyyy-MM-dd"
  completedExerciseIds: string[];
  // Series tildadas (solo ejercicios con detalle por serie). Ausente en logs anteriores.
  completedSetIds?: string[];
  totalExercises: number;
  completed: boolean;
  completedAt: string | null;
  updatedAt: string;
}

// athleteStats/{athleteId}: resumen que calcula la app del atleta y lee el coach
export interface AthleteStats {
  athleteId: string;
  coachId: string;
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  weekPlanned: number;
  weekDone: number;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// Testeos físicos (colección "athleteTests"): un documento por testeo
// ----------------------------------------------------------------------------
export type TestKind = "fuerza" | "salto";

export interface AthleteTest {
  id: string;
  athleteId: string;
  coachId: string;
  date: string; // ISO "yyyy-MM-dd"
  kind: TestKind;
  exercise: string; // "Sentadilla", "CMJ"...
  reps: number | null; // fuerza: el x de xRM
  weightKg: number | null; // fuerza
  valueCm: number | null; // salto
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const TEST_SUGGESTIONS: Record<TestKind, string[]> = {
  fuerza: ["Sentadilla", "Press banca", "Peso muerto", "Press militar"],
  salto: ["CMJ", "Squat Jump", "Abalakov", "Salto horizontal"],
};

export interface MonthlyRoutine {
  id: string;
  athleteId: string;
  coachId: string;
  monthName: string; 
  days: TemplateDay[];
  createdAt: string;
}