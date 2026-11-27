import { useId, useState } from "react";
import { similarExerciseName } from "./exerciseNames";

interface Props {
  value: string;
  onChange: (name: string) => void;
  suggestions: readonly string[];
  // Ancho dentro de la fila del editor (ej. "w-[30%]")
  wrapperClassName?: string;
  inputClassName: string;
  placeholder?: string;
  ariaLabel?: string;
}

// Campo "Ejercicio" de los editores: sugiere los nombres ya usados (y una lista base)
// y, al salir, avisa si el nombre se parece mucho a uno existente ("¿Quisiste decir...?").
// No bloquea nada: es solo una ayuda para que el historial no quede partido.
export default function ExerciseNameInput({ value, onChange, suggestions, wrapperClassName = "", inputClassName, placeholder, ariaLabel }: Props) {
  const listId = useId();
  const [hint, setHint] = useState<string | null>(null);

  return (
    <div className={`relative ${wrapperClassName}`}>
      <input
        type="text"
        list={listId}
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={value}
        autoComplete="off"
        onChange={(e) => { onChange(e.target.value); setHint(null); }}
        onBlur={() => setHint(similarExerciseName(value, suggestions))}
        className={`w-full ${inputClassName}`}
      />
      <datalist id={listId}>
        {suggestions.map((name) => <option key={name} value={name} />)}
      </datalist>
      {hint && (
        <button
          type="button"
          onClick={() => { onChange(hint); setHint(null); }}
          className="absolute left-0 top-full mt-1 z-20 whitespace-nowrap text-xs font-semibold px-2 py-1 rounded-md bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          ¿Quisiste decir <strong>{hint}</strong>?
        </button>
      )}
    </div>
  );
}
