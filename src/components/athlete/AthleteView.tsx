import { useState, useMemo, useCallback, useEffect, Suspense } from "react";
import type { Athlete, DailyBlock } from "../../types/models";
import { Flame, ChevronDown, Calendar as CalendarIcon, Trophy, CheckCircle2, MessageSquare } from "lucide-react";
import { useSessionFeedback } from "../../hooks/useSessionFeedback";
import { useSessionLogs } from "../../hooks/useSessionLogs";
import { computeStreak, weekBounds } from "../../utils/streak";
import TodayCard from "./TodayCard";
import GlobalLoader from "../ui/GlobalLoader";
import { Skeleton } from "../ui/Skeleton";
import { lazyWithRetry } from "../../utils/lazyWithRetry";

const DailyRoutineModal = lazyWithRetry(() => import("./DailyRoutineModal"));

interface Props {
  athlete: Athlete;
  blocksByMesocycle: Record<string, DailyBlock[]>;
}

const getWeeksInRange = (start: string, end: string) => {
  const weeks = [];
  let current = new Date(start + "T12:00:00");
  const day = current.getDay();
  current.setDate(current.getDate() - day + (day === 0 ? -6 : 1));
  const endDate = new Date(end + "T12:00:00");
  let weekNum = 1;

  while (current <= endDate || current.getDay() !== 1) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      days.push(current.toISOString().split("T")[0]);
      current.setDate(current.getDate() + 1);
    }
    weeks.push({ label: `Semana ${weekNum}`, days });
    weekNum++;
    if (current > endDate) break;
  }
  return weeks;
};

const dayNamesShort = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

const getGroupColorClass = (groupId?: string) => {
  if (!groupId || groupId.trim() === "") return "bg-blue-500";
  const colors = ["bg-blue-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500", "bg-rose-500", "bg-cyan-500"];
  let hash = 0;
  for (let i = 0; i < groupId.length; i++) hash += groupId.charCodeAt(i);
  return colors[hash % colors.length];
};

