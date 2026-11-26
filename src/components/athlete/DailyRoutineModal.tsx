import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import type { DailyBlock, SessionFeedback } from '../../types/models';
import { X, Flame, Dumbbell, Trophy, Check, Download, Loader2, MessageSquare } from 'lucide-react';
import SessionFeedbackForm, { buildExerciseFeedback, type FeedbackDraft, type FeedbackInput } from './SessionFeedbackForm';
import type { SaveFeedbackResult } from '../../hooks/useSessionFeedback';
import Toast, { type ToastState } from '../shared/Toast';
import ExerciseCard, { formatWeight } from './routine/ExerciseCard';
import RestTimer from './routine/RestTimer';
import { useRoutineSession } from './routine/useRoutineSession';
import SessionSummary from './routine/SessionSummary';
import { computeSessionStats } from './routine/sessionStats';
import { beep, vibrate } from '../../utils/haptics';
import { useWakeLock } from '../../hooks/useWakeLock';

interface Props {
  block: DailyBlock;
  onClose: () => void;
  // Feedback ya enviado para este día (si existe, el formulario se precarga para editarlo)
  feedback?: SessionFeedback;
  onSaveFeedback: (input: FeedbackInput & { completedExerciseIds: string[] }) => Promise<SaveFeedbackResult>;
  // Progreso guardado en Firestore (se usa si este celular no tiene uno propio)
  savedProgress?: string[];
  savedSetIds?: string[];
  // Cada cambio de tildes (lo guarda AthleteView para la racha y Firestore)
  onProgressChange?: (completedExerciseIds: string[], completedSetIds: string[]) => void;
  // Sesiones sin ejercicios: se marcan como hechas a mano
  isSessionDone?: boolean;
  onToggleSessionDone?: () => void;
  // Racha actual (se muestra en el resumen de fin de sesión)
  streak?: number;
}

// Selector estándar de elementos enfocables, para el focus trap
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';


// ── Componente principal ─────────────────────────────────────────────────────

