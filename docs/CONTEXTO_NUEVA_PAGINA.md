# CONTEXTO_NUEVA_PAGINA.md
> Documento de referencia para agregar una página nueva al proyecto **tick / SmarTickets**  
> Generado: 2026-10-07 | Rama: `Daniel`

---

## 1. Resumen del proyecto

**SmarTickets** (nombre visible) / **tick** (nombre técnico del repositorio) es una plataforma digital de boletaje orientada a eventos culturales, institucionales y comunitarios del **Valle del Mezquital, Hidalgo**. Permite a compradores descubrir y adquirir boletos, y a organizadores publicar y administrar sus eventos.

- Tipo de proyecto: aplicación web + API REST (backend en el mismo repo) + app móvil futura.
- Estado actual: Sprint 1 funcional — login/registro, catálogo de eventos, panel de usuario (dashboard).
- El nombre visible en la UI es siempre **"SmarTickets"**; el repo y los archivos internos usan "tick".
- Equipo: 4 estudiantes de ITSOEH (materia Negocios Electrónicos).

---

## 2. Stack y cómo se ejecuta

### Frontend (web)
| Tecnología | Versión / fuente | Rol |
|---|---|---|
| HTML5 | estático | Estructura de páginas |
| CSS propio | `css/custom.css` | Todo el sistema visual |
| Bootstrap 5 | 5.3.3 (CDN) | Grid, utilidades, componentes base |
| Bootstrap Icons | 1.11.3 (CDN) | Iconografía |
| Google Fonts | CDN | Tipografías Righteous + Nunito |
| Leaflet | 1.9.4 (CDN) | Mapa interactivo en el footer |
| EmailJS | @4 (CDN) | Formulario de contacto (index.html) |
| JavaScript | Vanilla ES2020+ | Sin framework, sin bundler |

### Backend
| Tecnología | Versión / fuente | Rol |
|---|---|---|
| Node.js | >=18 | Runtime |
| Express | ^4.19.2 | Servidor HTTP + serve de archivos estáticos |
| Mongoose | ^8.5.0 | ODM para MongoDB Atlas |
| dotenv | ^16.4.5 | Variables de entorno |
| cors | ^2.8.5 | Política CORS |
| express-rate-limit | ^8.7.0 | Límite de intentos en endpoints de auth |
| nodemailer | ^10.0.10 | Envío de códigos de verificación por correo |

### Cómo se ejecuta localmente

```bash
npm start          # node index.js
npm run dev        # node --watch index.js
# Puerto: process.env.PORT || 3000
```

> Express sirve los archivos estáticos desde la raíz del proyecto  
> `app.use(express.static(path.join(__dirname)))`, por lo que todos los HTML/CSS/JS del frontend se acceden por URL relativa cuando el servidor corre.

---

## 3. Mapa de archivos

```
tick/
├── index.html            ← Página principal (una sola página con anclas)
├── main.js               ← Lógica de index.html: carga eventos, filtros, modal crear evento, EmailJS
├── Cuenta.html           ← Login / Registro / Verificación de correo
├── Cuenta.js             ← Lógica completa de auth (login, registro, código de verificación)
├── dashboard.html        ← Panel privado del usuario autenticado
├── dashboard.js          ← Lógica del dashboard: guarda de sesión, carga eventos, logout
│
├── css/
│   ├── custom.css        ← ÚNICO archivo CSS propio. Sistema de diseño completo.
│   └── analisis_web_entrada.md  ← Documento técnico sobre auth (referencia, no afecta build)
│
├── assets/
│   └── slider/
│       ├── slider1.png   ← Slide 1 (Música)
│       ├── Slider2.png   ← Slide 2 (Deportes) — "S" mayúscula en el nombre
│       ├── slider3.png   ← Slide 3 (Teatro y comedia)
│       ├── slider4.png   ← Slide 4 (Festivales)
│       └── slider5.png   ← Slide 5 (Y mucho más)
│
├── ruta.geojson          ← Traza GeoJSON para el mini-mapa del footer
│
├── index.js              ← Entry point del backend (Express, conecta DB, rutas, estáticos)
├── routes/
│   └── web.js            ← Rutas API: /api/events, /api/users/register, login, verificar, seed
├── config/
│   ├── db.js             ← Conexión a MongoDB Atlas con Mongoose
│   └── mailer.js         ← Config nodemailer para envío de códigos (BREVO SMTP)
├── models/
│   ├── Event.js          ← Schema: nombre, categoría, fechaHora, ubicación, descripción, precio, imagen
│   ├── User.js           ← Schema: nombre, correo, password (scrypt), verificado, codigoVerificacion
│   └── Contact.js        ← Schema Mongoose (existe pero no tiene ruta activa en web.js)
│
├── docs/
│   └── CONTEXTO_NUEVA_PAGINA.md  ← este archivo
│
├── package.json          ← Nombre: "ticketmaster-backend", scripts: start / dev
├── package-lock.json
├── env.example
├── .gitignore
├── README.md
├── ARQUITECTURA.md
└── QUIENES_SOMOS.MD
```

