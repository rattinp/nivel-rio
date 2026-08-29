import type { Estacion } from "./useNiveles";

interface Props {
  nombre: string;
  ciudad: string;
  estacion: Estacion;
}

// Rango ilustrativo para la altura de la "ola" visual. No representa
// umbrales oficiales de alerta de la CTM — es solo una referencia
// visual rápida. Ajustalo cuando tengas los valores de alerta reales.
const NIVEL_MIN_VISUAL = 4;
const NIVEL_MAX_VISUAL = 10;

function calcularFillPct(nivel: number) {
  const pct =
    ((nivel - NIVEL_MIN_VISUAL) / (NIVEL_MAX_VISUAL - NIVEL_MIN_VISUAL)) * 100;
  return Math.min(96, Math.max(4, pct));
}

function formatHora(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit" });
}

function tendencia(nivel: number, anterior: number | null) {
  if (anterior === null) return { texto: "—", clase: "estable" };
  const delta = nivel - anterior;
  if (Math.abs(delta) < 0.005) return { texto: "estable", clase: "estable" };
  if (delta > 0) return { texto: `↑ subiendo`, clase: "subiendo" };
  return { texto: `↓ bajando`, clase: "bajando" };
}

export function RiverCard({ nombre, ciudad, estacion }: Props) {
  const fillPct = calcularFillPct(estacion.nivel);
  const t = tendencia(estacion.nivel, estacion.nivelAnterior);

  return (
    <div className="river-card">
      <div className="river-card__content">
        <div className="river-card__header">
          <span className="river-card__ciudad">{ciudad}</span>
          <span className="river-card__nombre">{nombre}</span>
        </div>

        <div className="river-card__nivel">
          {estacion.nivel.toFixed(2)}
          <span className="river-card__unidad">m</span>
        </div>

        <div className="river-card__meta">
          <span className={`river-card__tendencia river-card__tendencia--${t.clase}`}>
            {t.texto}
          </span>
          <span className="river-card__hora">act. {formatHora(estacion.fecha)}</span>
        </div>
      </div>

      <div className="river-card__gauge" aria-hidden="true">
        <div className="river-card__gauge-fill" style={{ height: `${fillPct}%` }}>
          <svg
            className="river-card__wave-svg"
            viewBox="0 0 400 24"
            preserveAspectRatio="none"
          >
            <path
              d="M0 12 C 50 24, 100 0, 150 12 S 250 24, 300 12 S 400 0, 400 12 V 24 H 0 Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
