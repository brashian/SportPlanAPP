import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Loader2, PlayCircle, Plus, X } from "lucide-react";
import ModalShell from "../../shared/ModalShell";
import FormErrorAlert from "../../shared/FormErrorAlert";
import { useExerciseGlossary } from "../../../hooks/useExerciseGlossary";
import type { ExerciseCategory, GlossaryPick } from "../../../types/glossary";
import { filterGlossary } from "../../../utils/glossary";
import GlossaryFilters from "./GlossaryFilters";
import VideoModal from "./VideoModal";

interface Props {
  coachId: string;
  // Ejercicio listo para sumar a la rutina: nombre y video del glosario, el resto vacío
  onPick: (exercise: ReturnType<typeof toRoutineExercise>) => void;
}

const toRoutineExercise = ({ name, videoUrl }: GlossaryPick) => ({
  id: Date.now().toString(), name, sets: "", reps: "", weight: "", groupId: "", videoUrl,
});

export default function GlossaryPickerButton({ coachId, onPick }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] font-bold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]">
        <BookOpen size={14} /> Elegir del glosario
      </button>
      {/* En un portal: adentro del formulario de la rutina, Enter en el buscador la guardaría */}
      {isOpen && createPortal(<GlossaryPickerModal coachId={coachId} onPick={onPick} onClose={() => setIsOpen(false)} />, document.body)}
    </>
  );
}

function GlossaryPickerModal({ coachId, onPick, onClose }: Props & { onClose: () => void }) {
  const { exercises, isLoading, loadError } = useExerciseGlossary(coachId);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [video, setVideo] = useState<GlossaryPick | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const visible = useMemo(() => filterGlossary(exercises, search, category), [exercises, search, category]);

  const pick = (item: GlossaryPick) => {
    onPick(toRoutineExercise(item));
    setAdded((prev) => [...prev, item.name]);
  };

  return (
    <>
      <ModalShell onClose={onClose} labelledBy="glossary-picker-title" panelClassName="max-w-2xl flex flex-col h-[85vh] overflow-hidden font-sans" zIndexClassName="z-[110]">
        {(close) => (
          <>
            <div className="p-5 border-b border-[var(--line-800)] shrink-0 space-y-4">
              <div className="flex justify-between items-center gap-4">
                <h2 id="glossary-picker-title" className="font-display font-bold text-2xl text-[var(--mist-100)]">Elegir del glosario</h2>
                <button type="button" onClick={close} aria-label="Cerrar glosario" className="p-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] rounded-full text-[var(--mist-100)]"><X size={18} /></button>
              </div>
              <GlossaryFilters search={search} onSearch={setSearch} category={category} onCategory={setCategory} />
              {loadError && <FormErrorAlert message="No se pudieron cargar tus ejercicios. Ves solo la lista inicial." />}
            </div>
            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
              {isLoading ? (
                <Loader2 className="animate-spin text-[var(--signal-500)] mx-auto mt-10" aria-label="Cargando glosario" />
              ) : visible.length === 0 ? (
                <p className="text-center text-[var(--mist-500)] font-medium mt-10">No hay ejercicios que coincidan con la búsqueda.</p>
              ) : (
                <ul className="space-y-3">
                  {visible.map((ex) => (
                    <li key={ex.id} className="bg-[var(--ink-950)] border border-[var(--line-800)] rounded-2xl px-4 py-2">
                      <PickRow item={ex} main onPick={pick} onPlay={setVideo} />
                      {ex.variants.map((v) => <PickRow key={v.id} item={v} onPick={pick} onPlay={setVideo} />)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="p-4 border-t border-[var(--line-800)] flex justify-between items-center gap-4 shrink-0">
              <p role="status" className="text-sm font-medium text-[var(--mist-300)] min-w-0 truncate">
                {added.length === 0 ? "Se copian el nombre y el video." : `${added.length} ${added.length === 1 ? "agregado" : "agregados"}. Último: ${added[added.length - 1]}`}
              </p>
              <button type="button" onClick={close} className="px-6 py-3 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] rounded-xl font-black text-sm shrink-0">Listo</button>
            </div>
          </>
        )}
      </ModalShell>
      {video && <VideoModal video={video} onClose={() => setVideo(null)} />}
    </>
  );
}

function PickRow({ item, main, onPick, onPlay }: { item: GlossaryPick; main?: boolean; onPick: (item: GlossaryPick) => void; onPlay: (item: GlossaryPick) => void }) {
  return (
    <div className={`flex items-center gap-2 py-1.5 ${main ? "" : "pl-4 border-t border-[var(--line-800)]"}`}>
      <span className={`flex-1 min-w-0 text-[var(--mist-100)] ${main ? "font-bold" : "text-sm font-medium"}`}>{item.name}</span>
      {item.videoUrl && (
        <button type="button" aria-label={`Ver video de ${item.name}`} onClick={() => onPlay(item)} className="p-2 text-[var(--signal-500)] hover:bg-[var(--ink-800)] rounded-lg"><PlayCircle size={18} /></button>
      )}
      <button type="button" aria-label={`Agregar ${item.name}`} onClick={() => onPick(item)} className="p-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] text-[var(--mist-100)] rounded-lg"><Plus size={18} /></button>
    </div>
  );
}
