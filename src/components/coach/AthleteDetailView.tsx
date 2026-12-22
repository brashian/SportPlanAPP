import React, { useEffect, useState, useCallback, useMemo, Suspense } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../../firebase";
import type { Athlete, AthleteInput, Mesocycle, MesocyclePhase, Macrocycle } from "../../types/models";
import { Calendar, UserRound, ClipboardList, TrendingUp } from "lucide-react";
import Toast, { type ToastState } from "../shared/Toast";
import ConfirmDeleteModal from "../shared/ConfirmDeleteModal";
import AthleteHeader from "./athlete-detail/AthleteHeader";
import PlanningTab from "./athlete-detail/PlanningTab";
import AthleteNotFound from "./athlete-detail/AthleteNotFound";
import MacrocycleFormModal from "./athlete-detail/MacrocycleFormModal";
import MesocycleFormModal from "./athlete-detail/MesocycleFormModal";
import EditAthleteModal from "./athlete-detail/EditAthleteModal";
import AthleteTabs, { type AthleteTab } from "./athlete-detail/AthleteTabs";
import ProfileTab from "./athlete-detail/ProfileTab";
import { athleteToForm, EMPTY_ATHLETE_FORM, formToAthleteInput } from "./athlete-detail/athleteForm";
import { collectExerciseNames } from "../shared/exercise/exerciseNames";
import PasteTemplateModal from "./athlete-detail/PasteTemplateModal";
import InjectRoutineModal from "./athlete-detail/InjectRoutineModal";
import GlobalLoader from "../ui/GlobalLoader";
import { SkeletonCard } from "../ui/Skeleton";
import AthleteDetailSkeleton from "./athlete-detail/AthleteDetailSkeleton";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import { sortMesosByStart } from "./athlete-detail/dateHelpers";
import { usePlanningForms } from "./athlete-detail/hooks/usePlanningForms";
import { useBlockCalendar } from "./athlete-detail/hooks/useBlockCalendar";
import { useRoutineInjection } from "./athlete-detail/hooks/useRoutineInjection";
import type { AthleteFormData } from "./athlete-detail/types";
import RecentFeedbackCard from "./athlete-detail/RecentFeedbackCard";
import { useSessionFeedback } from "../../hooks/useSessionFeedback";
import { useAthleteStats } from "../../hooks/useAthleteStats";

// El editor trae Quill (~240 kB): se descarga recién al abrir "Cargar Sesión" / "Editar"
const DailyBlockEditorModal = lazyWithRetry(() => import("./athlete-detail/DailyBlockEditorModal"));

// Las pestañas de rendimiento y testeos se descargan recién al abrirlas
const TestsTab = lazyWithRetry(() => import("./athlete-detail/TestsTab"));
const PerformanceTab = lazyWithRetry(() => import("./athlete-detail/performance/PerformanceTab"));

type TabId = "planificacion" | "rendimiento" | "testeos" | "perfil";
const TABS: AthleteTab<TabId>[] = [
  { id: "planificacion", label: "Planificación", icon: <Calendar size={16} /> },
  { id: "rendimiento", label: "Rendimiento", icon: <TrendingUp size={16} /> },
  { id: "testeos", label: "Testeos", icon: <ClipboardList size={16} /> },
  { id: "perfil", label: "Perfil", icon: <UserRound size={16} /> },
];

interface AthleteDetailViewProps {
  athletes: Athlete[];
  // true mientras CoachApp sigue trayendo la lista (ej. se entró directo a /athletes/:id)
  isLoadingAthletes: boolean;
  onLoadMacrocycles: (athleteId: string, macros: Macrocycle[]) => void;
  onCreateMacrocycle: (athleteId: string, data: { name: string; startDate: string; endDate: string }) => void;
  onUpdateMacrocycle: (macrocycleId: string, data: { name: string; startDate: string; endDate: string }) => Promise<void>;
  onDeleteMacrocycle: (macrocycleId: string, athleteId: string) => void;
  onCreateMesocycle: (macrocycleId: string, data: { name: string; phase: MesocyclePhase; startDate: string; endDate: string }) => void;
  onUpdateMesocycle: (mesocycleId: string, data: { name: string; phase: MesocyclePhase; startDate: string; endDate: string }) => Promise<void>;
  onDeleteMesocycle: (macrocycleId: string, mesocycleId: string) => void;
  // Sin UI por ahora (los mesociclos se muestran ordenados por fecha); se mantiene para un futuro drag & drop
  onReorderMesocycles: (macrocycleId: string, reordered: Mesocycle[]) => void;
  onUpdateAthlete: (athleteId: string, data: AthleteInput) => Promise<void>;
  onDeleteAthlete: (athleteId: string) => Promise<boolean>;
}

