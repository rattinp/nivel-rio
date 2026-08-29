import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Reemplazá estos valores por los de tu proyecto Firebase
// (Configuración del proyecto → Tus apps → SDK setup and configuration).
// Podés reutilizar el mismo proyecto de SunGuard o crear uno nuevo;
// para este caso de uso alcanza con el plan gratuito (Spark).
const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_PROYECTO.firebaseapp.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_PROYECTO.appspot.com",
  messagingSenderId: "TU_SENDER_ID",
  appId: "TU_APP_ID",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
