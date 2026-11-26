import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DailyBlock, Exercise } from "../../../types/models";
import { setLabels } from "../../shared/exercise/exerciseSets";
import { useRestTimer } from "../../../hooks/useRestTimer";
import { beep, unlockAudio, vibrate } from "../../../utils/haptics";
import { formatWeight } from "./ExerciseCard";
import { findNextOpenExercise, findNextSet, toggleExerciseDone, toggleSetDone, type RoutineProgress } from "./routineProgress";

const SOUND_KEY = "sp_rest_sound";

function readStoredList(key: string): string[] | null {
  try {
    const saved = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const labelsFor = (ex: Exercise) => setLabels(ex.setsDetail ?? []);

interface Options {
  block: DailyBlock;
  savedProgress?: string[];
  savedSetIds?: string[];
  onProgressChange?: (completedExerciseIds: string[], completedSetIds: string[]) => void;
}

// Estado de la rutina en el gimnasio: tildes por ejercicio y por serie (persistidos),
// cronómetro de descanso, vibración/sonido y apertura automática del siguiente ejercicio.
export function useRoutineSession({ block, savedProgress, savedSetIds, onProgressChange }: Options) {
  const progressKey = `routine-progress-${block.id}`;
  const setsKey = `routine-sets-${block.id}`;
  const exercises = useMemo(() => block.exercises ?? [], [block.exercises]);

  // Progreso persistido en el celular. Si este celular no lo tiene (ej. otro
  // dispositivo), se toma el guardado en Firestore.
  const [progress, setProgress] = useState<RoutineProgress>(() => ({
    exercises: readStoredList(progressKey) ?? savedProgress ?? [],
    sets: readStoredList(setsKey) ?? savedSetIds ?? [],
  }));
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    try {
      localStorage.setItem(progressKey, JSON.stringify(progress.exercises));
      localStorage.setItem(setsKey, JSON.stringify(progress.sets));
    } catch {
      // localStorage puede fallar en modo privado; no es crítico, seguimos sin persistir
    }
  }, [progress, progressKey, setsKey]);

  // Avisa los cambios (para Firestore y la racha), sin reportar el valor inicial
  const onProgressChangeRef = useRef(onProgressChange);
  onProgressChangeRef.current = onProgressChange;
  const lastReported = useRef(JSON.stringify(progress));
  useEffect(() => {
    const serialized = JSON.stringify(progress);
    if (serialized === lastReported.current) return;
    lastReported.current = serialized;
    onProgressChangeRef.current?.(progress.exercises, progress.sets);
  }, [progress]);

  // Sonido del fin de descanso (se recuerda en el celular)
  const [soundOn, setSoundOn] = useState(() => {
    try { return localStorage.getItem(SOUND_KEY) !== "0"; } catch { return true; }
  });
  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      try { localStorage.setItem(SOUND_KEY, on ? "0" : "1"); } catch { /* sin persistencia */ }
      return !on;
    });
  }, []);

  const timer = useRestTimer(() => {
    vibrate([200, 100, 200]);
    if (soundOnRef.current) beep();
  });
  const startTimer = timer.start;

  // Series desplegadas. Al completar un ejercicio: se pliega y se despliega el siguiente.
  const [openSetsIds, setOpenSetsIds] = useState<string[]>([]);
  const advanceFrom = useCallback((exerciseId: string, next: RoutineProgress) => {
    const nextId = findNextOpenExercise(exercises, next, exerciseId);
    const nextHasSets = !!exercises.find((e) => e.id === nextId)?.setsDetail?.length;
    setOpenSetsIds((open) => {
      const without = open.filter((id) => id !== exerciseId);
      return nextId && nextHasSets && !without.includes(nextId) ? [...without, nextId] : without;
    });
  }, [exercises]);

  const toggleSetsOpen = useCallback((id: string) => {
    setOpenSetsIds((open) => (open.includes(id) ? open.filter((x) => x !== id) : [...open, id]));
  }, []);

  const toggleSet = useCallback((exerciseId: string, setId: string) => {
    const ex = exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    const prev = progressRef.current;
    const wasDone = prev.sets.includes(setId);
    const next = toggleSetDone(prev, ex, setId);
    progressRef.current = next;
    setProgress(next);
    if (wasDone) return;

    vibrate(15);
    unlockAudio();
    const sets = ex.setsDetail ?? [];
    const index = sets.findIndex((s) => s.id === setId);
    const rest = sets[index]?.restSeconds;
    if (rest && rest > 0) {
      const upcoming = findNextSet(exercises, next, ex.id, labelsFor);
      startTimer(rest, {
        title: `Descanso · ${ex.name} ${labelsFor(ex)[index] ?? ""}`.trim(),
        next: upcoming
          ? `Siguiente: ${upcoming.exerciseName} · ${upcoming.label} · ${upcoming.reps || "-"} reps${upcoming.weight.trim() ? ` × ${formatWeight(upcoming.weight)}` : ""}`
          : null,
      });
    }
    if (next.exercises.includes(ex.id) && !prev.exercises.includes(ex.id)) advanceFrom(ex.id, next);
  }, [exercises, startTimer, advanceFrom]);

  const toggleExercise = useCallback((id: string) => {
    const ex = exercises.find((e) => e.id === id);
    if (!ex) return;
    const prev = progressRef.current;
    const next = toggleExerciseDone(prev, ex);
    progressRef.current = next;
    setProgress(next);
    if (next.exercises.includes(id) && !prev.exercises.includes(id)) {
      vibrate(15);
      advanceFrom(id, next);
    }
  }, [exercises, advanceFrom]);

  return { exercises, progress, openSetsIds, toggleSet, toggleExercise, toggleSetsOpen, timer, soundOn, toggleSound };
}
