// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";

import { connectFirestoreEmulator, initializeFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { connectAuthEmulator, getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Tests end-to-end (npm run test:e2e): la app habla con los emuladores locales,
// nunca con la base real. En desarrollo y producción esta variable no existe.
const useEmulators = import.meta.env.VITE_USE_EMULATORS === "true";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD7nqtjiaYBF2WlIpBzAdRnx1McwDbKssQ",
  authDomain: "sportplanapp.firebaseapp.com",
  // "demo-": proyecto de los emuladores, no puede tocar nada real
  projectId: useEmulators ? "demo-sportplan" : "sportplanapp",
  storageBucket: "sportplanapp.firebasestorage.app",
  messagingSenderId: "431841601239",
  appId: "1:431841601239:web:83c7232a5428e0c5a6f292",
  measurementId: "G-ZJ0SK7N98B"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Caché local persistente: lo que ya se cargó una vez sigue disponible sin
// conexión (ej. el atleta abriendo su rutina en un gimnasio sin señal).
// En los tests va en memoria para que cada corrida arranque limpia.
export const db = initializeFirestore(app, {
  localCache: useEmulators ? memoryLocalCache() : persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
export const auth = getAuth(app);

if (useEmulators) {
  connectFirestoreEmulator(db, "127.0.0.1", 8085);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}
