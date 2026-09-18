# 🎟️ Arquitectura y Plan de Implementación — tick

## ¿Qué es cada pieza?

| Pieza | Tecnología | Rol |
|-------|-----------|-----|
| **Backend (este repo)** | Node.js + Express | Servidor API REST. Habla con MongoDB y responde peticiones |
| **Base de datos** | MongoDB Atlas (nube) | Almacena los eventos. Una sola instancia compartida |
| **Web** | HTML + JS (Bootstrap) | Frontend web servido por el mismo Express |
| **App móvil** | React Native + Expo | Consume el mismo API REST que la web |

---

## 🗺️ Diagrama de coexistencia

```
┌─────────────────────────────────────────────────────────────┐
│                     MongoDB Atlas (nube)                    │
│              Base de datos: ticketmezquital                 │
│                  Colección: events                          │
└───────────────────────────┬─────────────────────────────────┘
                            │  Mongoose (conexión segura)
                            │
              ┌─────────────▼─────────────┐
              │   Backend — tick repo     │
              │   Node.js + Express       │
              │   Puerto 4000             │
              │                           │
              │  GET  /api/events         │
              │  POST /api/events         │
              └──────────┬────────────────┘
                         │  HTTP / REST (JSON)
           ┌─────────────┴──────────────────┐
           │                                │
┌──────────▼──────────┐          ┌──────────▼──────────┐
│   Navegador Web     │          │   App React Native   │
│   (index.html)      │          │   Expo Go (dev)      │
│   Bootstrap + JS    │          │   APK + EAS (prod)   │
└─────────────────────┘          └─────────────────────┘
```

> **Clave:** Ni la web ni la app hablan directo con MongoDB.
> Todo pasa por el Backend. La base de datos es **una sola** y compartida.

---

## 🔄 Flujo de datos — ejemplo real

### Ver eventos (GET)

```
App o Web  →  GET /api/events  →  Backend  →  MongoDB (busca todos)
App o Web  ←  [ array de eventos en JSON ]  ←  Backend
```

### Crear un evento (POST)

```
App o Web  →  POST /api/events + datos  →  Backend  →  MongoDB (guarda)
App o Web  ←  { evento creado en JSON }  ←  Backend
```

---

## 📱 Ciclo de vida de la App (Expo + EAS)

```
DESARROLLO                    DISTRIBUCIÓN                PRODUCCIÓN
──────────────────────────────────────────────────────────────────────
Escribes código   →   eas build --platform android  →  APK instalado
en tu PC               (genera el APK una vez)          en el teléfono

Expo Go (en red local):
  El teléfono corre tu código directamente sin compilar (desarrollo rápido)

ACTUALIZACIONES OTA (Over the Air):
  eas update  →  Expo sube el nuevo JS a sus servidores
                 La APK instalada descarga y aplica el cambio
                 SIN necesitar publicar en la Play Store
```

---

## 🌐 URLs según el entorno

| Entorno | URL del Backend | Cómo accede la App |
|---------|-----------------|--------------------|
| **Desarrollo local** | `http://192.168.X.X:4000` | Expo Go + PC en misma red Wi-Fi |
| **Producción / EAS** | `https://tu-backend.railway.app` | URL pública, cualquier red |

---

## 🗂️ Plan de implementación paso a paso

### Fase 1 — Desarrollo (ya disponible hoy)

- [x] Backend Express corriendo en puerto 4000
- [x] Conexión a MongoDB Atlas establecida
- [x] Endpoints `GET /api/events` y `POST /api/events` funcionales
- [ ] Crear proyecto Expo: `npx create-expo-app tick-app`
- [ ] En la app, apuntar al backend con la IP local
- [ ] Crear pantalla de lista de eventos (FlatList consumiendo GET /api/events)
- [ ] Crear pantalla de detalle de evento

### Fase 2 — Integración

- [ ] Crear un archivo `src/config/api.js` en la app con la URL base
- [ ] Crear hooks o servicios para cada endpoint
- [ ] Pantalla de crear evento (POST /api/events)
- [ ] Manejo de errores y estados de carga

### Fase 3 — Deploy y distribución

- [ ] Hacer deploy del backend en Railway o Render (URL pública fija)
- [ ] Actualizar la URL en la app al dominio de producción
- [ ] `eas build --platform android` → genera el APK
- [ ] Para futuras actualizaciones de JS: `eas update` (sin re-generar APK)

---

## 📁 Estructura sugerida de la App (React Native)

```
tick-app/
├── src/
│   ├── config/
│   │   └── api.js           ← URL base del backend
│   ├── services/
│   │   └── events.js        ← funciones fetch (getEvents, createEvent)
│   ├── hooks/
│   │   └── useEvents.js     ← estado + lógica de eventos
│   └── screens/
│       ├── HomeScreen.jsx   ← lista de eventos
│       └── DetailScreen.jsx ← detalle de un evento
└── App.js
```

### src/config/api.js

```js
// Cambia esta URL según el entorno:
// Desarrollo:  'http://192.168.X.X:4000'
// Producción:  'https://tu-backend.railway.app'
export const API_BASE_URL = 'http://192.168.X.X:4000';
```

### src/services/events.js

```js
import { API_BASE_URL } from '../config/api';

export const getEvents = async () => {
  const res = await fetch(`${API_BASE_URL}/api/events`);
  if (!res.ok) throw new Error('Error al obtener eventos');
  return res.json();
};

export const createEvent = async (eventData) => {
  const res = await fetch(`${API_BASE_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(eventData),
  });
  if (!res.ok) throw new Error('Error al crear evento');
  return res.json();
};
```

---

## ✅ Resumen

- El **backend** (este repo) es el único que se conecta a MongoDB. Nadie más toca la base de datos.
- La **web** y la **app móvil** hablan con el backend vía HTTP. Mismo API, mismos datos.
- La app usa **Expo Go** para desarrollo rápido y **EAS** para generar y distribuir el APK.
- Las actualizaciones de lógica/UI se envían con `eas update` sin tocar el APK instalado.
- La base de datos es **compartida**: lo que se crea en la web aparece en la app y viceversa.