export default function AthleteDetailView({
  athletes, isLoadingAthletes, onLoadMacrocycles, onCreateMacrocycle, onUpdateMacrocycle, onDeleteMacrocycle,
  onCreateMesocycle, onUpdateMesocycle, onDeleteMesocycle, onUpdateAthlete, onDeleteAthlete
}: AthleteDetailViewProps) {
  const { athleteId } = useParams<{ athleteId: string }>();
  const navigate = useNavigate();
  const athlete = athletes.find((a) => a.id === athleteId);
  const [isLoadingMacros, setIsLoadingMacros] = useState(true);

  const [isEditAthleteModalOpen, setIsEditAthleteModalOpen] = useState(false);
  const [athleteFormData, setAthleteFormData] = useState<AthleteFormData>(EMPTY_ATHLETE_FORM);
  // Pestaña activa en la URL (?tab=perfil): el botón "atrás" y los links la respetan
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: TabId = TABS.some((t) => t.id === searchParams.get("tab")) ? (searchParams.get("tab") as TabId) : "planificacion";
  const changeTab = (id: TabId) => setSearchParams(id === "planificacion" ? {} : { tab: id }, { replace: true });

  const [athleteToDelete, setAthleteToDelete] = useState(false);
  const [macroToDelete, setMacroToDelete] = useState<string | null>(null);
  const [mesoToDelete, setMesoToDelete] = useState<{ macroId: string; mesoId: string } | null>(null);
  // Un único "guardando..." compartido por todos los modales de esta vista
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [toast, setToast] = useState<ToastState | null>(null);
  const showToast = useCallback((type: ToastState['type'], message: string) => setToast({ type, message }), []);
  // Referencia estable: si cambiara en cada render, el temporizador del Toast se reiniciaría sin parar
  const dismissToast = useCallback(() => setToast(null), []);

  const forms = usePlanningForms({
    athlete, athleteId, isSubmitting, setIsSubmitting, showToast,
    onCreateMacrocycle, onUpdateMacrocycle, onCreateMesocycle, onUpdateMesocycle,
  });
  const calendar = useBlockCalendar({
    isSubmitting, setIsSubmitting, showToast,
    owner: athlete ? { coachId: athlete.coachId, athleteId: athlete.id } : undefined,
  });
  const injection = useRoutineInjection({
    athlete, athleteId, setIsSubmitting, showToast,
    blocksByMesocycle: calendar.blocksByMesocycle,
    setBlocksByMesocycle: calendar.setBlocksByMesocycle,
    handleViewBlocks: calendar.handleViewBlocks,
  });
  // Nombres de ejercicios ya usados (plantillas, rutinas y sesiones cargadas) para sugerir en el editor
  const exerciseNameSuggestions = useMemo(() => collectExerciseNames([
    ...injection.templates.flatMap((t) => t.days.map((d) => d.exercises)),
    ...injection.monthlyRoutines.flatMap((r) => r.days.map((d) => d.exercises)),
    ...Object.values(calendar.blocksByMesocycle).flat().map((b) => b.exercises),
  ]), [injection.templates, injection.monthlyRoutines, calendar.blocksByMesocycle]);
  // Feedback que el atleta envía de cada sesión (se marca como visto al abrirlo)
  const { feedbackByDate, markSeen } = useSessionFeedback(athlete ? athleteId : undefined, athlete?.coachId);
  // Racha del atleta (la publica su app)
  const athleteStats = useAthleteStats(athlete ? athleteId : undefined);

  // ── Perfil del atleta ──────────────────────────────────────────────────────

  const handleOpenEditAthlete = () => {
    if (!athlete) return;
    setAthleteFormData(athleteToForm(athlete));
    setIsEditAthleteModalOpen(true);
  };

  const handleAthleteEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!athlete) return;
    setIsSubmitting(true);
    try {
      await onUpdateAthlete(athlete.id, formToAthleteInput(athleteFormData));
      setIsEditAthleteModalOpen(false);
      showToast('success', 'Perfil actualizado.');
    } catch (e) {
      showToast('error', 'No se pudo actualizar el perfil.');
    } finally { setIsSubmitting(false); }
  };

  // ── Confirmaciones de borrado ──────────────────────────────────────────────

  const confirmDeleteAthlete = async () => {
    if (!athlete) return;
    setIsSubmitting(true);
    const success = await onDeleteAthlete(athlete.id);
    if (success) navigate("/athletes");
    else showToast('error', 'No se pudo eliminar al atleta.');
    setIsSubmitting(false);
    setAthleteToDelete(false);
  };

  // Con try/catch: si onDeleteMacrocycle rechaza, el spinner no queda girando y se avisa del error
  const confirmDeleteMacro = async () => {
    if (!macroToDelete || !athlete) return;
    setIsSubmitting(true);
    try {
      await onDeleteMacrocycle(macroToDelete, athlete.id);
      setMacroToDelete(null);
      showToast('success', 'Macrociclo eliminado.');
    } catch (e) {
      showToast('error', 'No se pudo eliminar el macrociclo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteMeso = async () => {
    if (!mesoToDelete) return;
    setIsSubmitting(true);
    try {
      await onDeleteMesocycle(mesoToDelete.macroId, mesoToDelete.mesoId);
      setMesoToDelete(null);
      showToast('success', 'Mesociclo eliminado.');
    } catch (e) {
      showToast('error', 'No se pudo eliminar el mesociclo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Carga de macrociclos ───────────────────────────────────────────────────

  useEffect(() => {
    // Descarta respuestas de un atleta anterior si el coach navega rápido entre perfiles
    let cancelled = false;
    async function fetchMacrocycles() {
      // Esperamos a que exista el atleta en la lista: si no, onLoadMacrocycles no tendría dónde guardarlos
      if (!athleteId || isLoadingAthletes) return;
      setIsLoadingMacros(true);
      try {
        const q = query(collection(db, "macrocycles"), where("athleteId", "==", athleteId));
        const snapshot = await getDocs(q);
        const fetchedMacros: Macrocycle[] = [];
        snapshot.forEach((doc) => fetchedMacros.push(doc.data() as Macrocycle));
        fetchedMacros.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
        if (cancelled) return;
        onLoadMacrocycles(athleteId, fetchedMacros);
      } catch (error) {
        if (cancelled) return;
        console.error(error);
        showToast('error', 'No se pudo cargar la planificación del atleta.');
      }
      finally { if (!cancelled) setIsLoadingMacros(false); }
    }
    fetchMacrocycles();
    return () => { cancelled = true; };
  }, [athleteId, isLoadingAthletes]);

  // ── Lista de atletas todavía en camino ──────────────────────────────────────
  if (isLoadingAthletes) return <AthleteDetailSkeleton />;

  // La lista ya terminó de cargar: si el id no está, el atleta no existe (no está "cargando")
  if (!athlete) return <AthleteNotFound />;

  const fullName = athlete.firstName ? `${athlete.firstName} ${athlete.lastName}` : athlete.name;
  const allMesosForDropdown = athlete.macrocycles?.flatMap(m => sortMesosByStart(m.mesocycles).map(meso => ({ ...meso, macroName: m.name }))) || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">

      <AthleteHeader
        fullName={fullName}
        sport={athlete.sport}
        stats={athleteStats}
        onEdit={handleOpenEditAthlete}
        onDelete={() => setAthleteToDelete(true)}
      />

      <RecentFeedbackCard feedbackByDate={feedbackByDate} onSeen={markSeen} />

      <AthleteTabs tabs={TABS} active={tab} onChange={changeTab} />

      {tab === "perfil" ? (
        <div role="tabpanel" id="athlete-panel-perfil" aria-labelledby="athlete-tab-perfil">
          <ProfileTab athlete={athlete} onEdit={handleOpenEditAthlete} />
        </div>
      ) : tab === "rendimiento" ? (
        <div role="tabpanel" id="athlete-panel-rendimiento" aria-labelledby="athlete-tab-rendimiento">
          <Suspense fallback={<SkeletonCard />}>
            <PerformanceTab athlete={athlete} feedbackByDate={feedbackByDate} isLoadingMacros={isLoadingMacros} />
          </Suspense>
        </div>
      ) : tab === "testeos" ? (
        <div role="tabpanel" id="athlete-panel-testeos" aria-labelledby="athlete-tab-testeos">
          <Suspense fallback={<SkeletonCard />}>
            <TestsTab athlete={athlete} onToast={showToast} />
          </Suspense>
        </div>
      ) : (
        <PlanningTab
          athlete={athlete}
          athleteName={fullName || "Atleta"}
          isLoadingMacros={isLoadingMacros}
          feedbackByDate={feedbackByDate}
          forms={forms}
          calendar={calendar}
          injection={injection}
          onMarkSeen={markSeen}
          onError={(message) => showToast('error', message)}
          onDeleteMacro={setMacroToDelete}
          onDeleteMeso={(macroId, mesoId) => setMesoToDelete({ macroId, mesoId })}
        />
      )}

      {/* MODALES */}
      {injection.isImportModalOpen && injection.importMeso && (
        <PasteTemplateModal
          templates={injection.templates}
          monthlyRoutines={injection.monthlyRoutines}
          selectedTemplateId={injection.selectedTemplate}
          onSelectTemplate={injection.selectTemplate}
          dayMapping={injection.dayMapping}
          onDayMappingChange={injection.changeDayMapping}
          error={injection.injectError}
          isSubmitting={isSubmitting}
          onSubmit={injection.handleImportSubmit}
          onClose={() => injection.setIsImportModalOpen(false)}
        />
      )}

      {injection.globalImportRoutine && (
        <InjectRoutineModal
          routine={injection.globalImportRoutine}
          mesocycleOptions={allMesosForDropdown}
          targetMesoId={injection.globalTargetMesoId}
          onSelectTargetMeso={injection.selectTargetMeso}
          dayMapping={injection.dayMapping}
          onDayMappingChange={injection.changeDayMapping}
          error={injection.injectError}
          isSubmitting={isSubmitting}
          onSubmit={injection.handleGlobalImportSubmit}
          onClose={injection.closeInjectRoutine}
        />
      )}

      {forms.isMacroModalOpen && (
        <MacrocycleFormModal
          isEditing={!!forms.editingMacroId}
          formData={forms.macroFormData}
          onChange={forms.setMacroFormData}
          error={forms.macroFormError}
          isSubmitting={isSubmitting}
          onSubmit={forms.handleMacroSubmit}
          onClose={forms.closeMacroModal}
        />
      )}

      {forms.isMesoModalOpen && (
        <MesocycleFormModal
          isEditing={!!forms.editingMesoId}
          parentMacro={forms.activeMacro}
          formData={forms.mesoFormData}
          onChange={forms.setMesoFormData}
          error={forms.mesoFormError}
          isSubmitting={isSubmitting}
          onSubmit={forms.handleMesoSubmit}
          onClose={forms.closeMesoModal}
        />
      )}

      {/* EDITOR DE BLOQUES DIARIOS */}
      {calendar.isBlockModalOpen && calendar.activeBlockContext && (
        <Suspense fallback={<GlobalLoader message="Abriendo editor..." />}>
          <DailyBlockEditorModal
            context={calendar.activeBlockContext}
            formData={calendar.blockFormData}
            setFormData={calendar.setBlockFormData}
            isSubmitting={isSubmitting}
            onSubmit={calendar.handleBlockSubmit}
            onClose={() => calendar.setIsBlockModalOpen(false)}
            feedback={feedbackByDate[calendar.activeBlockContext.date]}
            nameSuggestions={exerciseNameSuggestions}
            coachId={athlete.coachId}
          />
        </Suspense>
      )}

      {isEditAthleteModalOpen && (
        <EditAthleteModal
          formData={athleteFormData}
          onChange={setAthleteFormData}
          isSubmitting={isSubmitting}
          onSubmit={handleAthleteEditSubmit}
          onClose={() => setIsEditAthleteModalOpen(false)}
        />
      )}

      {athleteToDelete && (
        <ConfirmDeleteModal
          labelledBy="delete-athlete-title"
          title="¿Eliminar Atleta?"
          message="Se borrará toda su planificación, rutinas, testeos, progreso y feedback de forma definitiva."
          isSubmitting={isSubmitting}
          onConfirm={confirmDeleteAthlete}
          onClose={() => setAthleteToDelete(false)}
        />
      )}

      {macroToDelete && (
        <ConfirmDeleteModal
          labelledBy="delete-macro-title"
          title="¿Borrar Macrociclo?"
          message="Se perderán todos los mesociclos y días de entrenamiento cargados."
          isSubmitting={isSubmitting}
          onConfirm={confirmDeleteMacro}
          onClose={() => setMacroToDelete(null)}
        />
      )}

      {mesoToDelete && (
        <ConfirmDeleteModal
          labelledBy="delete-meso-title"
          title="¿Eliminar Mesociclo?"
          message="Los días de entrenamiento de este bloque desaparecerán del calendario."
          isSubmitting={isSubmitting}
          onConfirm={confirmDeleteMeso}
          onClose={() => setMesoToDelete(null)}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />

    </div>
  );
}