export default function AthleteView({ athlete, blocksByMesocycle }: Props) {
  const { feedbackByDate, saveFeedback } = useSessionFeedback(athlete.id);
  const [selectedDailyBlock, setSelectedDailyBlock] = useState<DailyBlock | null>(null);
  const [completionTick, setCompletionTick] = useState(0);

  const closeDailyModal = useCallback(() => {
    setSelectedDailyBlock(null);
    setCompletionTick((t) => t + 1);
  }, []);

  const { todayStr, currentWeekDays } = useMemo(() => {
    const now = new Date();
    const tStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const weekDays = [];
    let tempDate = new Date();
    const currentDayOfWeek = tempDate.getDay();
    const diffToMonday = tempDate.getDate() - currentDayOfWeek + (currentDayOfWeek === 0 ? -6 : 1);
    tempDate.setDate(diffToMonday);

    for (let i = 0; i < 7; i++) {
      weekDays.push(new Date(tempDate));
      tempDate.setDate(tempDate.getDate() + 1);
    }
    return { todayStr: tStr, currentWeekDays: weekDays };
  }, []);

  const [expandedMesos, setExpandedMesos] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    athlete.macrocycles?.forEach(macro => {
      macro.mesocycles?.forEach(meso => {
        if (todayStr >= meso.startDate && todayStr <= meso.endDate) {
          initial[meso.id] = true;
        }
      });
    });
    return initial;
  });

  const blocksByDate = useMemo(() => {
    const map = new Map<string, DailyBlock>();
    Object.values(blocksByMesocycle).forEach(blocks => {
      blocks.forEach(b => map.set(b.date, b));
    });
    return map;
  }, [blocksByMesocycle]);

  const todayBlock = blocksByDate.get(todayStr) || null;

  // ── Progreso y racha ──────────────────────────────────────────────────────
  const { logsByDate, completedDates, isLoaded: areLogsLoaded, saveProgress, toggleSessionDone, publishStats } =
    useSessionLogs(athlete, blocksByDate);
  const isDone = (date: string) => completedDates.has(date);

  // Los bloques de mesociclos pasados llegan en segundo plano: la racha se muestra
  // recién cuando está todo, para no enseñar un número que después "salta"
  const allBlocksLoaded = (athlete.macrocycles || []).every((macro) =>
    (macro.mesocycles || []).every((meso) => blocksByMesocycle[meso.id] !== undefined));
  const isStreakReady = areLogsLoaded && allBlocksLoaded;

  const streak = useMemo(() => {
    const { weekStart, weekEnd } = weekBounds(new Date());
    return computeStreak(blocksByDate.keys(), completedDates, todayStr, weekStart, weekEnd);
  }, [blocksByDate, completedDates, todayStr]);

  useEffect(() => {
    if (isStreakReady) publishStats(streak);
  }, [isStreakReady, streak, publishStats]);

  // Récord: se festeja una sola vez por cada nueva mejor marca (se recuerda en el celular)
  const [isNewRecord, setIsNewRecord] = useState(false);
  useEffect(() => {
    if (!isStreakReady) return;
    const key = `sp_best_streak_${athlete.id}`;
    try {
      const seen = localStorage.getItem(key);
      // Primera vez con esta función: se toma el historial como punto de partida, sin festejo
      if (seen !== null && streak.current >= 2 && streak.current === streak.best && streak.best > Number(seen)) {
        setIsNewRecord(true);
      }
      if (seen === null || streak.best > Number(seen)) localStorage.setItem(key, String(streak.best));
    } catch {
      // localStorage no disponible: sin festejo de récord, no es crítico
    }
  }, [isStreakReady, streak.current, streak.best, athlete.id]);
  const nameDisplay = athlete.firstName ? athlete.firstName : (athlete.name?.split(' ')[0] || "Atleta");

  const toggleMeso = (id: string) => setExpandedMesos(prev => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="min-h-screen bg-[var(--ink-950)] text-[var(--mist-300)] font-sans selection:bg-[var(--signal-500)]/30">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[var(--signal-500)]/10 blur-[80px] rounded-full pointer-events-none z-0 will-change-transform"></div>

      <div className="relative z-10 max-w-3xl mx-auto p-4 sm:p-6 space-y-8 pb-24">

        <header className="flex items-center justify-between pt-4 motion-safe:animate-in motion-safe:slide-in-from-top-4 motion-safe:fade-in motion-safe:duration-500">
          <div>
            <p className="text-[var(--signal-500)] font-bold tracking-widest uppercase text-xs sm:text-sm">Hola de nuevo,</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--mist-100)] tracking-tight">{nameDisplay}.</h1>
          </div>
          <div className="w-14 h-14 bg-gradient-to-tr from-[var(--ink-800)] to-[var(--ink-900)] rounded-full flex items-center justify-center border border-[var(--line-800)] shadow-xl">
             <Trophy className="text-amber-400" size={24} />
          </div>
        </header>

        <TodayCard
          todayBlock={todayBlock}
          streak={streak}
          isStreakReady={isStreakReady}
          isNewRecord={isNewRecord}
          onOpen={setSelectedDailyBlock}
        />

        <div key={`week-${completionTick}`} className="bg-[var(--ink-900)]/60 backdrop-blur-xl border border-[var(--line-800)] rounded-3xl p-5 shadow-lg motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in motion-safe:duration-500 delay-200 fill-mode-both">
          <div className="flex justify-between items-center mb-4 px-2">
            <h3 className="font-display text-sm font-bold text-[var(--mist-300)] uppercase tracking-widest">Tu Semana</h3>
          </div>
          <div className="flex justify-between items-center gap-2">
            {currentWeekDays.map((d, i) => {
              const dateS = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              const isToday = dateS === todayStr;
              const blockForThisDay = blocksByDate.get(dateS);
              const isCompleted = !!blockForThisDay && isDone(dateS);

              return (
                <button
                  key={i}
                  onClick={() => blockForThisDay && setSelectedDailyBlock(blockForThisDay)}
                  disabled={!blockForThisDay}
                  aria-label={`${dayNamesShort[d.getDay()]} ${d.getDate()}${blockForThisDay ? `, Entrenamiento: ${blockForThisDay.sessionType}${isCompleted ? ' (completado)' : ''}` : ', Sin entrenamiento'}`}
                  className={`flex flex-col items-center p-3 rounded-2xl flex-1 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-900)]
                    ${blockForThisDay ? 'cursor-pointer hover:bg-[var(--ink-800)] active:scale-90 hover:-translate-y-1' : 'cursor-default opacity-50'}
                    ${isToday ? 'bg-[var(--signal-500)] shadow-lg shadow-[var(--signal-500)]/30 scale-105 ring-1 ring-[var(--signal-600)] opacity-100' : 'bg-transparent'}
                  `}
                >
                  <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${isToday ? 'text-white/80' : 'text-[var(--mist-500)]'}`}>{dayNamesShort[d.getDay()]}</span>
                  <span className={`text-lg sm:text-xl font-black mt-1 ${isToday ? 'text-white' : 'text-[var(--mist-100)]'}`}>{d.getDate()}</span>

                  <div className="mt-2 h-4 flex items-center justify-center gap-1">
                    {blockForThisDay && (
                      isCompleted ? (
                        <Flame size={14} aria-label="Sesión cumplida" className={isToday ? "text-white fill-white/60" : "text-amber-400 fill-amber-400/60"} />
                      ) : (
                        <div className={`w-1.5 h-1.5 rounded-full transition-all ${isToday ? 'bg-white shadow-[0_0_8px_white]' : 'bg-[var(--signal-500)]'}`}></div>
                      )
                    )}
                    {feedbackByDate[dateS] && (
                      <MessageSquare size={12} aria-label="Feedback enviado" className={isToday ? "text-white" : "text-[var(--mist-300)]"} />
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <div className="pt-4 motion-safe:animate-in motion-safe:slide-in-from-bottom-4 motion-safe:fade-in motion-safe:duration-500 delay-300 fill-mode-both">
          <div className="flex items-center gap-3 mb-6 px-2">
            <CalendarIcon className="text-[var(--signal-500)]" size={24}/>
            <h2 className="font-display text-2xl font-bold text-[var(--mist-100)] tracking-tight">Próximos Bloques</h2>
          </div>

          {!athlete.macrocycles || athlete.macrocycles.length === 0 ? (
            <div className="p-8 text-center border border-[var(--line-800)] rounded-[2rem] text-[var(--mist-500)] bg-[var(--ink-900)]/40 backdrop-blur-sm text-sm font-medium">
              Tu entrenador aún no ha programado bloques a futuro.
            </div>
          ) : (
            <div key={`calendar-${completionTick}`} className="space-y-6">
              {athlete.macrocycles.map((macro) => (
                <div key={macro.id} className="space-y-4">
                  <h3 className="text-xs font-black text-[var(--mist-500)] uppercase tracking-widest pl-4">{macro.name}</h3>

                  {[...(macro.mesocycles || [])].sort((a, b) => a.startDate.localeCompare(b.startDate)).map((meso) => {
                    const isOpen = expandedMesos[meso.id] || false;
                    const mesoWeeks = getWeeksInRange(meso.startDate, meso.endDate);

                    return (
                      <div key={meso.id} className="bg-[var(--ink-900)]/60 backdrop-blur-xl border border-[var(--line-800)] rounded-[2rem] overflow-hidden shadow-lg transition-all duration-500">

                        <button
                          onClick={() => toggleMeso(meso.id)}
                          aria-expanded={isOpen}
                          className="w-full p-6 flex justify-between items-center hover:bg-[var(--ink-800)]/60 transition-colors text-left active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] focus-visible:ring-inset rounded-[2rem]"
                        >
                          <div>
                            <h4 className="font-display font-bold text-[var(--mist-100)] text-xl leading-tight drop-shadow-sm">{meso.name}</h4>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--signal-500)] mt-1.5 inline-block">{meso.phase}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="hidden sm:inline-block text-xs font-bold text-[var(--mist-500)] bg-[var(--ink-950)]/50 px-3 py-1.5 rounded-full border border-[var(--line-800)]">
                              {meso.startDate.slice(5).replace('-','/')} - {meso.endDate.slice(5).replace('-','/')}
                            </span>
                            <div className={`p-2.5 rounded-full bg-[var(--ink-800)] border border-[var(--line-800)] text-[var(--mist-300)] transition-transform duration-500 ${isOpen ? 'rotate-180 bg-[var(--line-800)] text-[var(--mist-100)]' : ''}`}>
                              <ChevronDown size={18} />
                            </div>
                          </div>
                        </button>

                        {isOpen && (
                          <div className="p-4 sm:p-6 bg-[var(--ink-950)]/40 space-y-4 border-t border-[var(--line-800)] motion-safe:animate-in motion-safe:slide-in-from-top-4 motion-safe:duration-300">
                            {/* Mesociclo pasado cuyos bloques todavía llegan en segundo plano */}
                            {blocksByMesocycle[meso.id] === undefined ? (
                              <div className="space-y-4" aria-busy="true" aria-live="polite">
                                <Skeleton className="h-28 w-full" />
                                <Skeleton className="h-28 w-full" />
                              </div>
                            ) : mesoWeeks.map((week, idx) => (
                              <div key={idx} className="bg-[var(--ink-900)]/60 border border-[var(--line-800)] rounded-2xl p-4 sm:p-5">
                                <h5 className="text-[10px] font-bold text-[var(--mist-500)] uppercase tracking-widest mb-4 pl-1">{week.label}</h5>

                                <div className="grid grid-cols-7 gap-2 sm:gap-3">
                                  {week.days.map((dateStr) => {
                                    const d = new Date(dateStr + "T12:00:00");
                                    const isOutside = dateStr < meso.startDate || dateStr > meso.endDate;
                                    const block = blocksByDate.get(dateStr);
                                    const isToday = dateStr === todayStr;
                                    const isCompleted = !!block && isDone(dateStr);

                                    const groupIds = Array.from(new Set(block?.exercises?.map(e => e.groupId).filter(Boolean)));

                                    return (
                                      <button
                                        key={dateStr}
                                        onClick={() => block && setSelectedDailyBlock(block)}
                                        disabled={!block}
                                        aria-label={`${d.getDate()} de ${d.toLocaleString('es', { month: 'long' })}${block ? `, Sesión: ${block.sessionType}${isCompleted ? ' (completada)' : ''}` : ''}`}
                                        className={`flex flex-col items-center py-3 rounded-xl transition-all relative overflow-hidden group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-900)]
                                          ${isOutside ? 'opacity-20' : ''}
                                          ${block ? 'cursor-pointer hover:bg-[var(--ink-800)] active:scale-90' : 'cursor-default bg-transparent opacity-50'}
                                          ${isToday && block ? 'bg-[var(--signal-500)] shadow-lg shadow-[var(--signal-500)]/20 ring-1 ring-[var(--signal-600)] opacity-100' : block ? 'bg-[var(--ink-800)]/60 border border-[var(--line-800)] opacity-100' : ''}
                                        `}
                                      >
                                        <span className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider z-10 ${isToday && block ? 'text-white/80' : 'text-[var(--mist-500)]'}`}>{dayNamesShort[d.getDay()]}</span>
                                        <span className={`text-base sm:text-lg font-black z-10 mt-0.5 ${isToday && block ? 'text-white' : block ? 'text-[var(--mist-100)]' : 'text-[var(--mist-500)]/40'}`}>{d.getDate()}</span>

                                        <div className="mt-1.5 h-3 flex items-center justify-center gap-0.5 z-10 transition-all group-hover:scale-125">
                                          {block && (
                                            isCompleted ? (
                                              <CheckCircle2 size={12} className={isToday ? "text-white" : "text-[var(--pulse-500)]"} />
                                            ) : (
                                              <div className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-white shadow-[0_0_5px_white]' : 'bg-[var(--signal-500)]'}`}></div>
                                            )
                                          )}
                                          {feedbackByDate[dateStr] && (
                                            <MessageSquare size={10} aria-label="Feedback enviado" className={isToday ? "text-white" : "text-[var(--mist-300)]"} />
                                          )}
                                        </div>

                                        {block && groupIds.length > 0 && !isToday && (
                                          <div className="absolute bottom-0 left-0 right-0 h-1 flex opacity-80">
                                            {groupIds.map((g, i) => (
                                              <div key={i} className={`flex-1 ${getGroupColorClass(g)}`}></div>
                                            ))}
                                          </div>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedDailyBlock && (
        <Suspense fallback={<GlobalLoader />}>
          <DailyRoutineModal
            block={selectedDailyBlock}
            onClose={closeDailyModal}
            savedProgress={logsByDate[selectedDailyBlock.date]?.completedExerciseIds}
            savedSetIds={logsByDate[selectedDailyBlock.date]?.completedSetIds}
            onProgressChange={(ids, setIds) => saveProgress(selectedDailyBlock, ids, setIds)}
            isSessionDone={isDone(selectedDailyBlock.date)}
            onToggleSessionDone={() => toggleSessionDone(selectedDailyBlock)}
            streak={isStreakReady ? streak.current : undefined}
            feedback={feedbackByDate[selectedDailyBlock.date]}
            onSaveFeedback={(input) => saveFeedback({
              ...input,
              athleteId: athlete.id,
              coachId: athlete.coachId,
              mesocycleId: selectedDailyBlock.mesocycleId,
              blockId: selectedDailyBlock.id,
              date: selectedDailyBlock.date,
              sessionType: selectedDailyBlock.sessionType,
            })}
          />
        </Suspense>
      )}
    </div>
  );
}