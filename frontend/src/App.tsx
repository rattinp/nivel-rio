import { useNiveles } from "./useNiveles";
import { RiverCard } from "./RiverCard";

function formatFechaHora(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("es-UY", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function App() {
  const { datos, cargando, error } = useNiveles();

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__header-icon" aria-hidden="true">
          〜
        </div>
        <div>
          <h1 className="app__title">Nivel del Río</h1>
          <p className="app__subtitle">Río Uruguay · Salto Grande</p>
        </div>
      </header>

      <main className="app__main">
        {cargando && <p className="app__estado">Cargando niveles…</p>}

        {error && !cargando && (
          <p className="app__estado app__estado--error">
            No se pudo obtener el dato ({error}).
          </p>
        )}

        {datos && (
          <>
            <div className="app__cards">
              <RiverCard nombre="Puerto Salto" ciudad="Salto (UY)" estacion={datos.salto} />
              <RiverCard
                nombre="Puerto Concordia"
                ciudad="Concordia (AR)"
                estacion={datos.concordia}
              />
            </div>
            <p className="app__actualizado">
              Última actualización: {formatFechaHora(datos.actualizadoEn)}
            </p>
          </>
        )}
      </main>

      <footer className="app__footer">
        Datos automáticos de saltogrande.org, sin validación oficial —
        Comisión Técnica Mixta de Salto Grande.
      </footer>
    </div>
  );
}
