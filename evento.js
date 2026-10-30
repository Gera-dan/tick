(() => {
  'use strict';

  // ==============================================================
  // CONSTANTES Y CONFIGURACIÓN
  // ==============================================================
  const EVENTS_ENDPOINT = '/api/events';
  const CHECKOUT_ENDPOINT = '/api/pagos/crear-sesion';
  const SERVICE_FEE_PERCENT = 0.10; // Debe coincidir con SERVICE_FEE_PERCENT de routes/pagos.js
  const MAX_TICKETS_PER_ORDER = 10;
  const RESERVATION_DURATION_SEC = 600; // 10 minutos
  const STORAGE_KEY_EXPIRES = 'tick_reserva_expira';

  // Referencias del DOM
  const refs = {
    // Temporizador
    timerBar: document.getElementById('ev-timer-bar'),
    timerClock: document.getElementById('ev-timer-clock'),
    timerProgress: document.getElementById('ev-timer-progress'),
    modalExpired: document.getElementById('evModalExpired'),

    // Datos del Evento (Columna izquierda)
    heroImg: document.getElementById('ev-hero-img'),
    eventCategory: document.getElementById('ev-event-category'),
    eventTitle: document.getElementById('ev-event-title'),
    eventDate: document.getElementById('ev-event-date'),
    eventLocation: document.getElementById('ev-event-location'),
    legendPrice: document.getElementById('ev-legend-price'),
    ticketBasePrice: document.getElementById('ev-ticket-base-price'),
    unitPriceLabel: document.getElementById('ev-unit-price-label'),

    // Formulario (Columna derecha)
    form: document.getElementById('ev-form-checkout'),
    inputNombre: document.getElementById('ev-input-nombre'),
    inputEmail: document.getElementById('ev-input-email'),
    inputEmailConfirm: document.getElementById('ev-input-email-confirm'),
    inputTel: document.getElementById('ev-input-tel'),
    radioMe: document.getElementById('ev-radio-me'),
    radioOther: document.getElementById('ev-radio-other'),
    asistenteBox: document.getElementById('ev-asistente-box'),
    inputAsistente: document.getElementById('ev-input-asistente'),

    // Control de Boletos y Precios
    qtyMinus: document.getElementById('ev-qty-minus'),
    qtyPlus: document.getElementById('ev-qty-plus'),
    qtyValue: document.getElementById('ev-qty-value'),
    summaryQty: document.getElementById('ev-summary-qty'),
    priceSubtotal: document.getElementById('ev-price-subtotal'),
    priceFee: document.getElementById('ev-price-fee'),
    priceTotal: document.getElementById('ev-price-total'),
    btnTotal: document.getElementById('ev-btn-total'),

    // Términos y Confirmación
    termsCheck: document.getElementById('ev-terms-check'),
    btnConfirm: document.getElementById('ev-btn-confirm'),
    confirmHint: document.getElementById('ev-confirm-hint'),
  };

  // Estado local reactivo
  const state = {
    eventData: null, // solo se llena con un evento REAL de la base de datos
    unitPrice: 0, // MXN, viene del evento (precioBoleto)
    maxQuantity: MAX_TICKETS_PER_ORDER,
    quantity: 1,
    user: null,
    sessionChecked: false,
    timerInterval: null,
    isExpired: false,
    isConfirmed: false,
    isSubmitting: false,
  };

  // ==============================================================
  // UTILIDADES
  // ==============================================================
  function formatMoney(amount) {
    return `$${amount.toFixed(2)} MXN`;
  }

  function formatDate(dateValue) {
    if (!dateValue) return 'Fecha por confirmar';
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return 'Fecha por confirmar';

    return date.toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function getSafeImageUrl(candidate, eventName) {
    if (typeof candidate === 'string' && candidate.trim()) {
      try {
        const parsed = new URL(candidate.trim(), window.location.origin);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return parsed.href;
        }
      } catch {
        // Fallback
      }
    }
    const label = encodeURIComponent(eventName || 'Evento');
    return `https://placehold.co/600x400/00ACAC/ffffff?text=${label}`;
  }

  // Tu login guarda el token de sesión en localStorage con esta llave
  const TOKEN_KEY = 'entrada_token';

  function getAuthToken() {
    try {
      return window.localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  }

  function showBanner(message, type = 'danger') {
    if (!refs.form) return;

    let banner = document.getElementById('ev-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'ev-banner';
      banner.setAttribute('role', 'alert');
      refs.form.insertAdjacentElement('beforebegin', banner);
    }

    if (!message) {
      banner.className = 'd-none';
      banner.textContent = '';
      return;
    }

    banner.className = `alert alert-${type} small mb-3`;
    banner.textContent = message;
  }

  // ==============================================================
  // MOTOR DEL TEMPORIZADOR (10 MINUTOS + SESSIONSTORAGE)
  // ==============================================================
  function initTimer() {
    let expiresAt = parseInt(sessionStorage.getItem(STORAGE_KEY_EXPIRES), 10);
    const now = Date.now();

    // Si no existe o ya caducó en el pasado, crear nueva expiración
    if (!expiresAt || Number.isNaN(expiresAt) || expiresAt <= now) {
      expiresAt = now + RESERVATION_DURATION_SEC * 1000;
      sessionStorage.setItem(STORAGE_KEY_EXPIRES, expiresAt.toString());
    }

    updateTimerDisplay(expiresAt);

    state.timerInterval = setInterval(() => {
      if (state.isConfirmed) {
        clearInterval(state.timerInterval);
        return;
      }
      updateTimerDisplay(expiresAt);
    }, 1000);
  }

  function updateTimerDisplay(expiresAt) {
    const diffMs = expiresAt - Date.now();

    if (diffMs <= 0) {
      handleTimerExpired();
      return;
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    if (refs.timerClock) {
      refs.timerClock.textContent = formattedTime;
    }

    // Actualizar barra de progreso porcentual
    if (refs.timerProgress) {
      const percentage = Math.max(0, Math.min(100, (totalSeconds / RESERVATION_DURATION_SEC) * 100));
      refs.timerProgress.style.width = `${percentage}%`;
    }

    // Estados cromáticos de advertencia y crítico
    if (refs.timerBar) {
      if (totalSeconds <= 60) {
        refs.timerBar.classList.add('ev-timer-bar--critical');
        refs.timerBar.classList.remove('ev-timer-bar--warning');
        if (refs.timerProgress) refs.timerProgress.style.backgroundColor = '#ef4444';
      } else if (totalSeconds <= 180) {
        refs.timerBar.classList.add('ev-timer-bar--warning');
        refs.timerBar.classList.remove('ev-timer-bar--critical');
        if (refs.timerProgress) refs.timerProgress.style.backgroundColor = '#f59e0b';
      } else {
        refs.timerBar.classList.remove('ev-timer-bar--critical', 'ev-timer-bar--warning');
        if (refs.timerProgress) refs.timerProgress.style.backgroundColor = '#00ACAC';
      }
    }
  }

  function handleTimerExpired() {
    state.isExpired = true;
    clearInterval(state.timerInterval);
    sessionStorage.removeItem(STORAGE_KEY_EXPIRES);

    if (refs.timerClock) refs.timerClock.textContent = '00:00';
    if (refs.timerProgress) refs.timerProgress.style.width = '0%';
    if (refs.btnConfirm) refs.btnConfirm.disabled = true;

    // Si el usuario no estaba pagando, abrir modal de expiración
    if (!state.isConfirmed && typeof bootstrap !== 'undefined' && refs.modalExpired) {
      const expiredModal = bootstrap.Modal.getOrCreateInstance(refs.modalExpired);
      expiredModal.show();
    }
  }

  // ==============================================================
  // CÁLCULO REACTIVO DE PRECIOS (solo informativo: el servidor recalcula todo)
  // ==============================================================
  function updatePricing() {
    const qty = state.quantity;
    const subtotal = qty * state.unitPrice;
    const fee = Math.round(subtotal * SERVICE_FEE_PERCENT * 100) / 100;
    const total = subtotal + fee;

    if (refs.qtyValue) refs.qtyValue.value = qty;
    if (refs.summaryQty) refs.summaryQty.textContent = qty;
    if (refs.priceSubtotal) refs.priceSubtotal.textContent = formatMoney(subtotal);
    if (refs.priceFee) refs.priceFee.textContent = formatMoney(fee);
    if (refs.priceTotal) refs.priceTotal.textContent = formatMoney(total);
    if (refs.btnTotal) refs.btnTotal.textContent = formatMoney(total);

    if (refs.qtyMinus) refs.qtyMinus.disabled = qty <= 1;
    if (refs.qtyPlus) refs.qtyPlus.disabled = qty >= state.maxQuantity;
  }

  function renderUnitPrice() {
    const label = formatMoney(state.unitPrice);
    if (refs.unitPriceLabel) refs.unitPriceLabel.textContent = label;
    if (refs.ticketBasePrice) refs.ticketBasePrice.textContent = label;
    if (refs.legendPrice) refs.legendPrice.textContent = label.replace('.00', '');
  }

  // ==============================================================
  // VALIDACIÓN DE FORMULARIO EN TIEMPO REAL
  // ==============================================================
  function setHint(html) {
    if (refs.confirmHint) refs.confirmHint.innerHTML = html;
  }

  function checkValidity() {
    if (state.isSubmitting) {
      if (refs.btnConfirm) refs.btnConfirm.disabled = true;
      return false;
    }

    if (state.isExpired) {
      if (refs.btnConfirm) refs.btnConfirm.disabled = true;
      return false;
    }

    const nombreVal = (refs.inputNombre?.value || '').trim();
    const emailVal = (refs.inputEmail?.value || '').trim();
    const emailConfirmVal = (refs.inputEmailConfirm?.value || '').trim();
    const telVal = (refs.inputTel?.value || '').trim();
    const termsAccepted = !!refs.termsCheck?.checked;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isEmailValid = emailRegex.test(emailVal);
    const doEmailsMatch = emailVal !== '' && emailVal.toLowerCase() === emailConfirmVal.toLowerCase();

    // Feedback visual para coincidencia de correos
    if (refs.inputEmailConfirm) {
      if (emailConfirmVal && !doEmailsMatch) {
        refs.inputEmailConfirm.classList.add('is-invalid');
      } else if (emailConfirmVal && doEmailsMatch) {
        refs.inputEmailConfirm.classList.remove('is-invalid');
      }
    }

    const isTelValid = /^\d{10}$/.test(telVal);
    const isNombreValid = nombreVal.length >= 3;

    // Validación si es para otra persona
    let isAttendeeValid = true;
    if (refs.radioOther?.checked) {
      const attendeeVal = (refs.inputAsistente?.value || '').trim();
      isAttendeeValid = attendeeVal.length >= 3;
    }

    const formOk = isNombreValid && isEmailValid && doEmailsMatch && isTelValid && isAttendeeValid && termsAccepted;

    // Para pagar de verdad se necesita: sesión iniciada + evento real con boletos + precio
    const hasUser = !!state.user;
    const hasRealEvent = !!(state.eventData && state.eventData._id);
    const hasStock = hasRealEvent && state.maxQuantity >= 1;
    const hasPrice = state.unitPrice > 0;
    const canPay = hasUser && hasRealEvent && hasStock && hasPrice;

    const isValid = formOk && canPay;

    if (refs.btnConfirm) {
      refs.btnConfirm.disabled = !isValid;
    }

    if (!hasUser && !state.sessionChecked) {
      setHint('<i class="bi bi-hourglass-split me-1"></i> Verificando tu sesión...');
    } else if (!hasUser) {
      setHint('<i class="bi bi-person-lock me-1"></i> Debes <a href="Cuenta.html">iniciar sesión</a> para comprar boletos.');
    } else if (hasRealEvent && !hasStock) {
      setHint('<i class="bi bi-x-circle-fill text-danger me-1"></i> Los boletos de este evento están agotados.');
    } else if (!hasRealEvent) {
      setHint('<i class="bi bi-exclamation-circle me-1"></i> Selecciona un evento desde la cartelera para poder comprar.');
    } else if (!hasPrice) {
      setHint('<i class="bi bi-exclamation-circle me-1"></i> Este evento no tiene un precio de pago disponible.');
    } else if (formOk) {
      setHint('<i class="bi bi-check-circle-fill text-success me-1"></i> Formulario completo. Serás enviado al pago seguro de Stripe.');
    } else {
      setHint('<i class="bi bi-exclamation-circle me-1"></i> Completa los campos obligatorios y acepta los términos para continuar.');
    }

    return isValid;
  }

  // ==============================================================
  // CONSULTA Y RENDERIZADO DEL EVENTO (/api/events)
  // ==============================================================
  async function loadEventDetails() {
    const params = new URLSearchParams(window.location.search);
    const eventId = params.get('id');

    try {
      const response = await fetch(EVENTS_ENDPOINT);
      if (!response.ok) throw new Error('Error al consultar el catálogo de eventos');

      const events = await response.json();
      let matchedEvent = null;

      if (Array.isArray(events) && events.length > 0) {
        if (eventId) {
          matchedEvent = events.find((ev) => String(ev._id) === String(eventId));
        }
        // Si no hay id o no se encontró, tomar el primer evento disponible
        if (!matchedEvent) {
          matchedEvent = events[0];
        }
      }

      if (matchedEvent) {
        state.eventData = matchedEvent;
        state.unitPrice = Number(matchedEvent.precioBoleto) || 0;

        const stock = Number(matchedEvent.cantidadBoletos);
        state.maxQuantity = Number.isFinite(stock)
          ? Math.max(0, Math.min(MAX_TICKETS_PER_ORDER, stock))
          : MAX_TICKETS_PER_ORDER;
        if (state.quantity > state.maxQuantity) state.quantity = Math.max(1, state.maxQuantity);

        renderEvent(matchedEvent);
      } else {
        renderFallbackEvent();
      }
    } catch (err) {
      console.warn('Cargando datos demostrativos:', err);
      renderFallbackEvent();
    }

    renderUnitPrice();
    updatePricing();
    checkValidity();
  }

  function renderEvent(event) {
    if (refs.eventTitle) refs.eventTitle.textContent = event.nombre || 'Evento de SmarTickets';
    if (refs.eventCategory) {
      refs.eventCategory.innerHTML = '';
      const icon = document.createElement('i');
      icon.className = 'bi bi-tag-fill me-1 text-warning';
      refs.eventCategory.append(icon, document.createTextNode(` ${event.categoria || 'General'}`));
    }
    if (refs.eventDate) refs.eventDate.textContent = formatDate(event.fechaHora);
    if (refs.eventLocation) refs.eventLocation.textContent = event.ubicacion || 'Recinto por confirmar';

    if (refs.heroImg) {
      refs.heroImg.src = getSafeImageUrl(event.imagen, event.nombre);
      refs.heroImg.alt = event.nombre || 'Afiche del evento';
      refs.heroImg.onerror = () => {
        refs.heroImg.src = 'assets/slider/slider1.png';
      };
    }
  }

  // Solo para mostrar algo si falla la API. NO se puede pagar con este evento.
  function renderFallbackEvent() {
    state.eventData = null;
    state.unitPrice = 0;
    renderEvent({
      nombre: 'Gran Noche de Concierto en Vivo',
      categoria: 'Música',
      fechaHora: new Date(Date.now() + 86400000 * 5).toISOString(),
      ubicacion: 'Auditorio Principal, Ciudad de México',
      imagen: 'assets/slider/slider1.png',
    });
    showBanner('No pudimos cargar el evento. Regresa a la cartelera e inténtalo de nuevo.', 'warning');
  }

  // ==============================================================
  // SESIÓN: precargar correo (el boleto se envía al correo de la cuenta)
  // ==============================================================
  async function applySessionUser() {
    try {
      const response = await fetch('/api/users/me', {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      });

      if (response.status === 401 || response.status === 403) {
        // Token vencido o inválido: se limpia para no caer en un ciclo de redirecciones
        try { window.localStorage.removeItem(TOKEN_KEY); } catch { /* ignorar */ }
        window.location.replace('Cuenta.html');
        return;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      state.user = await response.json();
    } catch (error) {
      console.error('[Evento] No se pudo verificar la sesión:', error);
      showBanner('No pudimos verificar tu sesión. Revisa tu conexión e inténtalo de nuevo.', 'warning');
    } finally {
      state.sessionChecked = true;
    }

    if (state.user) {
      if (refs.inputNombre && !refs.inputNombre.value) refs.inputNombre.value = state.user.nombre || '';

      [refs.inputEmail, refs.inputEmailConfirm].forEach((input) => {
        if (!input) return;
        input.value = state.user.correo;
        input.readOnly = true;
      });
    }

    checkValidity();
  }

  // ==============================================================
  // PAGO: crea la sesión de Stripe Checkout y redirige
  // ==============================================================
  async function startCheckout() {
    const nombre = (refs.inputNombre?.value || '').trim();
    const payload = {
      eventoId: state.eventData._id,
      cantidad: state.quantity,
      titular: nombre,
      asistente: refs.radioOther?.checked ? (refs.inputAsistente?.value || '').trim() : '',
      telefono: (refs.inputTel?.value || '').trim(),
    };

    state.isSubmitting = true;
    showBanner('');
    if (refs.btnConfirm) refs.btnConfirm.disabled = true;
    setHint('<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span> Conectando con el pago seguro...');

    try {
      const response = await fetch(CHECKOUT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getAuthToken()}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        try { window.localStorage.removeItem(TOKEN_KEY); } catch { /* ignorar */ }
        window.location.replace('Cuenta.html');
        return;
      }

      if (!response.ok || !data.url) {
        throw new Error(data.message || 'No se pudo iniciar el pago. Inténtalo de nuevo.');
      }

      // Todo bien: se detiene el temporizador y se manda a Stripe
      state.isConfirmed = true;
      clearInterval(state.timerInterval);
      sessionStorage.removeItem(STORAGE_KEY_EXPIRES);
      window.location.href = data.url;
    } catch (error) {
      console.error('[Evento] Error al iniciar el pago:', error);
      showBanner(error.message || 'No se pudo iniciar el pago. Inténtalo de nuevo.', 'danger');
      state.isSubmitting = false;
      checkValidity();
    }
  }

  // ==============================================================
  // ASIGNACIÓN DE EVENT LISTENERS
  // ==============================================================
  function setupEventListeners() {
    // Control de boletos
    refs.qtyMinus?.addEventListener('click', () => {
      if (state.quantity > 1) {
        state.quantity -= 1;
        updatePricing();
      }
    });

    refs.qtyPlus?.addEventListener('click', () => {
      if (state.quantity < state.maxQuantity) {
        state.quantity += 1;
        updatePricing();
      }
    });

    // Titularidad del boleto (Para mí vs Para otro)
    refs.radioMe?.addEventListener('change', () => {
      if (refs.asistenteBox) refs.asistenteBox.classList.add('d-none');
      if (refs.inputAsistente) refs.inputAsistente.required = false;
      checkValidity();
    });

    refs.radioOther?.addEventListener('change', () => {
      if (refs.asistenteBox) refs.asistenteBox.classList.remove('d-none');
      if (refs.inputAsistente) {
        refs.inputAsistente.required = true;
        refs.inputAsistente.focus();
      }
      checkValidity();
    });

    // Inputs reactivos para validación
    const inputsToWatch = [
      refs.inputNombre,
      refs.inputEmail,
      refs.inputEmailConfirm,
      refs.inputTel,
      refs.inputAsistente,
      refs.termsCheck,
    ];

    inputsToWatch.forEach((elem) => {
      elem?.addEventListener('input', checkValidity);
      elem?.addEventListener('change', checkValidity);
    });

    // Enviar formulario (Pagar)
    refs.form?.addEventListener('submit', (e) => {
      e.preventDefault();

      if (state.isSubmitting) return;

      if (!state.user) {
        window.location.href = 'Cuenta.html';
        return;
      }

      if (!checkValidity()) {
        refs.form.classList.add('was-validated');
        return;
      }

      startCheckout();
    });
  }

  // ==============================================================
  // INICIALIZACIÓN
  // ==============================================================
  document.addEventListener('DOMContentLoaded', () => {
    // Comprar exige sesión iniciada: sin token se manda a la página de cuenta
    if (!getAuthToken()) {
      window.location.replace('Cuenta.html');
      return;
    }

    initTimer();
    updatePricing();
    setupEventListeners();

    if (new URLSearchParams(window.location.search).get('pago') === 'cancelado') {
      showBanner('Cancelaste el pago. No se hizo ningún cargo; puedes intentarlo de nuevo cuando quieras.', 'info');
    }

    loadEventDetails();
    checkValidity();

    // Verifica la sesión con el servidor y precarga tus datos
    applySessionUser();
  });
})();
