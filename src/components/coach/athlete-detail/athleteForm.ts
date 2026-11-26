import type { Athlete, AthleteInput } from "../../../types/models";
import type { AthleteFormData } from "./types";

// Atletas creados antes de separar nombre y apellido: solo tienen "name".
// Se precarga separado por el primer espacio (el coach lo puede corregir).
function splitName(athlete: Pick<Athlete, "firstName" | "lastName" | "name">) {
  if (athlete.firstName) return { firstName: athlete.firstName, lastName: athlete.lastName || "" };
  const full = (athlete.name || "").trim();
  const space = full.indexOf(" ");
  return space === -1
    ? { firstName: full, lastName: "" }
    : { firstName: full.slice(0, space), lastName: full.slice(space + 1).trim() };
}

const numberText = (value?: number | null) => (value === null || value === undefined ? "" : String(value));

// "72,5" → 72.5 · "" → null · texto inválido → null
function toNumber(value: string): number | null {
  const n = Number(value.trim().replace(",", "."));
  return value.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

export function athleteToForm(athlete: Athlete): AthleteFormData {
  return {
    ...splitName(athlete),
    dni: athlete.dni || "",
    birthDate: athlete.birthDate || "",
    email: athlete.email || "",
    phone: athlete.phone || "",
    emergencyContactName: athlete.emergencyContactName || "",
    emergencyContactPhone: athlete.emergencyContactPhone || "",
    sport: athlete.sport || "",
    position: athlete.position || "",
    dominantHand: athlete.dominantHand || "",
    dominantFoot: athlete.dominantFoot || "",
    heightCm: numberText(athlete.heightCm),
    weightKg: numberText(athlete.weightKg),
    healthNotes: athlete.healthNotes || "",
  };
}

export function formToAthleteInput(form: AthleteFormData): AthleteInput {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    dni: form.dni.trim(),
    birthDate: form.birthDate,
    email: form.email.trim(),
    phone: form.phone.trim(),
    emergencyContactName: form.emergencyContactName.trim(),
    emergencyContactPhone: form.emergencyContactPhone.trim(),
    sport: form.sport.trim(),
    position: form.position.trim(),
    dominantHand: form.dominantHand || null,
    dominantFoot: form.dominantFoot || null,
    heightCm: toNumber(form.heightCm),
    weightKg: toNumber(form.weightKg),
    healthNotes: form.healthNotes.trim(),
  };
}

export const EMPTY_ATHLETE_FORM: AthleteFormData = {
  firstName: "", lastName: "", dni: "", birthDate: "", email: "", phone: "",
  emergencyContactName: "", emergencyContactPhone: "", sport: "", position: "",
  dominantHand: "", dominantFoot: "", heightCm: "", weightKg: "", healthNotes: "",
};
