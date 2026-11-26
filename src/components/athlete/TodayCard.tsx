import { Activity, CheckCircle2, ChevronRight, Dumbbell, Flame, ShieldCheck, Trophy } from "lucide-react";
import type { DailyBlock } from "../../types/models";
import type { StreakResult } from "../../utils/streak";
import StreakCounter from "./StreakCounter";

interface Props {
  todayBlock: DailyBlock | null;
  streak: StreakResult;
  // false mientras carga el progreso (no mostramos una racha a medias)
  isStreakReady: boolean;
  isNewRecord: boolean;
  onOpen: (block: DailyBlock) => void;
}

// Hora a partir de la cual el aviso de "no pierdas tu racha" se destaca
const AT_RISK_HOUR = 18;

function streakMessage(streak: StreakResult, isNewRecord: boolean): { text: string; strong: boolean } {
  const n = streak.current;
  if (isNewRecord) return { text: `¡Nuevo récord: ${n} sesiones seguidas!`, strong: true };
  if (streak.todayStatus === "done") return { text: `Sesión cumplida. Racha: ${n}`, strong: false };
  if (streak.todayStatus === "rest") {
    return { text: n > 0 ? `Tu racha de ${n} está a salvo. Hoy toca recuperar.` : "Hoy toca recuperar.", strong: false };
  }
  if (n === 0) return { text: "Empezá tu racha hoy", strong: false };
  if (new Date().getHours() >= AT_RISK_HOUR) return { text: `No pierdas tu racha de ${n}`, strong: true };
  return { text: `Mantené tu racha: hoy suma la ${n + 1}`, strong: false };
}

// Tarjeta principal del atleta: la sesión de hoy (o el descanso) con su racha
export default function TodayCard({ todayBlock, streak, isStreakReady, isNewRecord, onOpen }: Props) {
  const message = streakMessage(streak, isNewRecord);
  const isRest = streak.todayStatus === "rest";
  const weekPct = streak.weekPlanned > 0 ? Math.round((streak.weekDone / streak.weekPlanned) * 100) : 0;
  const MessageIcon = isNewRecord ? Trophy : streak.todayStatus === "done" ? CheckCircle2 : isRest ? ShieldCheck : Flame;

  return (
    <div
      className="relative overflow-hidden rounded-[2rem] shadow-2xl transition-all duration-500 cursor-pointer group motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in motion-safe:duration-500 delay-100 fill-mode-both hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--signal-500)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--ink-950)]"
      onClick={() => todayBlock && onOpen(todayBlock)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && todayBlock) {
          e.preventDefault();
          onOpen(todayBlock);
        }
      }}
      role={todayBlock ? "button" : "region"}
      tabIndex={todayBlock ? 0 : -1}
      aria-label={todayBlock ? `Entrenamiento de hoy: ${todayBlock.sessionType}` : "Hoy es día de descanso"}
    >
      <div className={`absolute inset-0 bg-gradient-to-br ${todayBlock ? 'from-[var(--signal-600)] via-[var(--signal-500)] to-[var(--ink-900)]' : 'from-[var(--ink-800)] to-[var(--ink-900)]'}`}></div>
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:bg-white/20 transition-all duration-500"></div>

      <div className="relative p-8 sm:p-10 flex flex-col items-start h-full text-white">
        {/* RACHA + META SEMANAL */}
        {isStreakReady && (
          <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-3 mb-6 pb-5 border-b border-white/15 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500">
            <div className="flex items-center gap-3">
              <StreakCounter value={streak.current} status={streak.todayStatus} />
              <div className="leading-tight">
                <p className="text-xs font-bold uppercase tracking-wider text-white/90">
                  {streak.current === 1 ? "sesión seguida" : "sesiones seguidas"}
                </p>
                {streak.best > 0 && <p className="text-[11px] font-medium text-white/60">Mejor: {streak.best}</p>}
              </div>
            </div>
            {streak.weekPlanned > 0 && (
              <div className="min-w-[120px] flex-1 max-w-[180px]" aria-label={`Semana: ${streak.weekDone} de ${streak.weekPlanned} sesiones`}>
                <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-white/80 mb-1.5">
                  <span>Semana</span><span>{streak.weekDone}/{streak.weekPlanned}</span>
                </div>
                <div className="h-1.5 w-full bg-black/25 rounded-full overflow-hidden">
                  <div className="h-full bg-white rounded-full transition-all duration-700 ease-out" style={{ width: `${weekPct}%` }} />
                </div>
              </div>
            )}
            <p
              role="status"
              className={`w-full flex items-center gap-2 text-sm font-bold ${
                message.strong ? 'bg-black/25 border border-white/20 rounded-xl px-3 py-2 text-white' : 'text-white/85'
              }`}
            >
              <MessageIcon size={16} className="shrink-0" /> {message.text}
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 px-3 py-1.5 bg-black/20 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider mb-6 border border-white/10">
          {/* La llama queda reservada para la racha: la sesión activa usa la mancuerna */}
          {todayBlock ? <><Dumbbell size={14} className="text-white" /> Entrenamiento Activo</> : <><Activity size={14} className="text-[var(--pulse-500)]"/> Día de Recuperación</>}
        </div>

        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-3 leading-tight text-white drop-shadow-sm">
          {todayBlock ? todayBlock.sessionType : "Descanso Activo"}
        </h2>

        <p className="text-white/70 mb-8 text-sm sm:text-base font-medium max-w-sm">
          {todayBlock ? "Tus ejercicios, videos y parámetros están listos. A romperla." : "Aprovechá para hidratarte bien, estirar y prepararte mentalmente para la próxima sesión."}
        </p>

        {todayBlock && (
          <button tabIndex={-1} className="bg-white text-[var(--signal-600)] font-black py-4 px-8 rounded-2xl shadow-xl hover:bg-[var(--mist-100)] flex items-center justify-center gap-3 transition-all group-hover:px-10 active:scale-95">
            <Dumbbell size={20} /> {streak.todayStatus === "done" ? "Ver sesión" : "Iniciar Sesión"} <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
