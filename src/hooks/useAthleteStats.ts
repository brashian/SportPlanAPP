import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { AthleteStats } from "../types/models";

// Resumen de la racha de un atleta (lo publica su app).
// undefined: cargando (o falló la consulta) · null: el atleta todavía no tiene datos de racha
export function useAthleteStats(athleteId?: string) {
  const [stats, setStats] = useState<AthleteStats | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!athleteId) return;
      setStats(undefined);
      try {
        const snap = await getDoc(doc(db, "athleteStats", athleteId));
        if (!cancelled) setStats(snap.exists() ? (snap.data() as AthleteStats) : null);
      } catch (error) {
        // No es crítico: el perfil se muestra igual, sin la racha
        if (!cancelled) console.error("Error al traer la racha del atleta:", error);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [athleteId]);

  return stats;
}
