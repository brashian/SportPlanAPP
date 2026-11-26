import type { DailyBlock, Exercise, TemplateDay } from "../../../types/models";
import type { PdfDay, PdfExercise, PdfSection } from "./RoutinePdfDocument";
import { formatRest, setLabels } from "../exercise/exerciseSets";

// Un ejercicio → fila del PDF (con sus series si el coach las detalló)
function toPdfExercise(ex: Exercise): PdfExercise {
  const labels = setLabels(ex.setsDetail ?? []);
  // Con detalle, la fila principal cuenta solo las efectivas (como la ve el atleta):
  // reps y carga resumen esas mismas series, así "3 x 10/8/6" cierra
  const effective = (ex.setsDetail ?? []).filter((s) => s.type === "efectiva").length;
  const sets = ex.setsDetail?.length ? String(effective || ex.setsDetail.length) : ex.sets;
  return {
    name: ex.name, sets, reps: ex.reps, weight: ex.weight, groupId: ex.groupId,
    setRows: (ex.setsDetail ?? []).map((s, i) => ({
      label: labels[i], isApprox: s.type === "aproximacion", reps: s.reps, weight: s.weight, rest: formatRest(s.restSeconds),
    })),
  };
}

// "yyyy-MM-dd" → "dd/MM"
const dayMonth = (iso: string) => iso.split("-").reverse().slice(0, 2).join("/");

// Una sesión del calendario del atleta → un día del PDF
export function blockToPdfDay(block: DailyBlock, dayName: string): PdfDay {
  return {
    title: `${dayName} ${dayMonth(block.date)}`,
    sessionType: block.sessionType,
    exercises: (block.exercises || []).map(toPdfExercise),
    notes: block.notesHtml,
  };
}

// Una semana del calendario (solo los días con sesión). null si no hay ninguna.
export function weekToPdfSection(
  week: { label: string; days: { date: string; name: string }[] },
  blocks: DailyBlock[],
): PdfSection | null {
  const days = week.days
    .map((day) => {
      const block = blocks.find((b) => b.date === day.date);
      return block ? blockToPdfDay(block, day.name) : null;
    })
    .filter((d): d is PdfDay => d !== null);
  if (days.length === 0) return null;
  return { heading: `${week.label} · Del ${dayMonth(week.days[0].date)} al ${dayMonth(week.days[6].date)}`, days };
}

// Días de una plantilla de la Biblioteca o de una rutina mensual → una sección del PDF
export function templateDaysToPdfSection(days: TemplateDay[]): PdfSection {
  return {
    days: days.map((d) => ({
      title: `Día ${d.dayNumber}`,
      sessionType: d.sessionType,
      exercises: (d.exercises || []).map(toPdfExercise),
      notes: d.notesHtml,
    })),
  };
}