---

## 4. Convenciones de diseño

### 4.1 Paleta de colores (variables CSS en `:root`)

| Variable | Valor | Uso |
|---|---|---|
| `--ink` | `#000000` | Negro: footer, sección organizador, botones oscuros (`btn-stage`) |
| `--ink-dark` | `#464545` | Gris oscuro: hover de elementos negros |
| `--ink-soft` | `#A6A7A2` | Gris medio: texto secundario sobre fondo claro |
| `--paper` | `#DFDEDC` | Gris muy claro: fondo dominante |
| `--paper-dim` | `rgba(0,0,0,0.12)` | Borde/perforación sutil sobre fondo claro |
| `--stamp-red` | `#00ACAC` | **Teal — único acento**: CTAs, precios, badges, iconos |
| `--stamp-red-dark` | `#464545` | Hover del teal: se oscurece a gris carbón |
| `--stage-teal` | `#00ACAC` | Alias de `--stamp-red` (mismo valor) |

> **Nota de naming:** `--stamp-red` tiene valor **teal** (`#00ACAC`). Es intencional. No cambiar.

### 4.2 Tipografías

| Variable | Familia | Uso |
|---|---|---|
| `--font-display` | `'Righteous', 'Arial Narrow', sans-serif` | H1, H2, H3, `.brand-logo`, `.step-number`, precios |
| `--font-body` | `'Nunito', -apple-system, sans-serif` | Todo el resto |

### 4.3 Componentes reutilizables documentados en `custom.css`

| Componente | Clase(s) principal(es) | Descripción |
|---|---|---|
| Fondo papel | `.bg-paper` | Fondo `--paper` gris claro |
| Fondo tinta | `.bg-ink` | Fondo `--ink` negro |
| Sección genérica | `.section` | `padding: 5rem 0` |
| Título de sección | `.section-title` | `clamp(2.25rem, 4vw, 3rem)`, font-display |
| Lead de sección | `.section-lead` | Texto secundario de sección |
| Botón CTA teal | `.btn-stamp` | Fondo teal, texto blanco |
| Botón outline teal | `.btn-outline-stamp` | Borde teal, fondo transparente |
| Botón negro | `.btn-stage` | Fondo negro, texto blanco |
| Tarjeta de evento | `.ticket-card` | "Talón de boleto" con perforación dashed |
| Perforación de boleto | `.ticket-card__perforation` | Línea dashed + pseudo-círculos laterales |
| Badge de categoría | `.ticket-card__badge` | Etiqueta teal sobre la imagen |
| Separador rasgado | `.tear-divider` | `clip-path` dentado entre secciones |
| Tarjeta de paso | `.step-card` | Card de "Cómo funciona" con número circular |
| Mapa footer | `.footer-map`, `.footer-map__canvas` | Leaflet embebido en el footer |
| Botón flotante WA | `.whatsapp-float` | Posición fija, bottom-right, verde `#25d366` |
| Icono de mapa | `.map-pin-icon` | DivIcon de Leaflet con Bootstrap Icons |
| Lista de valores | `.value-list`, `.value-icon` | Items con icono circular y texto |
| Buscador | `.search-bar` | Input group con icono, campo texto, select y botón |
| Avatar de usuario | `.user-avatar` | Círculo teal con inicial del nombre (dashboard) |
| Skeleton loader | `.skeleton`, `.skeleton-card` | Animación shimmer para carga de eventos |

