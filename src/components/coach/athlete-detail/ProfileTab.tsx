import { Edit3 } from "lucide-react";
import type { Athlete } from "../../../types/models";
import AthleteProfileCard from "../../shared/athlete/AthleteProfileCard";

interface Props {
  athlete: Athlete;
  onEdit: () => void;
}

// Pestaña "Perfil" de la ficha del atleta (vista del coach)
export default function ProfileTab({ athlete, onEdit }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <p className="text-sm font-medium text-[var(--mist-500)]">Datos personales, físicos y de contacto del atleta. El atleta los ve en su app.</p>
        <button
          onClick={onEdit}
          className="w-full sm:w-auto shrink-0 px-5 py-3 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] rounded-xl text-sm font-display font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)]"
        >
          <Edit3 size={16} /> Editar perfil
        </button>
      </div>
      <AthleteProfileCard athlete={athlete} />
    </div>
  );
}
