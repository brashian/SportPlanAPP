import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { rovingIndex } from "../../../../utils/rovingFocus";
import { Activity, ArrowDown, ArrowUp, Flame, Minus } from "lucide-react";
import { FATIGUE_LABELS, type Athlete, type SessionFeedback } from "../../../../types/models";
import { useAthletePerformance } from "../../../../hooks/useAthletePerformance";
import { useAthleteTests } from "../../../../hooks/useAthleteTests";
import { computeStreak, toLocalIso, weekBounds } from "../../../../utils/streak";
import { adherence, effort, periodFor } from "../../../../utils/performance";
import { buildExerciseHistory, type ExerciseHistory } from "../../../../utils/exerciseHistory";
import { groupTests, type TestGroup } from "../../../../utils/athleteTests";
import { SkeletonCard } from "../../../ui/Skeleton";
import ExercisePerformanceList from "./ExercisePerformanceList";
import ExerciseHistoryModal from "./ExerciseHistoryModal";

interface Props {
  athlete: Athlete;
  feedbackByDate: Record<string, SessionFeedback>;
  isLoadingMacros: boolean;
}

const PERIODS: { weeks: number | null; label: string }[] = [
  { weeks: 4, label: "4 semanas" },
  { weeks: 12, label: "12 semanas" },
  { weeks: null, label: "Todo" },
];

const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)] mb-3">{icon} {title}</h3>
      {children}
    </section>
  );
}

// Diferencia contra el período anterior: flecha + texto (subir no es "bueno" ni "malo")
function Change({ now, before, label }: { now: number | null; before: number | null; label: string }) {
  if (now === null || before === null) return null;
  const diff = Math.round((now - before) * 10) / 10;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--mist-300)]">
      <Icon size={12} aria-hidden="true" /> {diff === 0 ? "Igual" : `${diff > 0 ? "+" : ""}${fmt(diff)}`} vs {label}
    </span>
  );
}