export default function DailyRoutineModal({
  block, onClose, feedback, onSaveFeedback, savedProgress, savedSetIds, onProgressChange, isSessionDone, onToggleSessionDone, streak,
}: Props) {
  // "routine": la rutina del día · "feedback": el formulario para el coach · "summary": fin de sesión
  const [view, setView] = useState<'routine' | 'feedback' | 'summary'>('routine');
  // El formulario completo vuelve a la vista desde la que se abrió
  const [feedbackFrom, setFeedbackFrom] = useState<'routine' | 'summary'>('routine');
  const [feedbackDraft, setFeedbackDraft] = useState<FeedbackDraft | undefined>(undefined);
  const [celebrate, setCelebrate] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  // Referencia estable: si cambiara en cada render, el temporizador del Toast se reiniciaría sin parar
  const dismissToast = useCallback(() => setToast(null), []);
  // Tildes por ejercicio y por serie, cronómetro de descanso y apertura del siguiente ejercicio
  const { exercises, progress, openSetsIds, toggleSet, toggleExercise, toggleSetsOpen, timer, soundOn, toggleSound } =
    useRoutineSession({ block, savedProgress, savedSetIds, onProgressChange });
  const completedExercises = progress.exercises;
  const stats = useMemo(() => computeSessionStats(exercises, progress), [exercises, progress]);

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // En el gimnasio la pantalla no se apaga mientras la rutina está abierta
  useWakeLock(view === 'routine' && !isClosing);

  // Cierre animado: espera a que termine la transición antes de desmontar
  const requestClose = useCallback(() => {
    setIsClosing(true);
    window.setTimeout(onClose, 220);
  }, [onClose]);

  // BUGFIX (foco): `requestClose` se recrea en cada render porque depende de
  // `onClose`, que el padre suele pasar como arrow function inline (nueva
  // identidad por render). Como el useEffect de más abajo dependía de
  // [requestClose], el focus-trap se desmontaba y volvía a montar en cada
  // render del padre — devolviendo el foco al elemento anterior a mitad de
  // interacción (ej. mientras el atleta tildaba ejercicios). Guardamos la
  // versión más reciente en un ref y dejamos que el efecto de montaje se
  // ejecute una sola vez, sin depender de la identidad de la función.
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  }, [requestClose]);

  // Bloqueo de scroll del body + focus trap + Escape + devolución de foco al cerrar
  useEffect(() => {
    previouslyFocused.current = document.activeElement as HTMLElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusablesIn = () =>
      modalRef.current ? Array.from(modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    const firstFocusable = focusablesIn()[0];
    firstFocusable?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestCloseRef.current();
        return;
      }
      if (e.key !== 'Tab') return;

      const focusables = focusablesIn();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus();
    };
    // Montaje único a propósito: ver comentario de requestCloseRef arriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fin de sesión: salta solo cuando la sesión PASA a completa con la rutina abierta
  // (si ya estaba completa al abrir, no se repite el festejo)
  const isComplete = stats.totalExercises > 0 ? stats.exercisesDone === stats.totalExercises : !!isSessionDone;
  const wasComplete = useRef(isComplete);
  const skipRest = timer.skip;
  useEffect(() => {
    const was = wasComplete.current;
    wasComplete.current = isComplete;
    if (was || !isComplete) return;
    skipRest();
    setCelebrate(true);
    setView('summary');
    vibrate([60, 40, 60, 40, 140]);
    if (soundOn) beep();
  }, [isComplete, skipRest, soundOn]);

  const openSummary = () => {
    timer.skip();
    setCelebrate(false);
    setView('summary');
  };

  const openFeedback = (from: 'routine' | 'summary', draft?: FeedbackDraft) => {
    setFeedbackFrom(from);
    setFeedbackDraft(draft);
    setView('feedback');
  };

  const toggleVideo = useCallback((id: string) => {
    setPlayingVideoId(prev => (prev === id ? null : id));
  }, []);

  const totalExercises = block.exercises?.length || 0;
  const completedCount = completedExercises.length;
  const progressPercentage = totalExercises === 0 ? 0 : Math.round((completedCount / totalExercises) * 100);

  // html2pdf.js pesa ~350kb: lo cargamos solo cuando el usuario realmente pide el PDF,
  // en vez de sumarlo al bundle inicial del modal.
  const handleDownloadPDF = async () => {
    const element = printRef.current;
    if (!element) return;
    setIsGeneratingPdf(true);
    try {
      const { default: html2pdf } = await import('html2pdf.js');
      const opt = {
        margin: 15,
        filename: `Entrenamiento_${block.date}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
      };
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 bg-[var(--ink-950)]/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4 z-[100] transition-opacity duration-200 ${
        isClosing ? 'opacity-0' : 'opacity-100 animate-in fade-in duration-300'
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      {/* OCULTO: Contenedor para exportar a PDF. A propósito queda blanco/negro
          (no sigue el tema ink/mist/signal): es lo que se imprime, y un PDF de
          entrenamiento se lee mejor y ahorra tinta en blanco y negro clásico. */}
      <div className="hidden">
        <div ref={printRef} className="bg-white text-black p-8" style={{ width: '210mm', minHeight: '297mm' }}>
          <div className="border-b-4 border-blue-600 pb-4 mb-8 flex justify-between items-end">
            <div>
              <h1 className="text-4xl font-black uppercase tracking-tight">{block.sessionType}</h1>
              <p className="text-gray-500 mt-2 font-medium">Fecha: {block.date.split("-").reverse().join("/")} | Volumen: {block.volume}</p>
            </div>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-sm uppercase text-gray-600">
                <th className="p-3 font-bold w-16 text-center">BLQ</th>
                <th className="p-3 font-bold">Ejercicio</th>
                <th className="p-3 font-bold">Series x Reps</th>
                <th className="p-3 font-bold">Carga</th>
              </tr>
            </thead>
            <tbody>
              {exercises.map((ex) => (
                <tr key={ex.id} className="border-b border-gray-200">
                  <td className="p-3 font-bold text-center text-blue-600">{ex.groupId || "-"}</td>
                  <td className="p-3 font-medium text-gray-800">{ex.name}</td>
                  <td className="p-3 text-gray-600 font-semibold">{ex.sets ? `${ex.sets} x ${ex.reps}` : ex.reps}</td>
                  <td className="p-3 text-gray-600 font-semibold">{formatWeight(ex.weight) || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="routine-modal-title"
        className={`bg-[var(--ink-950)] w-full max-w-3xl sm:rounded-3xl rounded-t-3xl shadow-2xl flex flex-col h-[95dvh] sm:h-auto sm:max-h-[90vh] border border-[var(--line-800)] transition-all duration-200 ${
          isClosing
            ? 'opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95'
            : 'opacity-100 animate-in slide-in-from-bottom-full sm:slide-in-from-bottom-8 duration-300'
        }`}
      >
        {/* HEADER MODAL */}
        <div className="shrink-0 bg-gradient-to-r from-[var(--ink-900)] to-[var(--ink-850)] p-5 sm:p-6 flex justify-between items-start text-white relative overflow-hidden sm:rounded-t-3xl rounded-t-3xl border-b border-[var(--line-800)]">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-[var(--signal-500)] opacity-10 rounded-full blur-2xl"></div>
          <div className="relative z-10 w-full">
            <div className="flex justify-between items-center w-full mb-3">
              <div className="flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-bold uppercase tracking-wider">
                <Flame size={14} className="text-[var(--signal-500)]" />
                {block.volume}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleDownloadPDF}
                  disabled={isGeneratingPdf}
                  aria-label={isGeneratingPdf ? "Generando PDF, por favor espera" : "Descargar rutina en PDF"}
                  className="bg-[var(--signal-500)] hover:bg-[var(--signal-600)] disabled:opacity-70 disabled:cursor-wait p-1.5 sm:px-3 sm:py-1.5 rounded-full sm:rounded-lg transition-colors flex items-center gap-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]/60"
                >
                  {isGeneratingPdf ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
                  <span className="hidden sm:inline">{isGeneratingPdf ? "Armando..." : "Descargar PDF"}</span>
                </button>
                <button
                  onClick={requestClose}
                  aria-label="Cerrar rutina"
                  className="bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
            <h2 id="routine-modal-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{block.sessionType}</h2>
          </div>
        </div>

        {view === 'summary' ? (
          <SessionSummary
            stats={stats}
            streak={streak}
            celebrate={celebrate}
            existing={feedback}
            onSendQuick={(draft) => onSaveFeedback({
              ...draft,
              exercises: buildExerciseFeedback(block, feedback),
              completedExerciseIds: completedExercises,
            })}
            onDetail={(draft) => openFeedback('summary', draft)}
            onBackToRoutine={() => setView('routine')}
            onClose={requestClose}
          />
        ) : view === 'feedback' ? (
          <SessionFeedbackForm
            block={block}
            existing={feedback}
            draft={feedbackDraft}
            onSave={(input) => onSaveFeedback({ ...input, completedExerciseIds: completedExercises })}
            onDone={(result) => {
              setView(feedbackFrom);
              setToast({
                type: 'success',
                message: result === 'queued' ? 'Guardado. Se envía a tu coach cuando vuelva la conexión.' : 'Feedback enviado a tu coach.',
              });
            }}
            onBack={() => setView(feedbackFrom)}
          />
        ) : (
        <>
        {/* CUERPO MODAL */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 space-y-4 custom-scrollbar overscroll-contain">
          {/* BARRA DE PROGRESO */}
          {totalExercises > 0 && (
            <div className="bg-[var(--ink-900)] p-3 sm:p-4 rounded-2xl shadow-sm border border-[var(--line-800)]" role="status" aria-live="polite">
              <div className="flex justify-between items-end mb-2">
                <span className="text-sm font-bold text-[var(--mist-100)] flex items-center gap-1.5">
                  <Trophy size={16} className={progressPercentage === 100 ? "text-amber-400" : "text-[var(--mist-500)]"} /> Progreso
                </span>
                <span className="text-xs font-black text-[var(--signal-500)]">{completedCount} / {totalExercises}</span>
              </div>
              <div className="h-2 w-full bg-[var(--ink-800)] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ease-out rounded-full ${progressPercentage === 100 ? 'bg-[var(--pulse-500)]' : 'bg-[var(--signal-500)]'}`}
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
          )}

          {/* LISTA DE EJERCICIOS */}
          {(!block.exercises || block.exercises.length === 0) ? (
            <div className="text-center p-8 bg-[var(--ink-900)] rounded-2xl border-2 border-dashed border-[var(--line-800)]">
              <Dumbbell className="mx-auto text-[var(--mist-500)] mb-3" size={32} />
              <p className="text-[var(--mist-500)] font-medium">No hay ejercicios cargados para hoy.</p>
              {onToggleSessionDone && (
                <button
                  type="button"
                  onClick={onToggleSessionDone}
                  aria-pressed={!!isSessionDone}
                  className={`mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] ${
                    isSessionDone
                      ? 'bg-[var(--pulse-500)] text-[var(--ink-950)]'
                      : 'bg-[var(--signal-500)]/15 border border-[var(--signal-500)]/40 text-[var(--signal-500)] hover:bg-[var(--signal-500)]/25'
                  }`}
                >
                  <Check size={18} strokeWidth={3} />
                  {isSessionDone ? 'Sesión hecha (tocá para deshacer)' : 'Marcar sesión como hecha'}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3 pb-4">
              {exercises.map((ex) => (
                <ExerciseCard
                  key={ex.id}
                  ex={ex}
                  isCompleted={completedExercises.includes(ex.id)}
                  isVideoOpen={playingVideoId === ex.id}
                  isSetsOpen={openSetsIds.includes(ex.id)}
                  completedSetIds={progress.sets}
                  onToggleComplete={toggleExercise}
                  onToggleVideo={toggleVideo}
                  onToggleSetsOpen={toggleSetsOpen}
                  onToggleSet={toggleSet}
                />
              ))}
            </div>
          )}

          {/* NOTAS DE LA SESIÓN */}
          {block.notesHtml && block.notesHtml !== "<p><br></p>" && (
            <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-xl mt-4">
              <h4 className="text-amber-400 font-bold text-xs uppercase tracking-wider mb-2 flex items-center gap-1">📝 Notas de Sesión</h4>
              <div className="prose prose-sm prose-invert text-[var(--mist-100)] max-w-none leading-snug" dangerouslySetInnerHTML={{ __html: block.notesHtml }} />
            </div>
          )}
        </div>

        {/* DESCANSO ENTRE SERIES */}
        {timer.rest && (
          <RestTimer
            rest={timer.rest}
            isDone={timer.isDone}
            remainingSeconds={timer.remainingSeconds}
            progress={timer.progress}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onAdjust={timer.adjust}
            onSkip={timer.skip}
          />
        )}

        {/* FOOTER MODAL */}
        <div className="shrink-0 p-3 sm:p-4 bg-[var(--ink-900)] border-t border-[var(--line-800)] flex flex-col gap-2 pb-6 sm:pb-4">
          <button
            onClick={() => openFeedback('routine')}
            className="w-full font-bold py-3 px-6 rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] border border-[var(--line-800)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
          >
            <MessageSquare size={18} className="text-[var(--signal-500)]" />
            {feedback ? 'Editar tu feedback para el coach' : 'Contale a tu coach cómo te fue'}
          </button>
          <button
            onClick={isComplete ? openSummary : requestClose}
            className={`w-full font-black py-3.5 px-6 rounded-xl transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-900)] ${
              isComplete
                ? 'bg-[var(--pulse-500)] hover:brightness-95 text-white shadow-[var(--pulse-500)]/30 focus-visible:ring-[var(--pulse-500)]'
                : 'bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-white shadow-[var(--signal-500)]/20 focus-visible:ring-[var(--signal-500)]'
            }`}
          >
            {isComplete ? <><Check size={20} strokeWidth={3} /> ¡Sesión Completada! Ver resumen</> : 'Cerrar Sesión'}
          </button>
        </div>
        </>
        )}
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}