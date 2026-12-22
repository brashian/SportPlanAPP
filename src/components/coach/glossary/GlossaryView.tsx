import { useCallback, useMemo, useState } from "react";
import { Dumbbell, Edit3, PlayCircle, Plus, RotateCcw, Trash2 } from "lucide-react";
import { SkeletonCard } from "../../ui/Skeleton";
import ConfirmDeleteModal from "../../shared/ConfirmDeleteModal";
import FormErrorAlert from "../../shared/FormErrorAlert";
import Toast, { type ToastState } from "../../shared/Toast";
import { useExerciseGlossary } from "../../../hooks/useExerciseGlossary";
import type { ExerciseCategory, GlossaryExercise, GlossaryExerciseInput, GlossaryPick } from "../../../types/glossary";
import { filterGlossary } from "../../../utils/glossary";
import GlossaryFilters from "./GlossaryFilters";
import GlossaryFormModal from "./GlossaryFormModal";
import VideoModal from "./VideoModal";

export default function GlossaryView({ coachId }: { coachId: string }) {
  const { exercises, isLoading, loadError, save, remove } = useExerciseGlossary(coachId);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [editing, setEditing] = useState<{ exercise?: GlossaryExercise } | null>(null);
  const [toDelete, setToDelete] = useState<GlossaryExercise | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [video, setVideo] = useState<GlossaryPick | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const visible = useMemo(() => filterGlossary(exercises, search, category), [exercises, search, category]);

  const handleSave = async (input: GlossaryExerciseInput) => {
    await save(input, editing?.exercise);
    setEditing(null);
    setToast({ type: "success", message: "Ejercicio guardado." });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await remove(toDelete);
      setToast({ type: "success", message: toDelete.baseId ? "Volviste al ejercicio original." : "Ejercicio eliminado." });
    } catch (error) {
      console.error("Error al borrar el ejercicio:", error);
      setToast({ type: "error", message: "No se pudo borrar el ejercicio." });
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto pb-24 text-[var(--mist-100)]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[var(--signal-500)] rounded-2xl flex items-center justify-center shrink-0"><Dumbbell size={28} className="text-[var(--ink-950)]" /></div>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Glosario de ejercicios</h1>
            <p className="text-sm text-[var(--mist-500)] font-medium mt-1">Elegilos desde cualquier rutina. Lo que cargues o edites lo ves solo vos.</p>
          </div>
        </div>
        <button type="button" onClick={() => setEditing({})} className="w-full sm:w-auto bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] px-6 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2">
          <Plus size={20} /> Nuevo ejercicio
        </button>
      </div>

      <GlossaryFilters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
      {loadError && <div className="mt-4"><FormErrorAlert message="No se pudieron cargar tus ejercicios. Por ahora ves solo la lista inicial: recargá la página para reintentar." /></div>}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-6"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
      ) : visible.length === 0 ? (
        <p className="mt-6 p-12 text-center border border-dashed border-[var(--line-800)] rounded-3xl text-[var(--mist-500)] font-medium">No hay ejercicios que coincidan con la búsqueda.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-6">
          {visible.map((ex) => (
            <li key={ex.id} className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-3xl p-5 flex flex-col">
              <div className="flex flex-wrap gap-2 mb-3 text-[10px] font-bold uppercase tracking-widest">
                <span className="bg-[var(--ink-800)] text-[var(--mist-300)] px-2.5 py-1 rounded-lg">{ex.category}</span>
                {ex.coachId && <span className="bg-[var(--signal-500)]/10 text-[var(--signal-500)] px-2.5 py-1 rounded-lg">{ex.baseId ? "Tu copia" : "Tuyo"}</span>}
              </div>
              <h2 className="font-display font-bold text-2xl leading-tight">{ex.name}</h2>
              {ex.description && <p className="text-sm text-[var(--mist-300)] mt-2">{ex.description}</p>}
              <VideoButton video={ex} onPlay={setVideo} label="Ver video" />
              {ex.variants.length > 0 && (
                <div className="mt-4">
                  <h3 className="text-[10px] font-bold text-[var(--mist-500)] uppercase tracking-widest mb-1">Variantes</h3>
                  <ul className="divide-y divide-[var(--line-800)]">
                    {ex.variants.map((v) => (
                      <li key={v.id} className="flex justify-between items-center gap-3 py-2 text-sm font-medium">
                        <span>{v.name}</span>
                        <VideoButton video={v} onPlay={setVideo} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="flex gap-2 pt-4 mt-auto">
                <button type="button" aria-label={`Editar ${ex.name}`} onClick={() => setEditing({ exercise: ex })} className="flex-1 bg-[var(--ink-800)] hover:bg-[var(--line-800)] py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"><Edit3 size={16} /> Editar</button>
                {ex.coachId && (
                  <button type="button" aria-label={ex.baseId ? `Volver al original de ${ex.name}` : `Eliminar ${ex.name}`} title={ex.baseId ? "Volver al original" : "Eliminar"} onClick={() => setToDelete(ex)} className="p-2.5 bg-[var(--ink-800)] hover:bg-red-500/20 text-[var(--mist-500)] hover:text-red-400 rounded-xl">
                    {ex.baseId ? <RotateCcw size={18} /> : <Trash2 size={18} />}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <GlossaryFormModal exercise={editing.exercise} onSave={handleSave} onClose={() => setEditing(null)} />}
      {video && <VideoModal video={video} onClose={() => setVideo(null)} />}
      {toDelete && (
        <ConfirmDeleteModal
          labelledBy="delete-exercise-title"
          title={toDelete.baseId ? "¿Volver al original?" : "¿Eliminar ejercicio?"}
          message={`${toDelete.baseId ? "Se borra tu copia editada." : "Sale de tu glosario."} Las rutinas que ya lo usan no cambian.`}
          isSubmitting={isDeleting}
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

function VideoButton({ video, onPlay, label }: { video: GlossaryPick; onPlay: (video: GlossaryPick) => void; label?: string }) {
  if (!video.videoUrl) return <span className={`text-xs text-[var(--mist-500)] shrink-0 ${label ? "mt-3" : ""}`}>Sin video</span>;
  return (
    <button type="button" aria-label={`Ver video de ${video.name}`} onClick={() => onPlay({ name: video.name, videoUrl: video.videoUrl })} className={`shrink-0 inline-flex items-center gap-2 text-sm font-bold text-[var(--signal-500)] hover:underline ${label ? "mt-3 self-start" : ""}`}>
      <PlayCircle size={18} /> {label}
    </button>
  );
}