### 4.4 Separadores `tear-divider`

Dos variantes:
- `.tear-divider--to-paper` → el corte expone `--paper`
- `.tear-divider--to-ink` → el corte expone `--ink`

Patrón en `index.html`: `bg-paper` → `tear-to-ink` → `bg-ink` → `tear-to-paper` → `bg-paper` ...

---

## 5. Convenciones de código

### 5.1 HTML
- `lang="es"` en `<html>`
- `<title>` en formato: `SmarTickets — [Descripción]`
- `<meta name="description">` presente en todas las páginas
- IDs usados en JS en **camelCase inglés**: `eventsGrid`, `searchInput`, `heroUserName`
- Clases CSS en **kebab-case**: `ticket-card__img-wrap`, `brand-logo`
- Metodología BEM ligera para tarjetas: `ticket-card`, `ticket-card__body`, `ticket-card__footer`
- Comentarios de sección: `<!-- ============ NAVBAR ============ -->`
- Estructura de `<head>`: CDNs → Google Fonts → `css/custom.css` → scripts al final del `<body>`

### 5.2 CSS
- **Un solo archivo propio**: `css/custom.css`. No hay otro CSS de producción.
- Sin `!important` salvo en `.whatsapp-float`
- Media query responsive: `@media (max-width: 991.98px)` (breakpoint lg de Bootstrap)
- `@media (prefers-reduced-motion)` implementado
- Hover de tarjetas: `transform: translateY(-4px); box-shadow: ...` (0.15s ease)

### 5.3 JavaScript
- **Patrón universal**: IIFE `(() => { 'use strict'; ... })()`
- Sin frameworks, sin módulos ES, sin bundler
- Elementos DOM cacheados en un objeto `refs = { ... }` al inicio
- Estado de la página en un objeto `state = { ... }`
- `async/await` para operaciones asíncronas; `try/catch` en todos los `fetch`
- Inicialización en `DOMContentLoaded`
- Funciones y variables en inglés: `loadEvents`, `applyFilters`, `formatDate`
- Keys de localStorage con prefijo `entrada_`: `entrada_token`, `entrada_nombre`, `entrada_correo`, `entrada_id`
- Log de errores: `console.error('[NombreArchivo] Mensaje:', error)`

### 5.4 Patrones de navegación en JS
- `window.location.replace('...')` para redirecciones sin historial (logout, guard de auth)
- `window.location.href = '...'` para redirecciones normales (tras login exitoso)
- Guard de autenticación: comprobar `localStorage.getItem('entrada_token')` al inicio del script

---

## 6. Navegación y estructura de páginas actuales

```
index.html (página principal)
  ├── Sección #inicio          → hero carousel con 5 slides
  ├── Sección #comprador       → buscador + filtro + grid de eventos (dinámico desde API)
  ├── Sección #organizador     → propuesta de valor + botón modal crear evento
  ├── Sección #como-funciona   → 3 pasos explicativos
  ├── Sección #quienes-somos   → misión y visión
  ├── Sección #contacto        → formulario EmailJS
  └── Footer #contacto         → datos + Leaflet map + redes sociales
      ↓ [modal Bootstrap]
      #modalCrearEvento → POST /api/events

Cuenta.html (auth)
  ├── Tab: Iniciar sesión   → POST /api/users/login → dashboard.html
  └── Tab: Crear cuenta     → POST /api/users/register → verifyForm → login tab

dashboard.html (privado — requiere entrada_token en localStorage)
  ├── Hero de bienvenida con nombre del usuario
  ├── Stats bar (total eventos, próximos 30 días, categorías)
  ├── Grid de eventos (GET /api/events)
  ├── Sección "Cómo funciona"
  └── Footer idéntico al de index.html (con Leaflet)
```

### Tabla de enlaces entre páginas

