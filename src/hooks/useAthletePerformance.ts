import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase";
import type { Athlete, DailyBlock, SessionLog } from "../types/models";
import { fetchBlocksFor } from "../services/blocks";

// Datos para la pestaña Rendimiento del coach: todas las sesiones planificadas
// del atleta y su progreso. Se carga recién cuando se abre la pestaña.
export function useAthletePerformance(athlete: Athlete) {
  const [blocks, setBlocks] = useState<DailyBlock[]>([]);
  const [logsByDate, setLogsByDate] = useState<Record<string, SessionLog>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Clave estable: solo se recarga si cambian los mesociclos
  const mesoIds = useMemo(
    () => (athlete.macrocycles ?? []).flatMap((m) => (m.mesocycles ?? []).map((meso) => meso.id)).sort().join(","),
    [athlete.macrocycles],
  );

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(false);
      try {
        const ids = mesoIds ? mesoIds.split(",") : [];
        const [blocksByMeso, logsSnap] = await Promise.all([
          fetchBlocksFor(ids.map((id) => ({ id }))),
          // El filtro por coachId lo exigen las reglas de Firestore para listar
          getDocs(query(collection(db, "sessionLogs"), where("athleteId", "==", athlete.id), where("coachId", "==", athlete.coachId))),
        ]);
        if (cancelled) return;
        const byDate: Record<string, SessionLog> = {};
        logsSnap.forEach((d) => {
          const log = d.data() as SessionLog;
          byDate[log.date] = log;
        });
        setBlocks(Object.values(blocksByMeso).flat());
        setLogsByDate(byDate);
      } catch (error) {
        if (cancelled) return;
        console.error("Error al traer el rendimiento del atleta:", error);
        setLoadError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [athlete.id, athlete.coachId, mesoIds]);

  return { blocks, logsByDate, isLoading, loadError };
}
