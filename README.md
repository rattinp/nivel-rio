# Nivel del Río — Salto / Concordia

Sitio mobile-first que muestra el nivel actual del río en Puerto Salto y
Puerto Concordia, con datos de saltogrande.org.

## Por qué esta arquitectura

El frontend **nunca** llama a saltogrande.org directamente. Una Cloud
Function (`functions/`) consulta la API pública de la CTM cada 15
minutos y guarda el último valor en Firestore (`niveles/actual`). El
sitio público solo lee ese documento cacheado.

Con esto, un pico de miles de visitas durante una crecida es solo
tráfico de lectura sobre un documento chico de Firestore — barato y
escalable — en vez de miles de scrapes simultáneos contra el sitio de
la CTM (que además podría bloquearte o caerse).

## 1. Crear el proyecto Firebase

1. Andá a https://console.firebase.google.com → crear proyecto (podés
   reusar uno existente o crear uno nuevo, separado de otros proyectos
   tuyos para no mezclar cuotas).
2. Activá **Firestore Database** (modo producción).
3. Activá **Functions** (requiere plan Blink/pay-as-you-go, pero el
   uso de este proyecto — 1 función corriendo cada 15 min — entra
   cómodo en la capa gratuita de todas formas).
4. En "Configuración del proyecto → Tus apps", agregá una app web y
   copiá el objeto `firebaseConfig`.

## 2. Configurar el frontend

Pegá el `firebaseConfig` real en `frontend/src/firebase.ts`
(reemplazando los valores `TU_...`).

```bash
cd frontend
npm install
npm run dev   # probar en local
```

## 3. Desplegar las Cloud Functions

```bash
npm install -g firebase-tools   # si no lo tenés
firebase login
firebase init functions         # elegí el proyecto, JavaScript, no ESLint estricto
# copiá functions/index.js y functions/package.json sobre lo que genera el init
firebase deploy --only functions
```

Después del primer deploy, Firestore todavía no tiene datos (el
scheduler recién corre a los 15 min). Para no esperar, abrí en el
navegador la URL que te da el deploy para
`actualizarNivelesManual` — dispara una actualización inmediata.

## 4. Reglas de Firestore (solo lectura pública)

En Firestore → Reglas, usá algo así — el público solo puede **leer**,
nunca escribir (solo tu Cloud Function escribe, con permisos de admin):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /niveles/actual {
      allow read: if true;
      allow write: if false;
    }
  }
}
```

## 5. Deploy del frontend a Vercel

```bash
cd frontend
npm run build
```

Conectá el repo de GitHub a Vercel (igual que hiciste con SunGuard),
con "Root Directory" apuntando a `frontend/`. Framework preset:
Vite. No hace falta ninguna variable de entorno secreta — el
`firebaseConfig` de una app web de Firebase es público por diseño.

## Ajustes pendientes / a definir con vos

- El indicador visual de "línea de agua" en cada tarjeta usa un rango
  ilustrativo (4m–10m) para calcular qué tan llena se ve, **no**
  representa umbrales oficiales de alerta de crecida. Si la CTM
  publica valores de alerta oficiales para Salto y Concordia, los
  cambiamos en `frontend/src/RiverCard.tsx`
  (`NIVEL_MIN_VISUAL` / `NIVEL_MAX_VISUAL`) y podemos agregar un
  estado de "alerta" en rojo cuando se superen.
- La estética está inspirada en la app institucional que me pasaste
  (header celeste, números grandes) pero simplificada a lo esencial:
  dos tarjetas con nivel, tendencia y hora de actualización.