| Origen | Destino | Mecanismo |
|---|---|---|
| `index.html` navbar | `Cuenta.html` | `<a href="Cuenta.html">` (botón "Acceder") |
| `Cuenta.html` login éxito | `dashboard.html` | `window.location.href = 'dashboard.html'` |
| `dashboard.html` logout | `index.html` | `window.location.href = 'index.html'` |
| `Cuenta.html` navbar | `index.html#sección` | `<a href="index.html#inicio">` |
| `dashboard.js` guard | `login.html` | `window.location.replace('login.html')` ← **BUG: debería ser `Cuenta.html`** |

---

## 7. Zonas sensibles / riesgos de romper algo

### 🔴 Alto riesgo

1. **`css/custom.css` es el único CSS propio del proyecto.** Modificarlo afecta las tres páginas. La nueva página NO debe modificar este archivo; sus estilos propios van en un `<style>` interno o en un CSS con prefijo propio.

2. **ID `footerMap` está en `index.html` Y en `dashboard.html`.** Si la nueva página también lo incluye y carga Leaflet, puede haber conflicto. Usar un ID diferente si se necesita un mapa.

3. **ID `navMenu` en `index.html` y `Cuenta.html`; `dashNavMenu` en `dashboard.html`.** La nueva página debe usar su propio ID para el menú colapsable.

4. **ID `contacto` duplicado en `index.html`** (aparece en el `<section>` de contacto y en el `<footer>`). Es un bug existente; no replicarlo.

5. **LocalStorage keys exactas**: `entrada_token`, `entrada_nombre`, `entrada_correo`, `entrada_id`. Usar exactamente esas cadenas.

### 🟡 Riesgo medio

6. **EmailJS**: solo se inicializa en `index.html`. No cargar el SDK en páginas que no lo necesiten.

7. **Modal `modalCrearEvento`**: su ID está hardcodeado en `main.js`. No reusar ese ID en otra página.

8. **Ruta `/api/events`**: es relativa y requiere el backend corriendo. Si la nueva página consume eventos, debe contemplar el mismo fallback de error.

9. **Nombres de clases genéricos**: evitar clases sin prefijo que puedan colisionar con Bootstrap (`.card`, `.header`, `.nav`) o con las clases propias del CSS (`.section`, `.step-card`).

10. **Bug guard en `dashboard.js`**: redirige a `'login.html'` (inexistente). No introducir lógica que dependa de ese archivo.

### 🟢 Bajo riesgo (informativo)

11. **`ruta.geojson`** se carga con `fetch('ruta.geojson')` (ruta relativa). Si la nueva página está en una subcarpeta, el fetch fallará.

12. **`css/analisis_web_entrada.md`** está en la carpeta `css/` pero es solo documentación; no afecta el build.

---

## 8. Dudas / No determinado

1. **`models/Contact.js`**: existe el modelo Mongoose pero no hay ninguna ruta en `routes/web.js` que lo use. ¿Funcionalidad futura o descartada?

2. **`login.html`**: `dashboard.js` redirige a `'login.html'` en el guard de sesión, pero ese archivo no existe. ¿Se creará `login.html` como alias/redirección, o se corregirá el guard a `'Cuenta.html'`?

3. **Puerto del servidor**: `README.md` dice `4000`, pero `index.js` usa `process.env.PORT || 3000`. ¿El README está desactualizado?

4. **BREVO en `config/mailer.js`**: el enunciado menciona "no tocar la integración de BREVO". Se confirma que `mailer.js` usa nodemailer (probablemente con SMTP de BREVO), pero no se leyó el contenido completo del archivo ni las variables del `.env.example`.

5. **Autenticación stateless**: el token generado en login (`crypto.randomBytes(32)`) no se valida del lado del servidor en ninguna ruta. El acceso al dashboard solo verifica que `localStorage.getItem('entrada_token')` sea truthy. Esto es intencional para el sprint actual.

6. **Nombre y propósito de la nueva página**: pendiente de definir (ver Sección 9).

---

## 9. Objetivo de hoy: nueva página

> ⚠️ **Completar estas secciones antes de iniciar la implementación:**

