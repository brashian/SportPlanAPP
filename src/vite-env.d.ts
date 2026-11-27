/// <reference types="vite/client" />

interface ImportMetaEnv {
  // "true" solo en los tests end-to-end (vite --mode e2e): la app usa los emuladores
  readonly VITE_USE_EMULATORS?: string;
}
