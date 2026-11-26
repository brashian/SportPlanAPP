import type { ReactNode } from "react";
import { Activity, HeartPulse, Contact, Phone, Ruler } from "lucide-react";
import { athleteAge, type Athlete } from "../../../types/models";

interface Props {
  athlete: Athlete;
}

const EMPTY = "Sin cargar";

// "2001-05-04" → "04/05/2001"
const toDmy = (iso: string) => iso.split("-").reverse().join("/");
const fmtNumber = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });

function Item({ label, value }: { label: string; value?: ReactNode }) {
  const isEmpty = value === undefined || value === null || value === "";
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-[var(--mist-500)]">{label}</dt>
      <dd className={`mt-0.5 font-bold break-words ${isEmpty ? "text-[var(--mist-500)]/70 italic font-medium" : "text-[var(--mist-100)]"}`}>
        {isEmpty ? EMPTY : value}
      </dd>
    </div>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)] mb-4">
        {icon} {title}
      </h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4">{children}</dl>
    </section>
  );
}

// Ficha del atleta en solo lectura (la usan el coach y el propio atleta)
export default function AthleteProfileCard({ athlete }: Props) {
  const firstName = athlete.firstName || athlete.name || "";
  const lastName = athlete.firstName ? athlete.lastName : "";
  const age = athleteAge(athlete.birthDate);
  const birth = athlete.birthDate ? `${toDmy(athlete.birthDate)}${age !== null ? ` (${age} años)` : ""}` : "";
  const emergency = [athlete.emergencyContactName, athlete.emergencyContactPhone].filter(Boolean).join(" · ");
  const iconClass = "text-[var(--signal-500)]";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Section icon={<Contact size={18} className={iconClass} />} title="Datos personales">
        <Item label="Nombre" value={firstName} />
        <Item label="Apellido" value={lastName} />
        <Item label="DNI" value={athlete.dni} />
        <Item label="Nacimiento" value={birth} />
      </Section>

      <Section icon={<Phone size={18} className={iconClass} />} title="Contacto">
        <Item label="Teléfono" value={athlete.phone} />
        <Item label="Email" value={athlete.email} />
        <div className="col-span-2"><Item label="Contacto de emergencia" value={emergency} /></div>
      </Section>

      <Section icon={<Activity size={18} className={iconClass} />} title="Deportivo">
        <Item label="Deporte" value={athlete.sport} />
        <Item label="Posición" value={athlete.position} />
        <Item label="Mano dominante" value={athlete.dominantHand} />
        <Item label="Pie dominante" value={athlete.dominantFoot} />
      </Section>

      <Section icon={<Ruler size={18} className={iconClass} />} title="Físico">
        <Item label="Altura" value={athlete.heightCm ? `${fmtNumber(athlete.heightCm)} cm` : ""} />
        <Item label="Peso" value={athlete.weightKg ? `${fmtNumber(athlete.weightKg)} kg` : ""} />
      </Section>

      <section className="lg:col-span-2 bg-[var(--ink-900)] border border-[var(--line-800)] rounded-2xl p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-display font-bold uppercase tracking-wide text-[var(--mist-300)] mb-3">
          <HeartPulse size={18} className={iconClass} /> Salud
        </h3>
        <p className={`whitespace-pre-line ${athlete.healthNotes ? "text-[var(--mist-100)] font-medium" : "text-[var(--mist-500)]/70 italic"}`}>
          {athlete.healthNotes || "Sin observaciones"}
        </p>
      </section>
    </div>
  );
}
