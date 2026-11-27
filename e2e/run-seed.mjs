// Carga los datos de prueba en los emuladores ya levantados (para explorar a mano).
// Uso: node e2e/run-seed.mjs
import { seed } from "./seed.mjs";

const { today } = await seed();
console.log(`Datos de prueba cargados (sesión de hoy: ${today}).`);
process.exit(0);
