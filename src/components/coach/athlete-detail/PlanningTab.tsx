import { Calendar, Plus } from "lucide-react";
import type { Athlete, DailyBlock, Mesocycle, SessionFeedback } from "../../../types/models";
import MonthlyRoutineManager from "../MonthlyRoutineManager";
import MacrocycleCard from "./MacrocycleCard";
import type { usePlanningForms } from "./hooks/usePlanningForms";
import type { useBlockCalendar } from "./hooks/useBlockCalendar";
import type { useRoutineInjection } from "./hooks/useRoutineInjection";

interface Props {
  athlete: Athlete;
  athleteName: string;
  isLoadingMacros: boolean;
  feedbackByDate: Record<string, SessionFeedback>;
  forms: ReturnType<typeof usePlanningForms>;
  calendar: ReturnType<typeof useBlockCalendar>;
  injection: ReturnType<typeof useRoutineInjection>;
  onMarkSeen: (date: string) => void;
  onError: (message: string) => void;
  onDeleteMacro: (macroId: string) => void;
  onDeleteMeso: (macroId: string, mesoId: string) => void;
}

// Pestaña "Planificación": macrociclos con su calendario y las rutinas mensuales
export default function PlanningTab({
  athlete, athleteName, isLoadingMacros, feedbackByDate, forms, calendar, injection,
  onMarkSeen, onError, onDeleteMacro, onDeleteMeso,
}: Props) {
  const openDay = (meso: Mesocycle, date: string, dayName: string, existingBlock?: DailyBlock) => {
    calendar.handleOpenBlockModal(meso.id, date, dayName, existingBlock);
    onMarkSeen(date);
  };

  return (
    <div role="tabpanel" id="athlete-panel-planificacion" aria-labelledby="athlete-tab-planificacion" className="space-y-8">
      <div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--mist-100)] uppercase tracking-wide flex items-center gap-2">
              <Calendar className="text-[var(--signal-500)]" size={24} /> Planificación de Temporada
            </h2>
            <p className="text-sm font-medium text-[var(--mist-500)] mt-1">Estructurá los macrociclos y bloques diarios del atleta.</p>
          </div>
          <button onClick={() => forms.openMacroModal()} className="w-full sm:w-auto bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] px-6 py-3.5 rounded-2xl text-sm font-display font-bold uppercase tracking-wide transition-all active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]">
            <Plus size={18} /> Nuevo Macrociclo
          </button>
        </div>

        {isLoadingMacros ? (
          <div className="space-y-4" aria-live="polite" aria-busy="true">
            {[0, 1].map(i => (
              <div key={i} className="border border-[var(--line-800)] bg-[var(--ink-900)] rounded-3xl p-6 animate-pulse motion-reduce:animate-none">
                <div className="h-5 w-48 bg-[var(--ink-800)] rounded mb-3" />
                <div className="h-3 w-64 bg-[var(--ink-800)] rounded" />
              </div>
            ))}
          </div>
        ) : !athlete.macrocycles || athlete.macrocycles.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-[var(--line-800)] rounded-3xl bg-[var(--ink-900)]/50 flex flex-col items-center">
            <Calendar size={48} className="text-[var(--mist-500)] mb-4" />
            <p className="text-lg font-bold text-[var(--mist-100)]">Aún no hay planificación creada.</p>
            <p className="text-sm text-[var(--mist-500)] mt-1 max-w-sm">Organizá el año de tu atleta agregando el primer macrociclo.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {athlete.macrocycles.map((macro) => (
              <MacrocycleCard
                key={macro.id}
                macro={macro}
                blocksByMesocycle={calendar.blocksByMesocycle}
                feedbackByDate={feedbackByDate}
                athleteName={athleteName}
                onPdfError={onError}
                activeViewMesoId={calendar.activeViewMesoId}
                isLoadingBlocks={calendar.isLoadingBlocks}
                onEdit={() => forms.openMacroModal(macro)}
                onDelete={() => onDeleteMacro(macro.id)}
                onAddMeso={() => forms.openMesoModal(macro.id)}
                onEditMeso={(meso) => forms.openMesoModal(macro.id, meso)}
                onDeleteMeso={(meso) => onDeleteMeso(macro.id, meso.id)}
                onPasteTemplate={injection.openPasteTemplate}
                onToggleCalendar={(meso) => calendar.handleViewBlocks(meso.id)}
                onOpenDay={openDay}
              />
            ))}
          </div>
        )}
      </div>

      <MonthlyRoutineManager
        athleteId={athlete.id}
        coachId={athlete.coachId}
        athleteName={athleteName}
        onPdfError={onError}
        templates={injection.templates}
        monthlyRoutines={injection.monthlyRoutines}
        onInjectRequest={injection.openInjectRoutine}
        onSaveAthleteRoutine={injection.saveRoutine}
        onUpdateAthleteRoutine={injection.updateRoutine}
        onDeleteAthleteRoutine={injection.deleteRoutine}
      />
    </div>
  );
}