| Campo | Valor |
|---|---|
| **Nombre del archivo** | `[COMPLETAR — ej. mis-boletos.html]` |
| **Propósito** | `[COMPLETAR — ej. Vista de boletos comprados por el usuario autenticado]` |
| **Secciones / elementos** | `[COMPLETAR — ej. navbar, header con datos del usuario, grid/tabla de boletos, estado del boleto, botón "Ver detalle"]` |
| **Cómo se accede** | `[COMPLETAR — ej. Enlace en el navbar del dashboard / botón "Mis boletos" en el hero del dashboard]` |

---

## 10. Reglas innegociables

1. **No romper nada**: todo lo existente debe seguir funcionando igual.
2. **Implementación solo a nivel front-end y de forma conceptual** (maqueta funcional con datos simulados).
3. **Cero APIs nuevas**; no tocar la integración de BREVO.
4. **Cero dependencias nuevas**: no ejecutar `npm install`, no modificar `package.json` ni `package-lock.json`, no agregar CDNs ni librerías externas.
5. **No modificar backend** (`config/`, `models/`, `routes/`, `index.js`, `env.example`, `.gitignore`).
6. **La página nueva usa archivos propios** (HTML, JS, CSS) con **prefijo propio en clases e IDs** para evitar choques.
7. **No modificar archivos existentes** salvo el mínimo para enlazar la página, y **solo con aprobación previa mostrando el diff**.
8. **Mantener el estilo visual del proyecto** y ser responsive.
9. **Se trabaja en la rama `Daniel`**. No cambiar de rama, no hacer commit, push ni merge.

---

## 11. Flujo de trabajo esperado de implementación

```
Paso 1  — El equipo completa la Sección 9 con los datos de la nueva página.
Paso 2  — Se presenta un wireframe en texto de las secciones y elementos.
Paso 3  — Se muestra el diff exacto del cambio en archivos existentes (solo el enlace de nav).
Paso 4  — El equipo aprueba el diff.
Paso 5  — Se crea el HTML de la nueva página:
           · Usar Cuenta.html o dashboard.html como plantilla de <head>.
           · Prefijo propio en TODOS los IDs y clases propias.
           · No modificar css/custom.css.
           · Incluir el footer estándar (sin Leaflet si no hace falta).
Paso 6  — Se crea el JS de la nueva página (si aplica):
           · IIFE con 'use strict'.
           · Leer localStorage con las claves estándar.
           · Datos simulados en un array local si la página requiere datos.
Paso 7  — Si se necesitan estilos propios, van en <style> dentro del HTML (NO en custom.css).
Paso 8  — Verificar la lista de aceptación (Sección 12) antes de dar por terminado.
```

---

## 12. Criterios de aceptación y lista de verificación

### La nueva página funciona correctamente si:
- [ ] Se ve bien en escritorio (>=992px) y móvil (<576px)
- [ ] Usa las variables CSS de `custom.css` sin modificar ese archivo
- [ ] El navbar muestra "SmarTickets" con `bi-ticket-perforated-fill` y enlaza de vuelta al inicio
- [ ] El footer aparece con los datos de contacto correctos
- [ ] Todos los IDs y clases propias tienen prefijo único
- [ ] No hay `console.error` ni `console.warn` en la consola del navegador
- [ ] No se alteró ningún archivo existente (salvo el enlace de navegación aprobado)

### Lo existente sigue funcionando si:
- [ ] `index.html` carga sin errores y el grid de eventos se llena desde la API
- [ ] El buscador y el filtro de categorías funcionan en `index.html`
- [ ] El modal "Publicar mi evento" se abre y puede enviarse
- [ ] El formulario de contacto (EmailJS) funciona en `index.html`
- [ ] El mapa Leaflet del footer aparece en `index.html` y `dashboard.html`
- [ ] `Cuenta.html` muestra las pestañas Login/Registro correctamente
- [ ] El flujo login → dashboard → logout → index funciona sin errores
- [ ] `dashboard.html` muestra nombre del usuario y lista de eventos
- [ ] El botón flotante de WhatsApp aparece donde corresponde
- [ ] No se modificó ningún archivo del backend (`routes/`, `models/`, `config/`, `index.js`)
- [ ] `package.json` y `package-lock.json` no tienen cambios

---

*Fin del documento — Versión 1.0 | Rama `Daniel` | 2026-10-07*
