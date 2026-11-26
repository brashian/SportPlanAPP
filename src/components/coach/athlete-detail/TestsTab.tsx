import { useState } from "react";
import { Plus } from "lucide-react";
import type { Athlete, AthleteTest } from "../../../types/models";
import { useAthleteTests } from "../../../hooks/useAthleteTests";
import TestsSummary from "../../shared/athlete/tests/TestsSummary";
import ConfirmDeleteModal from "../../shared/ConfirmDeleteModal";
import TestFormModal from "./TestFormModal";

interface Props {
  athlete: Athlete;
  onToast: (type: "success" | "error", message: string) => void;
}

// Pestaña "Testeos" de la ficha del atleta (vista del coach)
export default function TestsTab({ athlete, onToast }: Props) {
  const { tests, isLoading, loadError, saveTest, deleteTest } = useAthleteTests(athlete.id, athlete.coachId);
  // null: cerrado · "new": alta · AthleteTest: edición
  const [form, setForm] = useState<AthleteTest | "new" | null>(null);
  const [toDelete, setToDelete] = useState<AthleteTest | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setIsDeleting(true);
    try {
      await deleteTest(toDelete.id);
      setToDelete(null);
      onToast("success", "Testeo borrado.");
    } catch (error) {
      console.error("Error al borrar el testeo:", error);
      onToast("error", "No se pudo borrar el testeo.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <p className="text-sm font-medium text-[var(--mist-500)]">Máximos de fuerza (xRM) y saltos, con su evolución. El atleta los ve en su app.</p>
        <button
          onClick={() => setForm("new")}
          className="w-full sm:w-auto shrink-0 px-5 py-3 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] rounded-xl text-sm font-display font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
        >
          <Plus size={16} /> Nuevo testeo
        </button>
      </div>

      <TestsSummary tests={tests} isLoading={isLoading} loadError={loadError} onEdit={setForm} onDelete={setToDelete} />

      {form && (
        <TestFormModal
          tests={tests}
          existing={form === "new" ? undefined : form}
          onSave={async (input, existing) => {
            await saveTest(input, existing);
            if (existing) onToast("success", "Testeo actualizado.");
          }}
          onClose={() => setForm(null)}
        />
      )}

      {toDelete && (
        <ConfirmDeleteModal
          labelledBy="delete-test-title"
          title="¿Borrar testeo?"
          message={`Se borra el testeo de ${toDelete.exercise} del ${toDelete.date.split("-").reverse().join("/")}. No se puede deshacer.`}
          isSubmitting={isDeleting}
          onConfirm={confirmDelete}
          onClose={() => setToDelete(null)}
        />
      )}
    </div>
  );
}
