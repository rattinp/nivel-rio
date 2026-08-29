/**
 * Cloud Function (Firebase Functions v2) que consulta la API CSV pública
 * de saltogrande.org cada 15 minutos y guarda el último nivel de las
 * estaciones "Salto" y "Puerto Concordia" en Firestore.
 *
 * El frontend NUNCA llama a saltogrande.org directamente: siempre lee
 * el documento cacheado en Firestore. Así, un pico de miles de visitas
 * durante una crecida solo genera lecturas de Firestore (baratas y
 * escalables), no miles de llamadas al sitio de la CTM.
 */

const { onSchedule } = require("firebase-functions/v2/scheduler");
const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// Códigos de estación relevados desde saltogrande.org (datos_estacion.php)
const ESTACIONES = {
  salto: { codigo: "A501258E", nombre: "Salto" },
  concordia: { codigo: "A50012EE", nombre: "Puerto Concordia" },
};

const BASE_URL = "https://saltogrande.org/datos_estacion_csv.php";

function formatFechaAR(date) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Descarga el CSV de una estación para el día de hoy y devuelve el
 * registro más reciente (la API entrega los datos ordenados desc.).
 */
async function obtenerUltimoNivel(codigoEstacion) {
  const hoy = formatFechaAR(new Date());
  const url = `${BASE_URL}?estacion=${codigoEstacion}&desde=${encodeURIComponent(
    hoy
  )}&hasta=${encodeURIComponent(hoy)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`saltogrande.org respondió ${res.status} para ${codigoEstacion}`);
  }
  const csvText = await res.text();
  const lineas = csvText.trim().split("\n").filter(Boolean);

  // lineas[0] es el header "Fecha;Nivel;Lluvia"
  if (lineas.length < 2) {
    throw new Error(`CSV vacío para estación ${codigoEstacion}`);
  }

  const [fechaStr, nivelStr] = lineas[1].split(";");
  const [fechaPart, horaPart] = fechaStr.split(" ");
  const [dd, mm, yyyy] = fechaPart.split("/");
  // Construimos un ISO string asumiendo hora local Argentina/Uruguay (UTC-3)
  const fechaISO = `${yyyy}-${mm}-${dd}T${horaPart}:00-03:00`;

  // Segundo registro más reciente (15 min antes), para poder calcular
  // la tendencia sin depender de una segunda consulta.
  let nivelAnterior = null;
  if (lineas.length >= 3) {
    const [, nivelAnteriorStr] = lineas[2].split(";");
    nivelAnterior = parseFloat(nivelAnteriorStr.replace(",", "."));
  }

  return {
    nivel: parseFloat(nivelStr.replace(",", ".")),
    nivelAnterior,
    fecha: fechaISO,
  };
}

async function actualizarNiveles() {
  const [salto, concordia] = await Promise.all([
    obtenerUltimoNivel(ESTACIONES.salto.codigo),
    obtenerUltimoNivel(ESTACIONES.concordia.codigo),
  ]);

  await db.doc("niveles/actual").set({
    salto,
    concordia,
    actualizadoEn: new Date().toISOString(),
  });

  console.log("Niveles actualizados:", { salto, concordia });
}

// Se ejecuta cada 15 minutos, alineado con la frecuencia real de la
// telemetría de saltogrande.org.
exports.actualizarNivelesRio = onSchedule(
  { schedule: "every 15 minutes", timeZone: "America/Montevideo" },
  async () => {
    await actualizarNiveles();
  }
);

// Endpoint HTTP manual, útil para forzar una actualización mientras
// probás el proyecto o justo después de desplegarlo (Firestore recién
// tiene datos después de la primera corrida del scheduler o de esta
// llamada manual).
exports.actualizarNivelesManual = onRequest(async (req, res) => {
  try {
    await actualizarNiveles();
    res.status(200).send("OK: niveles actualizados");
  } catch (err) {
    console.error(err);
    res.status(500).send(`Error: ${err.message}`);
  }
});
