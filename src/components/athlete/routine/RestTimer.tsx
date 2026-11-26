import { Bell, BellOff, CheckCircle2, SkipForward, Timer } from "lucide-react";
import type { RestInfo } from "../../../hooks/useRestTimer";

interface Props {
  rest: RestInfo;
  isDone: boolean;
  remainingSeconds: number;
  progress: number; // 0 → 1
  soundOn: boolean;
  onToggleSound: () => void;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const btn =
  "h-11 min-w-[3rem] px-3 rounded-xl font-bold text-sm transition-colors active:scale-95 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]";

// Barra fija del descanso entre series: cuenta regresiva grande, próxima serie y controles
export default function RestTimer({ rest, isDone, remainingSeconds, progress, soundOn, onToggleSound, onAdjust, onSkip }: Props) {
  return (
    <div
      className={`shrink-0 border-t px-3 sm:px-5 pt-3 pb-3 animate-in slide-in-from-bottom-4 duration-300 ${
        isDone ? "bg-[var(--pulse-500)]/15 border-[var(--pulse-500)]/40" : "bg-[var(--ink-850)] border-[var(--line-800)]"
      }`}
    >
      {/* Anuncio para lectores de pantalla solo al empezar y al terminar (no cada segundo) */}
      <p className="sr-only" role="status" aria-live="polite">
        {isDone ? "Descanso terminado. A la próxima serie." : `Descanso de ${mmss(remainingSeconds)} iniciado.`}
      </p>

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black uppercase tracking-widest text-[var(--mist-500)] flex items-center gap-1.5 truncate">
            {isDone ? <CheckCircle2 size={12} className="text-[var(--pulse-500)]" /> : <Timer size={12} />} {isDone ? "¡A la próxima serie!" : rest.title}
          </p>
          <p
            aria-hidden="true"
            className={`font-display font-bold leading-none tabular-nums mt-1 ${isDone ? "text-[var(--pulse-500)] text-4xl" : "text-[var(--mist-100)] text-5xl"}`}
          >
            {isDone ? "0:00" : mmss(remainingSeconds)}
          </p>
          {rest.next && <p className="text-xs font-medium text-[var(--mist-300)] mt-1.5 truncate">{rest.next}</p>}
        </div>

        <div className="flex flex-col items-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={soundOn ? "Silenciar el aviso del descanso" : "Activar el sonido del aviso"}
            className="p-2 rounded-lg text-[var(--mist-500)] hover:text-[var(--mist-100)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
          >
            {soundOn ? <Bell size={18} /> : <BellOff size={18} />}
          </button>
          {!isDone && (
            <div className="flex gap-2">
              <button type="button" onClick={() => onAdjust(-15)} aria-label="Restar 15 segundos" className={`${btn} bg-[var(--ink-800)] text-[var(--mist-100)] hover:bg-[var(--line-800)]`}>−15</button>
              <button type="button" onClick={() => onAdjust(15)} aria-label="Sumar 15 segundos" className={`${btn} bg-[var(--ink-800)] text-[var(--mist-100)] hover:bg-[var(--line-800)]`}>+15</button>
              <button type="button" onClick={onSkip} className={`${btn} bg-[var(--signal-500)] text-white hover:bg-[var(--signal-600)]`}>
                <SkipForward size={16} /> Saltar
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full bg-[var(--ink-950)] rounded-full overflow-hidden" aria-hidden="true">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ease-linear ${isDone ? "bg-[var(--pulse-500)]" : "bg-[var(--signal-500)]"}`}
          style={{ width: `${Math.min(100, Math.round(progress * 100))}%` }}
        />
      </div>
    </div>
  );
}
