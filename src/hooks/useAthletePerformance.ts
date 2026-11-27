import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where, type QueryConstraint } from "firebase/firestore";
import { db } from "../firebase";
import type { Athlete, DailyBlock, SessionLog } from "../types/models";
import { fetchBlocksFor, getBlocksVersion } from "../services/blocks";
import { toLocalIso } from "../utils/streak";
import { addDays } from "../utils/performance";

// Por defecto se leen los últimos 6 meses: alcanza para "12 semanas" y su
// comparación con las 12 anteriores. El historial completo, solo con "Todo".
export const PERFORMANCE_WINDOW_DAYS = 182;
const CACHE_TTL_MS = 5 * 60 * 1000;

interface PerformanceData {
  blocks: DailyBlock[];
  logsByDate: Record<string, SessionLog>;
}

// Caché en memoria: volver a la pestaña o al atleta no repite las lecturas.
// Se descarta a los 5 minutos o cuando el coach guarda sesiones.
const cache = new Map<string, { at: number; version: number; data: PerformanceData }>();

function cached(key: string): PerformanceData | null {
  const hit = cache.get(key);
  if (!hit || hit.version !== getBlocksVersion() || Date.now() - hit.at > CACHE_TTL_MS) return null;
  return hit.data;
}

// Datos para la pestaña Rendimiento del coach: sesiones planificadas del atleta
// y su progreso. Se carga recién cuando se abre la pestaña.
export function useAthletePerformance(athlete: Athlete, fullHistory: boolean) {
  const [data, setData] = useState<PerformanceData>({ blocks: [], logsByDate: {} });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const since = useMemo(() => addDays(toLocalIso(new Date()), -(PERFORMANCE_WINDOW_DAYS - 1)), []);

  // Clave estable: solo se recarga si cambian los mesociclos que entran en la ventana
  const mesoIds = useMemo(
    () => (athlete.macrocycles ?? [])
      .flatMap((m) => m.mesocycles ?? [])
      .filter((meso) => fullHistory || meso.endDate >= since)
      .map((meso) => meso.id)
      .sort()
      .join(","),
    [athlete.macrocycles, fullHistory, since],
  );

  useEffect(() => {
    const scope = fullHistory ? "all" : since;
    const key = `${athlete.id}|${scope}|${mesoIds}`;
    // Si ya está el historial completo en caché, sirve también para los 6 meses
    const hit = cached(key) ?? (fullHistory ? null : cached(`${athlete.id}|all|${allMesoIds(athlete)}`));
    if (hit) {
      setData(fullHistory ? hit : trimTo(hit, since));
      setIsLoading(false);
      setLoadError(false);
      return;
    }

    let cancelled = false;
    async function load() {
      setIsLoading(true);
      setLoadError(false);
      try {
        const ids = mesoIds ? mesoIds.split(",") : [];
        // El filtro por coachId lo exigen las reglas de Firestore para listar
        const filters: QueryConstraint[] = [where("athleteId", "==", athlete.id), where("coachId", "==", athlete.coachId)];
        if (!fullHistory) filters.push(where("date", ">=", since));
        const [blocksByMeso, logsSnap] = await Promise.all([
          fetchBlocksFor(ids.map((id) => ({ id }))),
          getDocs(query(collection(db, "sessionLogs"), ...filters)),
        ]);
        if (cancelled) return;
        const logsByDate: Record<string, SessionLog> = {};
        logsSnap.forEach((d) => {
          const log = d.data() as SessionLog;
          logsByDate[log.date] = log;
        });
        const loaded = { blocks: Object.values(blocksByMeso).flat(), logsByDate };
        const result = fullHistory ? loaded : trimTo(loaded, since);
        cache.set(key, { at: Date.now(), version: getBlocksVersion(), data: result });
        setData(result);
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
    // athlete entra por id/coachId/mesoIds; los demás campos no cambian lo que se lee
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [athlete.id, athlete.coachId, mesoIds, fullHistory, since]);

  return { blocks: data.blocks, logsByDate: data.logsByDate, isLoading, loadError };
}

function allMesoIds(athlete: Athlete) {
  return (athlete.macrocycles ?? []).flatMap((m) => (m.mesocycles ?? []).map((meso) => meso.id)).sort().join(",");
}

// Los mesociclos que tocan la ventana pueden traer sesiones más viejas, sin su
// progreso: se recortan para que no cuenten como no hechas.
function trimTo(data: PerformanceData, since: string): PerformanceData {
  const logsByDate: Record<string, SessionLog> = {};
  Object.values(data.logsByDate).forEach((log) => { if (log.date >= since) logsByDate[log.date] = log; });
  return { blocks: data.blocks.filter((b) => b.date >= since), logsByDate };
}
