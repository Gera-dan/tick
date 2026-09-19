# 🎫 Tickets - Plataforma de Boletaje Digital (Valle del Mezquital)

> Tecnología para publicar, vender y controlar el acceso a eventos culturales y tradicionales del Valle del Mezquital.

---

## 📌 1. ¿Qué es Tickets?

Tickets es una plataforma digital de boletaje orientada a eventos culturales, institucionales y comunitarios del Valle del Mezquital, Hidalgo.

El proyecto centraliza la publicación de eventos, la consulta de información, la venta de boletos y el control de acceso mediante una arquitectura web y móvil respaldada por un API REST común.

Su propuesta de valor consiste en proporcionar a los organizadores una herramienta tecnológica para mejorar la trazabilidad de las ventas, reducir el riesgo de falsificación y facilitar el control del aforo.

## 🎯 2. ¿De qué trata? (Propósito e Impacto)

- **Problema que resuelve:**
  - Uso de boletos físicos susceptibles de falsificación o reventa.
  - Tiempos de espera prolongados en taquilla.
  - Información dispersa sobre eventos culturales y recreativos.
  - Falta de herramientas digitales para promoción, venta y control de acceso.
  - Dificultad para consultar reportes de ventas y aforo en tiempo real.

- **Por qué y Para qué:**
  - Centralizar la oferta de eventos culturales de la región.
  - Facilitar la compra anticipada de boletos.
  - Mejorar la identificación y validación de accesos.
  - Apoyar a municipios, comités de feria y asociaciones de charros en la administración de sus eventos.
  - Contribuir a la formalización, promoción y crecimiento de las actividades culturales del Valle del Mezquital.

La plataforma está dirigida a organizadores institucionales y comunitarios, así como a los asistentes que desean consultar y adquirir boletos para eventos regionales.

## 🚀 3. ¿Cómo se usa? (Guía de Inicio Rápido)

### Requisitos Previos

- Node.js instalado.
- npm instalado.
- Acceso a una instancia de MongoDB Atlas.
- Variables de configuración para la conexión segura con MongoDB.
- Navegador web actualizado.
- Para el desarrollo móvil:
  - Expo Go.
  - React Native con Expo.
  - EAS CLI para generación y distribución de aplicaciones.

> **Nota:** Las versiones exactas de Node.js, npm, Expo y EAS deben definirse en la documentación técnica del proyecto antes de establecerlas como requisito obligatorio.

### Instalación y Ejecución

```bash
# Clonar el repositorio
git clone https://github.com/Gera-dan/tick.git

# Acceder al proyecto
cd tick

# Instalar las dependencias
npm install

# Iniciar el backend
npm start
```

El backend utiliza el puerto `4000` durante el desarrollo local y expone los siguientes endpoints principales:

```text
GET  /api/events
POST /api/events
```

La aplicación web se comunica con el backend mediante HTTP y JSON. La aplicación móvil debe utilizar la URL base del API correspondiente al entorno:

```text
Desarrollo local:
http://192.168.X.X:4000

Producción:
https://tu-backend.railway.app
```

> **Configuración pendiente:** El nombre exacto de las variables de entorno y el comando oficial de inicio deben documentarse conforme al contenido vigente de `package.json` y del archivo de configuración del servidor.

## 🏗️ 4. ¿Cómo está construido? (Arquitectura y Stack)

- **Frontend:**
  - HTML.
  - JavaScript.
  - Bootstrap.
  - La interfaz web es servida por el backend mediante Express.
  - La futura aplicación móvil se desarrollará con React Native y Expo.

- **Backend / Base de Datos:**
  - Node.js.
  - Express.
  - API REST.
  - MongoDB Atlas.
  - Mongoose para la conexión segura con la base de datos.
  - La colección principal definida para el prototipo es `events`.

- **Infraestructura:**
  - MongoDB Atlas como servicio de base de datos en la nube.
  - Backend ejecutado localmente en el puerto `4000` durante el desarrollo.
  - Despliegue futuro del backend en Railway o Render.
  - Expo Go para desarrollo móvil.
  - EAS para generar y distribuir la aplicación Android.
  - `eas update` para futuras actualizaciones del código JavaScript sin regenerar el APK.

