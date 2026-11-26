import { useEffect } from "react";

// Mantiene la pantalla encendida mientras `active` sea true (ej. con la rutina abierta).
// El sistema la libera al salir de la app, así que se vuelve a pedir al volver.
// Navegadores sin Wake Lock API: no hace nada.
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (cancelled) { void lock.release(); return; }
        sentinel = lock;
      } catch {
        // Denegado (ej. batería baja): la rutina funciona igual
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) void request();
    };

    void request();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
      void sentinel?.release().catch(() => {});
    };
  }, [active]);
}
