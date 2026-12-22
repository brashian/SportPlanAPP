import { Search } from "lucide-react";
import { EXERCISE_CATEGORIES, type ExerciseCategory } from "../../../types/glossary";

interface Props {
  search: string;
  onSearch: (search: string) => void;
  category: ExerciseCategory | null;
  onCategory: (category: ExerciseCategory | null) => void;
}

export default function GlossaryFilters({ search, onSearch, category, onCategory }: Props) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--mist-500)] pointer-events-none" />
        <input
          type="search"
          aria-label="Buscar ejercicio"
          placeholder="Buscar ejercicio o variante..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full bg-[var(--ink-900)] border border-[var(--line-800)] text-[var(--mist-100)] font-medium rounded-xl py-3 pl-11 pr-3 outline-none focus:ring-1 focus:ring-[var(--signal-500)] focus:border-[var(--signal-500)] placeholder-[var(--mist-500)]"
        />
      </div>
      <select
        aria-label="Categoría"
        value={category ?? ""}
        onChange={(e) => onCategory((e.target.value || null) as ExerciseCategory | null)}
        className="bg-[var(--ink-900)] border border-[var(--line-800)] text-[var(--mist-100)] font-bold rounded-xl p-3 outline-none focus:ring-1 focus:ring-[var(--signal-500)] focus:border-[var(--signal-500)]"
      >
        <option value="">Todas las categorías</option>
        {EXERCISE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
    </div>
  );
}
