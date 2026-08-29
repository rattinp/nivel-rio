import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";

export interface Estacion {
  nivel: number;
  nivelAnterior: number | null;
  fecha: string; // ISO
}

export interface NivelesDoc {
  salto: Estacion;
  concordia: Estacion;
  actualizadoEn: string;
}

interface EstadoNiveles {
  datos: NivelesDoc | null;
  cargando: boolean;
  error: string | null;
}

/**
 * Se suscribe al documento cacheado en Firestore (niveles/actual).
 * Nunca llama a saltogrande.org directamente: por eso miles de
 * visitantes simultáneos solo generan lecturas de Firestore, no
 * carga sobre el sitio de la CTM.
 */
export function useNiveles(): EstadoNiveles {
  const [datos, setDatos] = useState<NivelesDoc | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const ref = doc(db, "niveles", "actual");
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setCargando(false);
        if (snap.exists()) {
          setDatos(snap.data() as NivelesDoc);
          setError(null);
        } else {
          setError("Todavía no hay datos cargados en Firestore.");
        }
      },
      (err) => {
        setCargando(false);
        setError(err.message);
      }
    );
    return () => unsub();
  }, []);

  return { datos, cargando, error };
}