// Pestaña "Rendimiento": cumplimiento, esfuerzo y cómo viene cada ejercicio
export default function PerformanceTab({ athlete, feedbackByDate, isLoadingMacros }: Props) {
  const [weeks, setWeeks] = useState<number | null>(4);
  const { blocks, logsByDate, isLoading, loadError } = useAthletePerformance(athlete, weeks === null);
  const { tests } = useAthleteTests(athlete.id, athlete.coachId);
  const [openHistory, setOpenHistory] = useState<ExerciseHistory | null>(null);
  // Selector de período con teclado (patrón ARIA de radio buttons): las flechas eligen
  const periodRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const handlePeriodKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = rovingIndex(e.key, PERIODS.findIndex((p) => p.weeks === weeks), PERIODS.length);
    if (next === null) return;
    e.preventDefault();
    setWeeks(PERIODS[next].weeks);
    periodRefs.current[next]?.focus();
  };
  const today = toLocalIso(new Date());

  const completedDates = useMemo(
    () => new Set(Object.values(logsByDate).filter((l) => l.completed).map((l) => l.date)),
    [logsByDate],
  );
  const plannedDates = useMemo(() => blocks.map((b) => b.date), [blocks]);

  const summary = useMemo(() => {
    const period = periodFor(today, weeks);
    const feedback = Object.values(feedbackByDate);
    const { weekStart, weekEnd } = weekBounds(new Date());
    return {
      period,
      adherence: adherence(plannedDates, completedDates, period.start, period.end),
      effort: effort(feedback, period.start, period.end),
      prevEffort: period.prevStart && period.prevEnd ? effort(feedback, period.prevStart, period.prevEnd) : null,
      streak: computeStreak(plannedDates, completedDates, today, weekStart, weekEnd),
    };
  }, [today, weeks, feedbackByDate, plannedDates, completedDates]);

  const histories = useMemo(
    () => buildExerciseHistory(blocks, logsByDate, feedbackByDate, today),
    [blocks, logsByDate, feedbackByDate, today],
  );
  const testsByKey = useMemo(() => {
    const map = new Map<string, TestGroup>();
    groupTests(tests).filter((g) => g.kind === "fuerza").forEach((g) => map.set(g.key.replace(/^fuerza:/, ""), g));
    return map;
  }, [tests]);

  if (isLoadingMacros || isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-busy="true">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }
  if (loadError) {
    return (
      <p className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm font-medium">
        No se pudo cargar el rendimiento del atleta. Revisá la conexión y recargá.
      </p>
    );
  }

  const { adherence: adh, effort: eff, prevEffort, streak } = summary;
  const prevLabel = weeks ? `las ${weeks} semanas anteriores` : "";
  const fatigueLabel = eff.fatigue !== null ? FATIGUE_LABELS[Math.min(4, Math.max(0, Math.round(eff.fatigue) - 1))] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-medium text-[var(--mist-500)]">Lo que el atleta viene haciendo en sus rutinas y lo que cuenta en su feedback. Solo cuentan las sesiones hasta hoy.
          {weeks !== null && " Récords y mejor racha son de los últimos 6 meses; elegí «Todo» para ver el historial completo."}
        </p>
        <div role="radiogroup" aria-label="Período" onKeyDown={handlePeriodKey} className="flex gap-1 p-1 bg-[var(--ink-900)] border border-[var(--line-800)] rounded-xl shrink-0">
          {PERIODS.map((p, i) => (
            <button
              key={p.label}
              ref={(el) => { periodRefs.current[i] = el; }}
              role="radio"
              aria-checked={weeks === p.weeks}
              tabIndex={weeks === p.weeks ? 0 : -1}
              onClick={() => setWeeks(p.weeks)}
              className={`flex-1 sm:flex-none px-3 py-2 rounded-lg text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                weeks === p.weeks ? "bg-[var(--signal-500)] text-[var(--ink-950)]" : "text-[var(--mist-300)] hover:bg-[var(--ink-800)]"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card icon={<Flame size={16} className="text-[var(--signal-500)]" />} title="Cumplimiento">
          {adh.planned === 0 ? (
            <p className="text-sm text-[var(--mist-500)]">No hubo sesiones planificadas en este período.</p>
          ) : (
            <>
              <p className="font-display text-3xl font-bold text-[var(--mist-100)] leading-none">
                {adh.pct} %
                <span className="ml-2 text-sm font-sans font-semibold text-[var(--mist-300)]">{adh.done} de {adh.planned} sesiones</span>
              </p>
              <div className="h-2 w-full bg-[var(--ink-800)] rounded-full overflow-hidden mt-3" role="progressbar" aria-valuenow={adh.pct ?? 0} aria-valuemin={0} aria-valuemax={100} aria-label="Sesiones hechas">
                <div className="h-full bg-[var(--signal-500)] rounded-full" style={{ width: `${adh.pct}%` }} />
              </div>
            </>
          )}
          <p className="text-sm text-[var(--mist-300)] mt-3">
            Racha actual <strong className="text-[var(--mist-100)]">{streak.current}</strong> · Mejor <strong className="text-[var(--mist-100)]">{streak.best}</strong>
          </p>
        </Card>

        <Card icon={<Activity size={16} className="text-[var(--signal-500)]" />} title="Esfuerzo">
          {eff.count === 0 ? (
            <p className="text-sm text-[var(--mist-500)]">Sin feedback del atleta en este período.</p>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)]">RPE promedio</p>
                <p className="font-display text-3xl font-bold text-[var(--mist-100)] leading-tight">{eff.rpe !== null ? fmt(eff.rpe) : "-"}</p>
                <Change now={eff.rpe} before={prevEffort?.rpe ?? null} label={prevLabel} />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)]">Fatiga promedio</p>
                <p className="font-display text-3xl font-bold text-[var(--mist-100)] leading-tight">
                  {eff.fatigue !== null ? fmt(eff.fatigue) : "-"}
                  {fatigueLabel && <span className="ml-2 text-sm font-sans font-semibold text-[var(--mist-300)]">{fatigueLabel}</span>}
                </p>
                <Change now={eff.fatigue} before={prevEffort?.fatigue ?? null} label={prevLabel} />
              </div>
              <p className="col-span-2 text-xs text-[var(--mist-500)]">{eff.count} {eff.count === 1 ? "sesión" : "sesiones"} con feedback · fatiga de 1 (fresco) a 5 (agotado)</p>
            </div>
          )}
        </Card>
      </div>

      <ExercisePerformanceList
        histories={histories}
        testsByKey={testsByKey}
        periodStart={summary.period.start}
        periodEnd={summary.period.end}
        onOpen={setOpenHistory}
      />

      {openHistory && <ExerciseHistoryModal history={openHistory} onClose={() => setOpenHistory(null)} />}
    </div>
  );
}
