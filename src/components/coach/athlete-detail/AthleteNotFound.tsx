import { Link } from "react-router-dom";
import { ChevronLeft, SearchX } from "lucide-react";

// La lista ya terminó de cargar y el id no está: el atleta no existe (o fue borrado)
export default function AthleteNotFound() {
  return (
    <div className="p-12 max-w-lg mx-auto text-center flex flex-col items-center">
      <div className="w-16 h-16 rounded-2xl bg-[var(--ink-800)] flex items-center justify-center mb-5">
        <SearchX size={28} className="text-[var(--mist-500)]" />
      </div>
      <h1 className="font-display font-bold text-2xl text-[var(--mist-100)] uppercase tracking-wide">Atleta no encontrado</h1>
      <p className="text-[var(--mist-500)] mt-2 font-medium">Puede que el perfil haya sido eliminado o el enlace ya no sea válido.</p>
      <Link
        to="/athletes"
        className="mt-6 inline-flex items-center gap-2 bg-[var(--signal-500)] hover:bg-[var(--signal-600)] text-[var(--ink-950)] px-6 py-3 rounded-xl font-display font-bold uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--signal-500)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--ink-950)]"
      >
        <ChevronLeft size={18} /> Volver a Mis Atletas
      </Link>
    </div>
  );
}
