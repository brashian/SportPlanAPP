// Vibración y sonido para la rutina. Todo es "mejor esfuerzo": si el navegador
// no lo soporta (ej. Safari en iPhone no vibra), no pasa nada.

export function vibrate(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
  } catch {
    // sin vibración disponible
  }
}

let audioContext: AudioContext | null = null;

// Los navegadores solo permiten sonido después de un toque del usuario: se llama
// al tildar una serie para dejar el audio "desbloqueado" para el fin del descanso.
export function unlockAudio() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioContext ??= new Ctx();
    if (audioContext.state === "suspended") void audioContext.resume();
  } catch {
    audioContext = null;
  }
}

// Dos pitidos cortos
export function beep() {
  const ctx = audioContext;
  if (!ctx) return;
  try {
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      const t = ctx.currentTime + offset;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    });
  } catch {
    // sin sonido disponible
  }
}
