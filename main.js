/* ============================================================================
 * assets/js/main.js
 * Lógica de la landing page "Entrada"
 *
 * Contiene:
 *   1. fetchAndRenderEvents()  -> trae los eventos del backend y pinta las cards
 *   2. handleEventFormSubmit() -> captura el submit del modal de organizadores
 *   3. Validación nativa de Bootstrap (clase 'was-validated')
 *   4. Envío del formulario por POST a /api/events, con alerta de éxito
 * ========================================================================== */

(() => {
  'use strict';

  // --------------------------------------------------------------------------
  // Constantes y referencias al DOM
  // --------------------------------------------------------------------------

  const API_EVENTS_URL = '/api/events';

  // Sección comprador
  const eventsGrid = document.getElementById('eventsGrid');
  const eventsStatus = document.getElementById('eventsStatus');
  const eventsEmpty = document.getElementById('eventsEmpty');
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');
  const searchBtn = document.getElementById('searchBtn');

  // Modal / formulario del organizador
  const eventForm = document.getElementById('formCrearEvento');
  const formAlert = document.getElementById('formAlert');
  const submitBtn = document.getElementById('btnPublicarEvento');
  const eventModalEl = document.getElementById('modalCrearEvento');

  // Formateadores reutilizables para moneda y fecha en español
  const currencyFormatter = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  });

  const dateFormatter = new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Guarda en memoria los eventos ya cargados, para poder filtrarlos
  // sin volver a pedirlos al servidor cada vez que el usuario busca.
  let cachedEvents = [];

  // ============================================================================
  // 1) FETCH + RENDER DINÁMICO DE EVENTOS
  // ============================================================================

  /**
   * Pide los eventos al backend (GET /api/events) y los pinta en el grid.
   * Muestra un spinner mientras carga y un mensaje si algo falla o si
   * no hay eventos que mostrar.
   */
  async function fetchAndRenderEvents() {
    toggleLoading(true);

    try {
      const response = await fetch(API_EVENTS_URL, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`El servidor respondió con estado ${response.status}`);
      }

      const events = await response.json();

      // Guardamos en caché para poder filtrar sin volver a pedir al servidor
      cachedEvents = Array.isArray(events) ? events : [];

      renderEventCards(cachedEvents);
    } catch (error) {
      // Si el fetch falla (servidor caído, ruta no disponible, sin red, etc.)
      // se lo informamos a la persona en vez de dejar la sección vacía sin explicación.
      console.error('Error al obtener los eventos:', error);
      cachedEvents = [];
      renderEventCards([]);
      eventsEmpty.querySelector('p').textContent =
        'No pudimos cargar los eventos en este momento. Intenta recargar la página.';
    } finally {
      toggleLoading(false);
    }
  }

  /**
   * Construye y muestra el HTML de una card por cada evento recibido.
   * @param {Array<Object>} events - lista de eventos a renderizar
   */
  function renderEventCards(events) {
    // Limpiamos el grid antes de volver a pintarlo
    eventsGrid.innerHTML = '';

    if (!events || events.length === 0) {
      eventsEmpty.classList.remove('d-none');
      return;
    }

    eventsEmpty.classList.add('d-none');

    // Generamos el HTML de todas las cards y lo insertamos de una sola vez
    // (más eficiente que hacer innerHTML += en cada iteración)
    const cardsHtml = events.map(buildEventCardHtml).join('');
    eventsGrid.innerHTML = cardsHtml;
  }

  /**
   * Devuelve el HTML de una card de evento individual (estilo talón de boleto).
   * @param {Object} event
   */
  function buildEventCardHtml(event) {
    const {
      nombre = 'Evento sin nombre',
      categoria = 'General',
      fechaHora,
      ubicacion = 'Ubicación por confirmar',
      precioBoleto = 0,
      cantidadBoletos = 0,
      imagen = '',
    } = event;

    const imagenSrc = imagen && imagen.trim() !== ''
      ? imagen
      : 'https://picsum.photos/seed/entrada-default/600/400';

    const fechaTexto = formatDate(fechaHora);
    const precioTexto = currencyFormatter.format(Number(precioBoleto) || 0);

    return `
      <div class="col">
        <article class="ticket-card">
          <div class="ticket-card__img-wrap">
            <img
              src="${imagenSrc}"
              alt="${escapeHtml(nombre)}"
              loading="lazy"
              onerror="this.src='https://picsum.photos/seed/entrada-fallback/600/400';"
            >
            <span class="ticket-card__badge">${escapeHtml(categoria)}</span>
          </div>

          <div class="ticket-card__perforation"></div>

          <div class="ticket-card__body">
            <p class="ticket-card__cat">${escapeHtml(categoria)}</p>
            <h3 class="ticket-card__title">${escapeHtml(nombre)}</h3>
            <p class="ticket-card__meta"><i class="bi bi-calendar-event"></i> ${fechaTexto}</p>
            <p class="ticket-card__meta"><i class="bi bi-geo-alt"></i> ${escapeHtml(ubicacion)}</p>

            <div class="ticket-card__footer">
              <div class="ticket-card__price">
                ${precioTexto}
                <br><small>${cantidadBoletos} boletos disp.</small>
              </div>
              <button class="btn btn-outline-stamp btn-sm" type="button">Ver boleto</button>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  /**
   * Filtra los eventos ya cargados por texto (nombre/ubicación) y categoría,
   * sin volver a llamar al backend.
   */
  function filterAndRenderEvents() {
    const query = (searchInput.value || '').trim().toLowerCase();
    const category = categoryFilter.value;

    const filtered = cachedEvents.filter((event) => {
      const matchesText =
        !query ||
        (event.nombre || '').toLowerCase().includes(query) ||
        (event.ubicacion || '').toLowerCase().includes(query);

      const matchesCategory = category === 'todas' || event.categoria === category;

      return matchesText && matchesCategory;
    });

    renderEventCards(filtered);
  }

  /** Muestra u oculta el spinner de carga de la sección comprador. */
  function toggleLoading(isLoading) {
    eventsStatus.classList.toggle('d-none', !isLoading);
    if (isLoading) {
      eventsGrid.innerHTML = '';
      eventsEmpty.classList.add('d-none');
    }
  }

  // ============================================================================
  // 2) y 3) SUBMIT DEL FORMULARIO + VALIDACIÓN NATIVA DE BOOTSTRAP
  // ============================================================================

  /**
   * Maneja el evento 'submit' del formulario "Publicar evento".
   * - Aplica la validación nativa del navegador + estilos de Bootstrap.
   * - Si es válido, arma el objeto del evento y lo envía por POST.
   */
  async function handleEventFormSubmit(e) {
    // Evita que el formulario recargue la página
    e.preventDefault();
    e.stopPropagation();

    // --- Validación con clases nativas de Bootstrap ---
    // form.checkValidity() usa las reglas HTML5 (required, type="number", min, etc.)
    // definidas en cada <input>. Si falla, agregamos 'was-validated' para que
    // Bootstrap muestre los mensajes .invalid-feedback de cada campo.
    if (!eventForm.checkValidity()) {
      eventForm.classList.add('was-validated');
      return; // detenemos el flujo: no se envía nada al backend
    }

    eventForm.classList.add('was-validated');
    hideFormAlert();

    // --- Captura de los datos ingresados ---
    const newEvent = buildEventPayloadFromForm(eventForm);

    setSubmitButtonLoading(true);

    try {
      await submitEventToBackend(newEvent);
    } finally {
      setSubmitButtonLoading(false);
    }
  }

  /**
   * Lee el formulario y arma el objeto con la misma forma que espera
   * el modelo Event del backend (nombre, categoria, fechaHora, etc.).
   */
  function buildEventPayloadFromForm(form) {
    const formData = new FormData(form);

    return {
      nombre: formData.get('nombre').trim(),
      categoria: formData.get('categoria'),
      fechaHora: formData.get('fechaHora'), // formato datetime-local (ISO parcial)
      ubicacion: formData.get('ubicacion').trim(),
      descripcion: formData.get('descripcion').trim(),
      precioBoleto: Number(formData.get('precioBoleto')),
      cantidadBoletos: Number(formData.get('cantidadBoletos')),
      imagen: (formData.get('imagen') || '').trim(),
    };
  }

  // ============================================================================
  // 4) ENVÍO POR POST AL BACKEND (con fallback a consola si el endpoint no existe)
  // ============================================================================

  /**
   * Envía el nuevo evento al backend mediante POST /api/events.
   * Si el endpoint todavía no está implementado (o falla la red),
   * el evento se "simula" en consola y se agrega igual a la vista
   * como previsualización local, para no bloquear al usuario.
   */
  async function submitEventToBackend(newEvent) {
    try {
      const response = await fetch(API_EVENTS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEvent),
      });

      if (!response.ok) {
        throw new Error(`El servidor respondió con estado ${response.status}`);
      }

      const savedEvent = await response.json();

      // Agregamos el evento recién creado al inicio de la lista y volvemos a pintar
      cachedEvents = [savedEvent, ...cachedEvents];
      filterAndRenderEvents();

      showFormAlert('¡Tu evento se publicó correctamente!', 'success');
      finishSuccessfulSubmit();
    } catch (error) {
      // El endpoint POST /api/events aún no existe en el backend o falló la petición:
      // dejamos constancia en consola (tal como pide el requerimiento) y mostramos
      // el evento como vista previa local para que la UI se sienta completa.
      console.warn('POST /api/events no disponible todavía. Simulando envío:', newEvent);
      console.info('Motivo del fallback:', error.message);

      cachedEvents = [{ ...newEvent, _id: `local-${Date.now()}` }, ...cachedEvents];
      filterAndRenderEvents();

      showFormAlert(
        'No pudimos conectar con el servidor todavía, así que tu evento se agregó como vista previa local.',
        'warning'
      );
      finishSuccessfulSubmit();
    }
  }

  /** Limpia el formulario y cierra el modal tras un envío (exitoso o simulado). */
  function finishSuccessfulSubmit() {
    eventForm.reset();
    eventForm.classList.remove('was-validated');

    // Pequeña pausa para que la persona alcance a leer la alerta antes de cerrar
    setTimeout(() => {
      const modalInstance = bootstrap.Modal.getInstance(eventModalEl);
      if (modalInstance) modalInstance.hide();
    }, 1200);
  }

  // ============================================================================
  // Helpers de UI (alertas, botón de envío, formato de datos, escape de HTML)
  // ============================================================================

  function showFormAlert(message, type) {
    formAlert.textContent = message;
    formAlert.className = `alert alert-${type}`; // 'success' o 'warning'
    formAlert.classList.remove('d-none');
  }

  function hideFormAlert() {
    formAlert.classList.add('d-none');
    formAlert.textContent = '';
  }

  function setSubmitButtonLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2"></span>Publicando…'
      : '<i class="bi bi-send-fill me-1"></i>Publicar evento';
  }

  function formatDate(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return 'Fecha por confirmar';
    return dateFormatter.format(date);
  }

  /** Evita inyección de HTML al insertar texto proveniente de datos externos. */
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str ?? '';
    return div.innerHTML;
  }

  // ============================================================================
  // Event listeners
  // ============================================================================

  searchBtn.addEventListener('click', filterAndRenderEvents);
  searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') filterAndRenderEvents();
  });
  categoryFilter.addEventListener('change', filterAndRenderEvents);

  eventForm.addEventListener('submit', handleEventFormSubmit);

  // Resetea el formulario y las alertas cada vez que el modal se cierra
  // (por ejemplo, si la persona cancela a la mitad).
  eventModalEl.addEventListener('hidden.bs.modal', () => {
    eventForm.reset();
    eventForm.classList.remove('was-validated');
    hideFormAlert();
  });

  // Carga inicial de eventos al terminar de renderizar el DOM
  document.addEventListener('DOMContentLoaded', fetchAndRenderEvents);
})();