- **Principio arquitectónico:**

  La web y la aplicación móvil no se conectan directamente con MongoDB. Ambas consumen el mismo API REST, mientras que el backend es el único componente autorizado para comunicarse con la base de datos.

```text
┌─────────────────────────────┐
│       MongoDB Atlas          │
│     Colección: events        │
└──────────────┬──────────────┘
               │ Mongoose
               │
┌──────────────▼──────────────┐
│    Node.js + Express         │
│        API REST              │
│         Puerto 4000          │
└──────────────┬──────────────┘
               │ HTTP / JSON
       ┌───────┴────────┐
       │                │
┌──────▼──────┐  ┌──────▼──────┐
│ Web HTML/JS │  │ React Native│
│ + Bootstrap │  │    + Expo   │
└─────────────┘  └─────────────┘
```

- **Estructura del Repositorio:**

  ```text
  /
  ├── ARQUITECTURA.md
  ├── README.md
  ├── package.json
  ├── package-lock.json
  ├── index.html
  ├── [archivos del backend Express]
  ├── [archivos JavaScript del frontend]
  └── [documentación adicional]
  ```

  > La estructura completa debe mantenerse sincronizada con las carpetas y archivos existentes en el repositorio. La aplicación móvil se contempla como un componente relacionado que consumirá el API REST compartido.

## 🔮 5. Estado Actual y Futuro del Proyecto

- **Sprint 1 (En curso):**
  - Backend Express disponible.
  - Servidor configurado para ejecutarse en el puerto `4000`.
  - Conexión con MongoDB Atlas establecida.
  - Endpoint `GET /api/events` funcional para consultar eventos.
  - Endpoint `POST /api/events` funcional para registrar eventos.
  - Proyecto móvil con Expo pendiente de integración.
  - Pantallas de listado y detalle de eventos pendientes de implementación.
  - Manejo de errores, estados de carga y configuración por entorno pendientes de consolidación.

- **Roadmap / Siguientes Sprints:**
  - Crear e integrar la aplicación móvil con React Native y Expo.
  - Implementar la pantalla de listado de eventos.
  - Implementar la pantalla de detalle de evento.
  - Crear la pantalla para registrar eventos.
  - Centralizar la URL del API en `src/config/api.js`.
  - Crear servicios de consumo del API para las operaciones de eventos.
  - Incorporar hooks para administrar el estado y la lógica de eventos.
  - Añadir manejo de errores y estados de carga.
  - Desplegar el backend en Railway o Render.
  - Configurar una URL pública estable para producción.
  - Generar el APK mediante `eas build --platform android`.
  - Utilizar `eas update` para actualizaciones posteriores de la aplicación.
  - Incorporar funcionalidades de boletaje digital, validación de accesos, control de aforo y reportes conforme avance la validación con organizadores y municipios.
  - Evaluar la integración de pagos en línea y puntos de venta con efectivo validado.

## 🤝 Créditos y Contribución

Tickets es un proyecto integrador desarrollado por estudiantes de Ingeniería en Tecnologías de la Información y Comunicaciones del TECNM, plantel ITSOEH, dentro de la materia de Negocios Electrónicos.

El equipo está integrado por:

- Daniel Aldana López.
- Diego Antonio Badillo Morales.
- Ricardo López Cruz.
- Gerardo Daniel Olivares Álvarez.

El proyecto busca vincular las capacidades académicas y técnicas del equipo con las necesidades de municipios, comités de feria, asociaciones de charros y otros organizadores de eventos del Valle del Mezquital.

Las contribuciones deben respetar las siguientes prácticas:

- Mantener separadas las responsabilidades del frontend, backend y base de datos.
- Consumir MongoDB únicamente desde el backend.
- Evitar incluir credenciales o cadenas de conexión en el código fuente.
- Documentar nuevas rutas, variables de entorno y componentes.
- Validar los cambios antes de integrarlos al flujo principal.
- Utilizar mensajes de commit claros y relacionados con el cambio realizado.

---
