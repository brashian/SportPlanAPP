import type { ExerciseCategory, GlossaryExercise } from "../types/glossary";
import { slugify } from "../utils/glossary";

// Lista inicial del glosario. Los videos son de terceros en YouTube: se guarda
// solo el id. Sin id = todavía no tiene video.
type VariantRow = [name: string, youtubeId?: string];
type ExerciseRow = [name: string, description: string, youtubeId: string, variants: VariantRow[]];

const ROWS: Record<ExerciseCategory, ExerciseRow[]> = {
  "Rodilla dominante": [
    ["Sentadilla", "Bajá con el tronco firme y las rodillas en línea con los pies, y subí empujando el piso.", "zUQPdKqE7Nc", [
      ["Sentadilla trasera", "i0s4qhvKFvs"], ["Sentadilla frontal", "v_nvYjpX-iY"], ["Sentadilla goblet", "SBuOaFE1vMA"], ["Sentadilla al cajón"], ["Sentadilla con pausa"],
    ]],
    ["Sentadilla búlgara", "Pie de atrás elevado. Bajá vertical y empujá con la pierna de adelante.", "KFXGzysScis", [
      ["Sentadilla búlgara con mancuernas", "R6D9F_fexZU"], ["Sentadilla búlgara con barra"], ["Sentadilla búlgara con salto"],
    ]],
    ["Estocadas", "Paso largo y controlado, con la rodilla de adelante alineada con el pie.", "-Vj67pk_7Sw", [
      ["Estocada atrás", "WBtvrDaTxBQ"], ["Estocadas caminando", "9ULjj1sQRcs"], ["Estocada lateral", "e8stLxDvwmI"],
    ]],
    ["Step up", "Subí al cajón empujando solo con la pierna de arriba, sin impulso de la otra.", "VEyivpBYH_w", [
      ["Step up con mancuernas", "E88WpLYnnSk"], ["Step up lateral", "IiYSs4PeKu4"], ["Step up explosivo", "yexqQSo9XFA"],
    ]],
    ["Prensa", "Empujá la plataforma sin despegar la cadera del respaldo.", "ch85L6ladCo", [
      ["Prensa a una pierna", "sPkmvasYLUY"],
    ]],
    ["Extensión de cuádriceps", "Extendé las rodillas en la máquina y bajá con control.", "wNAp8JoqldA", [
      ["Extensión de cuádriceps a una pierna"], ["Extensión de cuádriceps isométrica"],
    ]],
  ],
  "Cadera dominante": [
    ["Peso muerto", "Levantá la barra desde el piso con la espalda neutra, empujando con las piernas.", "A1oxsZv-uko", [
      ["Peso muerto sumo", "YE7rtn57tP4"], ["Peso muerto con barra hexagonal", "ngwEa50dG00"],
    ]],
    ["Peso muerto rumano", "Llevá la cadera atrás con las rodillas apenas flexionadas hasta sentir los isquiotibiales.", "AVIOnjGyeig", [
      ["Peso muerto rumano con mancuernas", "D2Ac4HyXsB8"], ["Peso muerto rumano a una pierna", "mGmYC7m71NU"],
    ]],
    ["Hip thrust", "Espalda alta apoyada en el banco. Extendé la cadera y apretá los glúteos arriba.", "UGKf8fPLDec", [
      ["Hip thrust a una pierna", "J3FeYKyCXkY"], ["Hip thrust con banda"],
    ]],
    ["Puente de glúteos", "Acostado boca arriba, elevá la cadera sin arquear la zona lumbar.", "4ARVctk7paE", [
      ["Puente de glúteos a una pierna", "0Y7sFXCgNr0"], ["Puente de glúteos con marcha"],
    ]],
    ["Buenos días", "Barra en la espalda. Inclinate desde la cadera con la columna neutra.", "ZJAnHmh3Ssw", [
      ["Buenos días con banda"],
    ]],
    ["Curl femoral", "Flexioná las rodillas llevando los talones a los glúteos y volvé lento.", "iVX_UDaKxaU", [
      ["Curl femoral sentado", "K6Fw79Tu5Fs"], ["Curl femoral con fitball", "PUPZIYwosbI"], ["Curl femoral deslizante"],
    ]],
  ],
  "Empuje": [
    ["Press banca", "Escápulas juntas y pies firmes. Bajá al pecho y empujá.", "8NF3wRkmGbw", [
      ["Press banca con mancuernas"], ["Press banca agarre cerrado"],
    ]],
    ["Press inclinado", "Press en banco inclinado, con más énfasis en la parte alta del pecho y el hombro.", "5XRE9cnnfVw", [
      ["Press inclinado con mancuernas", "tXmgIuNO-3o"],
    ]],
    ["Press militar", "Empujá por encima de la cabeza sin arquear la zona lumbar.", "K2Wu1_ZruKQ", [
      ["Press militar con mancuernas", "eHY09oHxzQg"], ["Press militar a un brazo"],
    ]],
    ["Push press", "Press sobre la cabeza con un impulso corto de piernas.", "V55Jp7TDltk", [
      ["Push press con mancuernas", "4UAyYBJFMpY"],
    ]],
    ["Landmine press", "Empujá la punta de la barra hacia arriba y adelante.", "R2ORnt_kLV0", [
      ["Landmine press a un brazo de rodillas", "2F3Ac_c0ql0"], ["Landmine press con rotación"],
    ]],
    ["Flexiones de brazos", "Cuerpo en línea recta. Bajá el pecho y empujá el piso.", "", [
      ["Flexiones inclinadas", "SWE_b1z7jKU"], ["Flexiones declinadas", "JkxJ9-NpJm0"], ["Flexiones con banda"],
    ]],
    ["Fondos", "Bajá con control hasta donde el hombro esté cómodo y empujá.", "K4mJV2do5z4", [
      ["Fondos asistidos"], ["Fondos con lastre", "VsdBVK6bECw"],
    ]],
  ],
  "Tracción": [
    ["Dominadas", "Colgado de la barra, llevá el pecho arriba empezando desde las escápulas.", "KF8VzmUEgMY", [
      ["Dominadas supinas", "kUhl8-1VWz4"], ["Dominadas asistidas", "nHJs7LFOY2Y"], ["Dominadas con lastre"],
    ]],
    ["Jalón al pecho", "Bajá la barra al pecho sin balancear el tronco.", "bPAqG0B8_HQ", [
      ["Jalón al pecho agarre neutro", "RLbw7NgUPgo"], ["Jalón al pecho a un brazo"],
    ]],
    ["Remo con barra", "Tronco inclinado y firme. Llevá la barra al abdomen.", "m57r3hS1cdo", [
      ["Remo Pendlay", "S--z-20Tv4s"], ["Remo con barra supino"],
    ]],
    ["Remo con mancuerna", "Llevá la mancuerna a la cadera sin rotar el tronco.", "tfUjhPbYRVg", []],
    ["Remo invertido", "Cuerpo recto colgado de la barra. Llevá el pecho hacia ella.", "odmgyXl-6X8", [
      ["Remo invertido en TRX", "uWrPwGUHPGE"], ["Remo invertido con pies elevados"],
    ]],
    ["Face pull", "Tirá hacia la cara con los codos altos y rotá los hombros hacia afuera.", "BwFDZGcM0Hc", [
      ["Face pull con banda", "qohLuTab1uE"],
    ]],
  ],
  "Potencia": [
    ["Cargada de potencia", "Extendé cadera, rodillas y tobillos con explosión y recibí la barra en los hombros.", "StKRvGiW9dY", [
      ["Cargada de potencia colgante", "SZpcIeqUsnI"], ["Cargada de potencia desde bloques"],
    ]],
    ["Arranque", "Llevá la barra del piso a encima de la cabeza en un solo movimiento.", "UMKW_M7n2vE", [
      ["Arranque a un brazo con mancuerna", "s8h7XP1-QIU"], ["Arranque colgante"],
    ]],
    ["Tirón de cargada", "Primera parte de la cargada, sin recibir la barra. Más simple de aprender.", "7afzXBhN_HI", [
      ["Tirón alto de cargada", "59Wy-eAFVj4"], ["Tirón de cargada colgante"],
    ]],
    ["Segundo tiempo", "Impulso de piernas y recepción de la barra con los brazos extendidos.", "Wsay2mvdEBU", [
      ["Segundo tiempo de potencia", "Ir_34nxrk1Q"], ["Segundo tiempo en tijera", "2GPA-cjUFnA"],
    ]],
    ["Swing con kettlebell", "Extensión explosiva de cadera. Los brazos solo acompañan.", "4MYm1HH7UOI", [
      ["Swing con kettlebell a una mano"],
    ]],
    ["Sentadilla con salto", "Bajá, saltá lo más alto posible y aterrizá suave.", "MGMXflqTPOU", [
      ["Sentadilla con salto con barra"], ["Sentadilla con salto con mancuernas"],
    ]],
  ],
  "Pliometría": [
    ["Salto con contramovimiento (CMJ)", "Bajada rápida y salto vertical máximo.", "K-Puahl_o74", [
      ["CMJ con brazos (Abalakov)", "wCsf2spOqwY"], ["CMJ a una pierna"],
    ]],
    ["Squat jump", "Salto desde media sentadilla quieta, sin rebote.", "vZ6x9nkFTv4", []],
    ["Saltos al cajón", "Saltá al cajón y aterrizá estable. Bajá caminando.", "iw3GUdPwBFM", [
      ["Salto lateral al cajón", "kJqEVtWkYHo"], ["Salto al cajón a una pierna", "WBDJ6HMLTAU"],
    ]],
    ["Drop jump", "Dejate caer de un cajón y rebotá con el menor contacto posible.", "eA9ngSle-SY", [
      ["Drop jump a una pierna"],
    ]],
    ["Caída y aterrizaje", "Dejate caer y frená en posición estable. Enseña a aterrizar.", "WmcEiWGOiPg", [
      ["Caída y aterrizaje a una pierna", "XC0MxOkyWCU"], ["Caída y aterrizaje con giro"],
    ]],
    ["Saltos con vallas", "Saltos seguidos sobre vallas con contactos cortos.", "0H_fXWTUSiY", [
      ["Saltos laterales con vallas", "4mYxrvidumE"], ["Saltos con vallas a una pierna", "dOezLxJy6Is"],
    ]],
    ["Salto horizontal", "Saltá hacia adelante lo más lejos posible y frená estable.", "c6Etg7bpFfI", [
      ["Triple salto horizontal", "4eNeQ9aK6qo"], ["Triple salto horizontal a una pierna", "uP26SPA1ys8"],
    ]],
    ["Saltos laterales (skater)", "De una pierna a la otra hacia el costado, frenando cada apoyo.", "8fAogMVW-to", [
      ["Saltos laterales con pausa"],
    ]],
    ["Bounding", "Zancadas saltadas, buscando distancia en cada apoyo.", "nTwTgnkFsNk", [
      ["Bounding a una pierna", "LAFf_sKB0cg"],
    ]],
    ["Pogo jumps", "Rebotes cortos de tobillo con las rodillas casi extendidas.", "RjWXLpu-0TE", [
      ["Pogo jumps a una pierna", "jQkbmrUtBJU"], ["Pogo jumps laterales a una pierna", "JWUckmiWksI"],
    ]],
    ["Tuck jump", "Salto vertical llevando las rodillas al pecho.", "DFAEBT-A7lw", []],
    ["Flexiones pliométricas", "Empujá con explosión hasta despegar las manos.", "Hj5uJMoA3vw", [
      ["Flexiones pliométricas asistidas", "rTBACK7CRo0"], ["Flexiones pliométricas en la pared", "fvCBypG8dwA"],
    ]],
  ],
  "Lanzamientos": [
    ["Lanzamiento sobre la cabeza", "Lanzá con todo el cuerpo, desde las piernas hacia los brazos.", "5cNo5QLf90Q", [
      ["Lanzamiento hacia atrás", "j2iNY9aLmys"], ["Lanzamiento sobre la cabeza con paso"],
    ]],
    ["Lanzamiento rotacional", "Girá desde la cadera y lanzá contra la pared.", "MZ55qkrFlX4", [
      ["Lanzamiento rotacional de rodillas", "-S_FklBEtsQ"], ["Lanzamiento rotacional a una pierna", "ve2c-XV1qDo"],
    ]],
    ["Pase de pecho", "Empujá el balón desde el pecho con máxima velocidad.", "0lokMwv2tq4", [
      ["Pase de pecho de rodillas", "th_u4qh7WPU"],
    ]],
    ["Slam", "Llevá el balón arriba y tiralo con fuerza contra el piso.", "EsAhU1jHpiQ", [
      ["Slam lateral", "2hADNthLH3o"], ["Slam rotacional", "XfTF2kURQDo"],
    ]],
  ],
  "Velocidad y agilidad": [
    ["Sprint", "Carrera a máxima velocidad con recuperación completa.", "7EY6CEF5DJY", [
      ["Sprint 10 m"], ["Sprint 20 m"], ["Sprint 30 m"], ["Sprint lanzado"],
    ]],
    ["Sprint resistido", "Aceleración contra resistencia, sin perder la técnica.", "fmulrh8hUwM", [
      ["Sprint resistido con banda", "F0XFX4xQFk4"], ["Sprint en cuesta"],
    ]],
    ["Skipping", "Elevación alternada de rodillas con apoyo activo del pie.", "uRuV40jNgB0", [
      ["Skipping bajo", "TDcn8D_ZbIM"], ["Skipping alto", "be9pu8HPhbk"],
    ]],
    ["Cambio de dirección", "Frená bajo, plantá el pie de afuera y salí rápido.", "", [
      ["Cambio de dirección 5-10-5", "VJF5ZEiwU4Y"], ["Cambio de dirección en T", "86eNxUhXo24"], ["Cambio de dirección en zigzag"],
    ]],
  ],
  "Core": [
    ["Plancha", "Cuerpo en línea, con abdomen y glúteos activos.", "43kc5sBSpJ8", [
      ["Plancha lateral", "I1rfrsHLXpc"], ["Plancha con toque de hombros"],
    ]],
    ["Pallof press", "Extendé los brazos con la banda sin dejar que el tronco rote.", "KRBZd4UIaao", [
      ["Pallof press de rodillas"],
    ]],
    ["Dead bug", "Boca arriba, extendé brazo y pierna opuestos con la zona lumbar apoyada.", "ReuAmZVdt9E", [
      ["Dead bug con banda"],
    ]],
    ["Bird dog", "En cuatro apoyos, extendé brazo y pierna opuestos sin mover la cadera.", "RMUwpRrivOo", []],
    ["Rueda abdominal", "Rodá hacia adelante sin arquear la espalda.", "xgZWd_Wnqug", [
      ["Rueda abdominal de pie", "RSmtXo0HBjA"],
    ]],
    ["Caminata del granjero", "Caminá con carga y el tronco erguido.", "8OtwXwrJizk", [
      ["Caminata del granjero a una mano", "58zoUXlwDRM"], ["Caminata con carga sobre la cabeza"],
    ]],
  ],
  "Prevención y accesorios": [
    ["Curl nórdico", "De rodillas y con los pies sujetos, bajá el tronco lo más lento posible.", "GNxE4tI_IBM", [
      ["Curl nórdico asistido con banda", "F5vLMWjF85k"],
    ]],
    ["Plancha Copenhague", "Plancha lateral con la pierna de arriba apoyada, para los aductores.", "2CJIw7hce6M", [
      ["Plancha Copenhague corta", "nhGK-DxiGBE"], ["Plancha Copenhague dinámica", "giFzlGK1TMM"],
    ]],
    ["Gemelos", "Subí los talones al máximo y bajá con control.", "OKFDQOQAk6w", [
      ["Gemelos sentado", "nVPaa0LzK2g"], ["Gemelos a una pierna", "5UiHopYrGM0"],
    ]],
    ["Tibial anterior", "Llevá la punta del pie hacia arriba con los talones apoyados.", "nRMlY4_tsTo", [
      ["Tibial anterior con banda"],
    ]],
    ["Equilibrio a una pierna", "Mantené el apoyo estable, con la rodilla alineada.", "RMdL-XZ8qo8", [
      ["Equilibrio a una pierna en BOSU", "eYsubqHHMW8"], ["Equilibrio a una pierna con pelota", "A1UnaqKF0WE"],
    ]],
    ["Rotación externa de hombro", "Codo pegado al cuerpo. Rotá el antebrazo hacia afuera.", "6HnWxCWOAHA", [
      ["Rotación externa de hombro con polea", "R9uAG-xMkuU"], ["Rotación externa de hombro con mancuerna"],
    ]],
    ["Elevaciones en Y, T y W", "Elevá los brazos formando cada letra, controlando las escápulas.", "zCQrWhfGppk", []],
    ["Caminata lateral con banda", "Pasos laterales cortos sin perder la tensión de la banda.", "RQNKFemP6vo", []],
    ["Curl de bíceps", "Flexioná los codos sin balancear el tronco.", "", [
      ["Curl de bíceps martillo", "_dteHp6Zxwc"], ["Curl de bíceps con barra"],
    ]],
    ["Extensión de tríceps", "Extendé los codos manteniéndolos fijos.", "Q9XmxSQ04iU", [
      ["Extensión de tríceps sobre la cabeza", "Bd4V8CnmPQo"],
    ]],
  ],
};

const videoUrl = (youtubeId?: string) => (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : "");

// El id sale del nombre: si se renombra un ejercicio de esta lista, las copias
// editadas de los coaches dejan de reemplazarlo y aparecen como ejercicios propios.
export const BASE_GLOSSARY: GlossaryExercise[] = (Object.entries(ROWS) as [ExerciseCategory, ExerciseRow[]][])
  .flatMap(([category, rows]) => rows.map(([name, description, youtubeId, variants]) => ({
    id: slugify(name),
    name,
    category,
    description,
    videoUrl: videoUrl(youtubeId),
    variants: variants.map(([variantName, variantId]) => ({ id: slugify(variantName), name: variantName, videoUrl: videoUrl(variantId) })),
  })));
