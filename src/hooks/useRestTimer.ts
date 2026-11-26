import { useCallback, useEffect, useRef, useState } from "react";

export interface RestInfo {
  title: string; // "Descanso · Sentadilla Serie 1"
  next: string | null; // "Siguiente: Sentadilla · Serie 2 · 8 × 70 kg"
}

interface RestState extends RestInfo {
  endAt: number;
  total: number;
}

const DONE_VISIBLE_MS = 3000;

// Cronómetro de descanso. Guarda la HORA DE FIN (no cuenta de a un segundo), así
// marca bien aunque el celular se bloquee o el navegador frene los intervalos.
export function useRestTimer(onFinish: () => void) {
  const [rest, setRest] = useState<RestState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [isDone, setIsDone] = useState(false);
  const finishedFor = useRef<number | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    if (!rest) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [rest]);

  const remainingMs = rest ? Math.max(0, rest.endAt - now) : 0;

  // Fin del descanso: avisa una sola vez y la barra se cierra sola
  useEffect(() => {
    if (!rest || remainingMs > 0 || finishedFor.current === rest.endAt) return;
    finishedFor.current = rest.endAt;
    setIsDone(true);
    onFinishRef.current();
    const t = window.setTimeout(() => { setRest(null); setIsDone(false); }, DONE_VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, [rest, remainingMs]);

  const start = useCallback((seconds: number, info: RestInfo) => {
    const t = Date.now();
    setIsDone(false);
    setNow(t);
    setRest({ ...info, endAt: t + seconds * 1000, total: seconds * 1000 });
  }, []);

  // ±15 s (nunca por debajo de "ya")
  const adjust = useCallback((deltaSeconds: number) => {
    setRest((r) => {
      if (!r) return r;
      const t = Date.now();
      const endAt = Math.max(t, r.endAt + deltaSeconds * 1000);
      return { ...r, endAt, total: Math.max(r.total + deltaSeconds * 1000, endAt - t) };
    });
  }, []);

  const skip = useCallback(() => { setRest(null); setIsDone(false); }, []);

  return {
    rest,
    isDone,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    progress: rest && rest.total > 0 ? 1 - remainingMs / rest.total : 0,
    start,
    adjust,
    skip,
  };
}
