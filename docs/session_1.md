# session_1.md — Plan de Implementación: `evento.html` (Checkout y Reserva de Boletos)

> **Rama:** `Daniel` | **Entorno:** Render (https://tick-0fpg.onrender.com)  
> **Regla de oro:** No se mueve ni una sola línea de código sin aprobación previa del usuario.  
> **Versión:** 3.0 — Especificación Integral y División en Fases de Implementación.

---

## 1. Objetivo de la Sesión

Al hacer clic en **"Comprar"** en cualquier tarjeta de evento de `index.html`, el usuario es redirigido a `evento.html?id=<id>`, una página de compra/reserva completa y profesional que incluye:
1. **Temporizador de 10 minutos** con persistencia en `sessionStorage` y expulsión controlada al expirar.
2. **Columna Izquierda fija (Sticky):** Afiche del evento, representación esquemática del **Escenario / Venue** y previsualización de boleto digital.
3. **Columna Derecha interactiva:** 
   - Formulario de comprador y titular del boleto (con validación y confirmación de correo).
   - Selector de cantidad de boletos con cálculo en tiempo real ($100 MXN base + 10% de cargo por servicio).
   - Normativa operativa, puntualidad y reglas de convivencia del recinto.
   - Acordeón de políticas de privacidad y términos y condiciones.
   - Previsualización de métodos de pago y botón de confirmación reactivo.
4. **Modal de confirmación:** Folio generado, resumen de reserva y boleto digital simulado.

### Restricciones Absolutas
- **Backend intacto:** No se alteran `routes/`, `models/`, `config/` ni `index.js`.
- **CSS global intacto:** No se altera `css/custom.css`. Todos los estilos de la nueva página usan el prefijo de clase e ID `ev-` y se definen dentro de un bloque `<style>` propio en `evento.html`.
- **Sin dependencias nuevas:** Solo Bootstrap 5.3.3 y Bootstrap Icons ya presentes en el proyecto.
- **Git seguro:** No se ejecutan `commit`, `push` ni cambio de ramas sin orden directa.

---

## 2. Mapa de Archivos Involucrados

| Archivo | Tipo | Acción | Propósito |
|---|---|---|---|
| `evento.html` | Nuevo | Crear | Estructura HTML completa, componentes visuales y estilos encapsulados (`ev-`). |
| `evento.js` | Nuevo | Crear | Toda la lógica frontend (temporizador, API fetch, validación, reactividad de precios y modal). |
| `main.js` | Existente | Modificar (+6 líneas) | Añadir `addEventListener('click')` en el botón "Comprar" para redirigir a `evento.html?id=...`. |

---

## 3. Diff Propuesto para Archivo Existente (`main.js`)

**Ubicación:** Dentro de la función constructora `createEventCard()`, tras asignar atributos del botón `buyButton`:

```diff
--- main.js (alrededor de línea 188)
+++ main.js
   buyButton.setAttribute('aria-label', `Comprar boleto para ${eventName}`);

+  // Redirección al checkout pasando el ID de evento en la URL
+  buyButton.addEventListener('click', () => {
+    const eventId = eventData?._id;
+    if (eventId) {
+      window.location.href = `evento.html?id=${encodeURIComponent(eventId)}`;
+    }
+  });

   const buyIcon = document.createElement('i');
```
*Impacto:* 0 líneas eliminadas, 6 añadidas. Aislado y seguro.  
*(Se aplicará únicamente tras aprobación expresa).*

---

## 4. Arquitectura y Experiencia de Usuario (Wireframe)

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│  NAVBAR (Identidad Smart Ticket / Entrada, links hacia index.html)               │
└──────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│  BARRA TEMPORIZADOR STICKY (#ev-timer-bar)                                       │
│  ⏱️ Tu reserva expira en: [ 09:42 ]  ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬░░░ (Progreso)   │
└──────────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────┬─────────────────────────────────────────┐
│   COLUMNA IZQUIERDA (Sticky, col-lg-5) │   COLUMNA DERECHA (Scroll, col-lg-7)    │
│                                        │                                         │
│  ┌──────────────────────────────────┐  │  ── 1. DATOS DEL COMPRADOR ─────────── │
│  │  Imagen / Poster del Evento      │  │  Nombre completo              [input]   │
│  │  Badge de Categoría              │  │  Correo electrónico           [input]   │
│  └──────────────────────────────────┘  │  Confirmar correo             [input]   │
│  Título del Evento                     │  Teléfono de contacto         [input]   │
│  📅 Fecha y hora · 📍 Recinto / Ciudad │                                         │
│                                        │  ¿Para quién es el boleto?              │
│  ┌──────────────────────────────────┐  │  (•) Para mí    ( ) Para otra persona   │
│  │  CROQUIS DEL ESCENARIO           │  │  [Si es para otra persona]:             │
│  │  ╔════════════════════════════╗  │  │  Nombre del titular/asistente [input]   │
│  │  ║      [ ESCENARIO ]         ║  │  │                                         │
│  │  ╚════════════════════════════╝  │  │  ── 2. SELECCIÓN DE BOLETOS ─────────── │
│  │  ┌────────────────────────────┐  │  │  Cantidad:  [ - ]  [ 1 ]  [ + ]         │
│  │  │   ZONA GENERAL / PISTA     │  │  │                                         │
│  │  │   ● Tu lugar asignado      │  │  │  ── 3. RESUMEN DE COSTOS ────────────── │
│  │  └────────────────────────────┘  │  │  Boleto General:       $ 100.00 MXN     │
│  └──────────────────────────────────┘  │  Cantidad seleccionada:        × 1      │
│                                        │  Subtotal boletos:     $ 100.00 MXN     │
│  ┌──────────────────────────────────┐  │  Cargo por servicio (10%): $ 10.00 MXN  │
│  │  PREVIEW DE BOLETO DIGITAL       │  │  ─────────────────────────────────────  │
│  │  🎫 Ticket #TK-PREVIEW           │  │  TOTAL A PAGAR:        $ 110.00 MXN     │
│  │  Código QR decorativo            │  │                                         │
│  └──────────────────────────────────┘  │  ── 4. DETALLES Y NORMAS DEL EVENTO ── │
│                                        │  ⏰ Apertura de puertas: 45 min antes   │
│                                        │  🎫 Acceso digital con QR (sin imprimir)│
│                                        │  🚫 Alimentos externos no permitidos    │
│                                        │  🤝 Convivencia y respeto mutuo         │
│                                        │                                         │
│                                        │  ── 5. POLÍTICAS Y TÉRMINOS ─────────── │
│                                        │  ▼ Política de Privacidad (Acordeón)    │
│                                        │  ▼ Términos de Servicio y Cancelaciones │
│                                        │  [ ] Acepto los términos y políticas    │
│                                        │                                         │
│                                        │  ── 6. PAGO Y CONFIRMACIÓN ──────────── │
│                                        │  💳 Métodos aceptados: Visa/MC/SPEI/OXXO│
│                                        │  [  CONFIRMAR RESERVA ($110.00 MXN)  ]  │
└────────────────────────────────────────┴─────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────────┐
│  FOOTER (Estándar del sitio, enlaces de navegación, copyright)                   │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Especificaciones Detalladas por Módulo

### 5.1 Motor del Temporizador (10 minutos)
- **Duración:** 600 segundos exactos.
- **Persistencia (`sessionStorage`):**
  - Al cargar la página, se revisa `sessionStorage.getItem('tick_reservation_expires')`.
  - Si no existe, se calcula `Date.now() + 600000` y se almacena.
  - Si ya existe, se calcula el remanente contra la hora actual.
  - Si el usuario recarga la página, el tiempo continúa corriendo sin reiniciarse.
- **Estados cromáticos:**
  - `10:00 - 03:00` (Fase Normal): Fondo con gradiente oscuro y barra teal, tiempo en blanco.
  - `02:59 - 01:00` (Fase Advertencia): Barra ámbar (`#f59e0b`), texto de alerta.
  - `00:59 - 00:01` (Fase Crítica): Barra roja (`#ef4444`), texto parpadeante con animación pulsante.
- **Al llegar a 00:00 (Expiración):**
  1. Se bloquea cualquier interacción en la página.
  2. Se limpia el `sessionStorage`.
  3. Se despliega modal de expiración:  
     *"⏱️ Tu tiempo de reserva ha finalizado. Tus boletos temporales han sido liberados."*
  4. Redirección automática con `window.location.replace('index.html')`.

---

### 5.2 Columna Izquierda: Escenario y Presentación Visual
- **Comportamiento en Desktop (`col-lg-5`):** `position: sticky; top: 80px;` para que acompañe el desplazamiento del formulario.
- **Comportamiento en Móvil:** Se apila encima del formulario de forma limpia y condensada.
- **Componentes:**
  1. **Tarjeta de Información del Evento:**
     - Portada/imagen dinámica extraída de la BD (con placeholder de respaldo si falla).
     - Badge de categoría con gradiente (`Concierto`, `Teatro`, etc.).
     - Nombre del evento en tipografía display.
     - Fecha formateada en español mexicano (`es-MX`) y hora local.
     - Ubicación física / Recinto.
  2. **Croquis Visual del Escenario (`#ev-stage-map`):**
     - Recuadro estilizado que simula el plano del auditorio:
       - **Escenario (Stage):** Bloque curvo iluminado con degradado y focos.
       - **Separador de foso de escenario.**
       - **Zona General / Pista:** Área activa con indicador de *"Tu ubicación asignada"*.
  3. **Ticket Preview:**
     - Simulación de boleto físico con muescas perforadas y código QR representativo (`bi-qr-code`).

---

### 5.3 Columna Derecha: Formulario y Cálculos

#### 1. Formulario del Comprador
- `ev-nombre`: Nombre y apellidos completos (mínimo 3 caracteres, obligatorio).
- `ev-correo`: Correo electrónico con validación de sintaxis (obligatorio).
- `ev-correo-confirm`: Confirmación de correo (debe coincidir exactamente con `ev-correo`).
- `ev-telefono`: Teléfono celular (10 dígitos numéricos, obligatorio para alertas).
- Selector de Asistente:
  - Radio `ev-para-mi` (seleccionado por defecto).
  - Radio `ev-para-otro` (si se marca, muestra con transición suave el campo `ev-asistente-nombre`).

#### 2. Selección de Cantidad y Cálculos
- Control numérico de botones `[-]` y `[+]` con input central (rango 1 a 10 boletos).
- **Tarifa Base:** $100.00 MXN por boleto (fijo para esta versión).
- **Cargo por Servicio:** 10% del subtotal de boletos.
- **Fórmulas:**
  - Subtotal = Cantidad × 100
  - Servicio = Subtotal × 0.10
  - Total = Subtotal + Servicio
- Actualización inmediata en pantalla sin recargar.

#### 3. Normativa Operativa del Recinto
Tarjetas informativas compactas con iconos de Bootstrap:
- ⏰ **Llegada:** Apertura de accesos 45 minutos antes para ingreso ágil.
- 📱 **Acceso Digital:** Código QR válido en pantalla de teléfono móvil (no imprimir).
- 🚫 **Restricciones:** Prohibido ingresar bebidas, alimentos y objetos punzocortantes.
- 🤝 **Convivencia:** Cero tolerancia a conductas hostiles; respeto total a asistentes y staff.
- 🪪 **Identificación:** Presentar INE/Identificación oficial al ingresar si se solicita.

#### 4. Acordeón de Políticas y Aceptación
- **Política de Privacidad:** Resguardo estricto de datos conforme a la legislación vigente.
- **Términos y Cancelaciones:** Condiciones de reprogramación y asignación de lugares.
- Checkbox `ev-check-terminos`: Obligatorio para proceder.

#### 5. Pasarela Visual y Confirmación
- Muestra de sellos de confianza (Visa, Mastercard, American Express, Mercado Pago, SPEI/OXXO).
- Botón `#ev-btn-confirmar`: `"Confirmar Reserva ($110.00 MXN)"`.
  - Se mantiene deshabilitado (`disabled`) con estado visual tenue hasta que:
    1. El formulario completo sea válido.
    2. Los correos coincidan.
    3. El checkbox de términos esté marcado.
    4. El temporizador esté activo (>00:00).

---

### 5.4 Modal de Confirmación y Emisión Simulada (`#evModalConfirm`)
- **Cabecera:** Icono festivo de éxito + *"¡Lugar Reservado con Éxito!"*.
- **Folio Único:** Generación de folio visual aleatorio (ejemplo: `#TK-84912`).
- **Resumen Completo:**
  - Nombre del evento, fecha y recinto.
  - Nombre del comprador y nombre del asistente (si aplica).
  - Correo de entrega.
  - Desglose de boletos y total pagado.
- **QR de Acceso:** QR de alta visibilidad simulando el pase de entrada.
- **Mensaje Informativo:** *"Esta es una reserva de prueba simulada. Próximamente se integrará la pasarela de cobro en línea."*
- **Botones de Acción:**
  - `Volver a la cartelera` → Redirige a `index.html`.
  - `Imprimir / Guardar comprobante` → Llama a `window.print()` estilizado.

---

## 6. Plan de Implementación Dividido en Fases

Para garantizar un avance seguro, sin romper nada y con revisiones intermedias, el desarrollo se divide en **5 fases ordenadas**:

```
FASE 1: Aprobación del Plan y Registro del Diff
  └── Confirmar estructura y autorizar inicio de la Fase 2.

FASE 2: Maquetación Base de evento.html
  ├── Navbar estándar (patrón Cuenta.html).
  ├── Barra superior de temporizador (#ev-timer-bar).
  ├── Contenedor general en dos columnas (col-lg-5 y col-lg-7).
  ├── Footer del sitio (sin Leaflet ni WhatsApp flotante).
  └── Encapsulado de estilos CSS (<style> con prefijo ev-).

FASE 3: Columna Izquierda (Escenario, Afiche y Ticket Preview) [COMPLETADA]
  ├── Sección de afiche con badges y metadatos del evento.
  ├── Componente gráfico del Escenario / Venue (Stage Map).
  └── Tarjeta física de ticket digital con QR.

FASE 4: Columna Derecha (Formulario, Cálculos, Reglas y Acordeón) [COMPLETADA]
  ├── Formulario con validación visual y confirmación de correo.
  ├── Selector de boletos con desglose de precios (10% servicio).
  ├── Bloques informativos de normas y convivencia.
  ├── Acordeón colapsable de políticas y términos.
  └── Bloque de métodos de pago y botón de confirmación reactivo.

FASE 5: Lógica en evento.js, Modal y Conexión Final [COMPLETADA] [COMPLETADA]
  ├── Lectura de ?id= y consulta a /api/events.
  ├── Motor del temporizador con sessionStorage y expulsión por expiración.
  ├── Validaciones en tiempo real y cálculo dinámico de totales.
  ├── Modal de confirmación con folio generado y QR.
  └── Aplicación del diff en main.js y verificación integral en navegador.
```

---

## 7. Nomenclatura Estricta de Selectores (`ev-`)

| Selector | Elemento |
|---|---|
| `#ev-timer-bar` | Contenedor sticky del temporizador |
| `#ev-timer-clock` | Reloj con números regresivos (`MM:SS`) |
| `#ev-timer-progress` | Barra de progreso porcentual |
| `#ev-hero-img` | Imagen principal del evento |
| `#ev-event-title` | Título del evento |
| `#ev-event-meta` | Fecha, hora y ubicación |
| `#ev-stage-container` | Contenedor del croquis del escenario |
| `#ev-ticket-preview` | Previsualización de boleto físico |
| `#ev-form-checkout` | Formulario de compra |
| `#ev-input-nombre` | Nombre completo del comprador |
| `#ev-input-email` | Correo electrónico |
| `#ev-input-email-confirm` | Confirmación de correo electrónico |
| `#ev-input-tel` | Teléfono a 10 dígitos |
| `#ev-radio-me` | Opción "Es para mí" |
| `#ev-radio-other` | Opción "Es para otra persona" |
| `#ev-asistente-box` | Contenedor del nombre del asistente |
| `#ev-input-asistente` | Nombre del asistente |
| `#ev-qty-minus` | Botón restar boletos |
| `#ev-qty-plus` | Botón sumar boletos |
| `#ev-qty-value` | Input/span de cantidad actual |
| `#ev-price-ticket` | Precio unitario ($100.00 MXN) |
| `#ev-price-subtotal` | Subtotal boletos |
| `#ev-price-fee` | Cargo por servicio (10%) |
| `#ev-price-total` | Total definitivo |
| `#ev-terms-check` | Checkbox de términos |
| `#ev-btn-confirm` | Botón de confirmar reserva |
| `#ev-modal-confirm` | Modal de confirmación emitida |
| `#ev-modal-expired` | Modal / overlay de reserva expirada |

---

## 8. Checklist de Validación y Entrega

- [x] Plan de arquitectura v3.0 documentado en `docs/session_1.md`.
- [x] Especificación de temporizador de 10 min con `sessionStorage`.
- [x] Especificación del croquis de escenario y columna izquierda sticky.
- [x] Especificación de formulario con confirmación de correo y desglose del 10%.
- [x] Especificación de reglas de convivencia y políticas.
- [x] Nomenclatura estricta con prefijo `ev-`.
- [x] **Aprobación de la Fase 1 para iniciar la creación de archivos.**
- [x] Creación de `evento.html` (Fases 2, 3 y 4 completadas).
- [x] Creación de `evento.js` (Fase 5 completada).
- [x] Aplicación del diff en `main.js` (Fase 5 completada).
- [x] Rediseño y optimización estética (eliminación de espacios en blanco y unificación del panel).
- [x] Integración de la imagen oficial `ESCENARIO.jpg`.
- [x] Pruebas y verificación de flujo completadas.

---

## 9. Resumen de Entrega y Preparación para Fusión (Merge)

- **Rama de trabajo:** `Daniel`
- **Archivos entregados:**
  1. `evento.html`: Página completa de checkout y reserva temporal.
  2. `evento.js`: Lógica de temporizador, cálculo de costos al 10%, validación y emisión de boletos simulados.
  3. `assets/ESCENARIO.jpg` y `css/ESCENARIO.jpg`: Imagen oficial del croquis de zonas.
  4. `main.js`: Conexión de 8 líneas agregadas al botón "Comprar" con redirect hacia `evento.html?id=...`.
  5. `docs/session_1.md`: Memoria técnica de la sesión.
- **Riesgos para Merge:** Ninguno. El backend, base de datos y CSS globales permanecieron 100% intactos. Listo para Pull Request o merge a `main` cuando el equipo lo decida.







