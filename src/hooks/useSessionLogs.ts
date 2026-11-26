import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, getDocs, query, setDoc, where } from "firebase/firestore";
import { db } from "../firebase";
import type { Athlete, AthleteStats, DailyBlock, SessionLog } from "../types/models";
import type { StreakResult } from "../utils/streak";

const SAVE_DELAY_MS = 1500;

// Progreso guardado en el celular antes de que existiera sessionLogs
function readLocalProgress(blockId: string): string[] | null {
  try {
    const key = `routine-progress-${blockId}`;
    const saved = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function buildLog(athlete: Athlete, block: DailyBlock, completedIds: string[], forceDone = false, previous?: SessionLog, completedSetIds: string[] = []): SessionLog {
  const total = block.exercises?.length ?? 0;
  const completed = forceDone || (total > 0 && completedIds.length >= total);
  const now = new Date().toISOString();
  return {
    id: `${athlete.id}_${block.date}`,
    athleteId: athlete.id,
    coachId: athlete.coachId,
    mesocycleId: block.mesocycleId,
    blockId: block.id,
    date: block.date,
    completedExerciseIds: completedIds,
    completedSetIds,
    totalExercises: total,
    completed,
    completedAt: completed ? previous?.completedAt ?? now : null,
    updatedAt: now,
  };
}

// Progreso de las sesiones del atleta en Firestore (para la racha y para el coach).
// - Carga los sessionLogs del atleta.
// - Sube una vez el progreso que estaba solo en el celular.
// - Guarda el progreso al tildar (con una espera para no escribir en cada toque).
// - Publica el resumen de la racha en athleteStats cuando cambia.
export function useSessionLogs(athlete: Athlete, blocksByDate: Map<string, DailyBlock>) {
  const [logsByDate, setLogsByDate] = useState<Record<string, SessionLog>>({});
  const [isLoaded, setIsLoaded] = useState(false);
  const timers = useRef<Record<string, number>>({});
  const migrated = useRef<Set<string>>(new Set());
  const lastStats = useRef<string>("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const snap = await getDocs(query(collection(db, "sessionLogs"), where("athleteId", "==", athlete.id)));
        const byDate: Record<string, SessionLog> = {};
        snap.forEach((d) => {
          const log = d.data() as SessionLog;
          byDate[log.date] = log;
        });
        if (!cancelled) setLogsByDate(byDate);
      } catch (error) {
        if (!cancelled) console.error("Error al traer el progreso de las sesiones:", error);
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [athlete.id]);

  const writeLog = useCallback((log: SessionLog) => {
    // Sin conexión la promesa recién se resuelve al volver la señal: no la esperamos
    setDoc(doc(db, "sessionLogs", log.id), log).catch((error) => console.error("Error al guardar el progreso:", error));
  }, []);

  // Migración: sesiones completadas que solo estaban en el celular (los bloques llegan en dos pasos)
  useEffect(() => {
    if (!isLoaded) return;
    const toUpload: SessionLog[] = [];
    blocksByDate.forEach((block, date) => {
      if (logsByDate[date] || migrated.current.has(date)) return;
      migrated.current.add(date);
      const local = readLocalProgress(block.id);
      const total = block.exercises?.length ?? 0;
      if (local && total > 0 && local.length >= total) toUpload.push(buildLog(athlete, block, local));
    });
    if (toUpload.length === 0) return;
    toUpload.forEach(writeLog);
    setLogsByDate((prev) => ({ ...prev, ...Object.fromEntries(toUpload.map((l) => [l.date, l])) }));
  }, [isLoaded, blocksByDate, logsByDate, athlete, writeLog]);

  // Copia siempre actualizada para leer el log anterior sin efectos dentro de setState
  const logsRef = useRef(logsByDate);
  logsRef.current = logsByDate;
  const pending = useRef<Record<string, SessionLog>>({});

  // Al tildar/destildar ejercicios en la rutina
  const saveProgress = useCallback((block: DailyBlock, completedIds: string[], completedSetIds: string[] = []) => {
    const log = buildLog(athlete, block, completedIds, false, logsRef.current[block.date], completedSetIds);
    setLogsByDate((prev) => ({ ...prev, [block.date]: log }));
    pending.current[block.date] = log;
    window.clearTimeout(timers.current[block.date]);
    timers.current[block.date] = window.setTimeout(() => {
      delete pending.current[block.date];
      writeLog(log);
    }, SAVE_DELAY_MS);
  }, [athlete, writeLog]);

  // Sesiones sin ejercicios: "Marcar sesión como hecha" (o deshacerlo)
  const toggleSessionDone = useCallback((block: DailyBlock) => {
    const previous = logsRef.current[block.date];
    const log = buildLog(athlete, block, [], !previous?.completed, previous);
    setLogsByDate((prev) => ({ ...prev, [block.date]: log }));
    writeLog(log);
  }, [athlete, writeLog]);

  // Si la vista se desmonta con escrituras en espera, se mandan ya (no se pierden)
  useEffect(() => () => {
    Object.values(timers.current).forEach((t) => window.clearTimeout(t));
    Object.values(pending.current).forEach(writeLog);
    pending.current = {};
  }, [writeLog]);

  const completedDates = useMemo(() => {
    const set = new Set<string>();
    Object.values(logsByDate).forEach((l) => { if (l.completed) set.add(l.date); });
    return set;
  }, [logsByDate]);

  // Publica el resumen para el coach, solo si cambió
  const publishStats = useCallback((streak: StreakResult) => {
    if (!isLoaded) return;
    const stats: AthleteStats = {
      athleteId: athlete.id,
      coachId: athlete.coachId,
      currentStreak: streak.current,
      bestStreak: streak.best,
      lastCompletedDate: streak.lastCompletedDate,
      weekPlanned: streak.weekPlanned,
      weekDone: streak.weekDone,
      updatedAt: "",
    };
    const signature = JSON.stringify(stats);
    if (signature === lastStats.current) return;
    lastStats.current = signature;
    setDoc(doc(db, "athleteStats", athlete.id), { ...stats, updatedAt: new Date().toISOString() })
      .catch((error) => console.error("Error al publicar la racha:", error));
  }, [athlete.id, athlete.coachId, isLoaded]);

  return { logsByDate, completedDates, isLoaded, saveProgress, toggleSessionDone, publishStats };
}
