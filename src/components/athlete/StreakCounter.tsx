import { useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";
import type { TodayStatus } from "../../utils/streak";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Brasas: posición horizontal y desfase de cada una
const EMBERS = [
  { left: 13, delay: 0 },
  { left: 24, delay: 0.75 },
  { left: 34, delay: 1.5 },
];

interface Props {
  value: number;
  // pending: hoy falta entrenar · done: hoy ya entrenó · rest: descanso (o racha en 0)
  status: TodayStatus;
}

// Insignia de la racha: llama que titila con brasas + número que cuenta y rebota.
// Al pasar a "cumplida" con la pantalla abierta, la llama se "enciende".
export default function StreakCounter({ value, status }: Props) {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  const [bump, setBump] = useState(false);
  const [ignite, setIgnite] = useState(false);
  const previous = useRef<number | null>(null);
  const previousStatus = useRef<TodayStatus>(status);

  // Se acaba de cumplir la sesión de hoy: llama que se enciende
  useEffect(() => {
    const was = previousStatus.current;
    previousStatus.current = status;
    if (was !== "done" && status === "done" && !prefersReducedMotion()) {
      setIgnite(true);
      const t = window.setTimeout(() => setIgnite(false), 850);
      return () => window.clearTimeout(t);
    }
  }, [status]);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;

    if (prefersReducedMotion()) { setShown(value); return; }

    // Subió mientras la pantalla estaba abierta (ej. completó la sesión de hoy)
    if (from !== null && value > from) {
      setShown(value);
      setBump(true);
      const t = window.setTimeout(() => setBump(false), 650);
      return () => window.clearTimeout(t);
    }

    // Primera vez: cuenta desde 0 hasta el valor
    const start = performance.now();
    const origin = from === null ? 0 : value;
    const duration = 800;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setShown(Math.round(origin + (value - origin) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  // Sin racha o en descanso, la llama queda como brasa quieta
  const visual: TodayStatus = value === 0 ? "rest" : status;
  const badgeClass = {
    pending: "bg-amber-500 border-amber-200",
    done: "bg-amber-400 border-yellow-100 shadow-[0_0_18px_4px_rgba(251,191,36,0.55)]",
    rest: "bg-[var(--ink-800)] border-[var(--line-800)]",
  }[visual];
  const flameClass = {
    pending: "text-white animate-flame-flicker",
    done: "text-white fill-white/90 animate-flame-flicker-fast",
    rest: "text-amber-200/50",
  }[visual];
  const embers = visual === "done" ? EMBERS : visual === "pending" ? EMBERS.slice(0, 2) : [];

  return (
    <span className="flex items-center gap-3" aria-label={`Racha: ${value} ${value === 1 ? "sesión" : "sesiones"} seguidas`}>
      <span
        aria-hidden="true"
        className={`relative w-[52px] h-[52px] shrink-0 rounded-full border-[3px] grid place-items-center transition-colors duration-500 ${badgeClass} ${ignite ? "animate-badge-flash" : ""}`}
      >
        <span className={ignite ? "animate-flame-ignite" : ""}>
          <Flame size={28} strokeWidth={2.25} className={flameClass} />
        </span>
        {embers.map((ember) => (
          <span
            key={ember.left}
            className="absolute bottom-2 w-1 h-1 rounded-full bg-amber-50 animate-ember"
            style={{ left: ember.left, animationDelay: `${ember.delay}s`, animationDuration: visual === "done" ? "1.6s" : undefined }}
          />
        ))}
      </span>
      <span aria-hidden="true" className={`font-display text-4xl font-bold leading-none tabular-nums inline-block ${bump ? "animate-bump" : ""}`}>
        {shown}
      </span>
    </span>
  );
}
