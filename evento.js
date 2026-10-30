(() => {
  'use strict';

  // ==============================================================
  // CONSTANTES Y CONFIGURACIÓN
  // ==============================================================
  const EVENTS_ENDPOINT = '/api/events';
  const TICKET_PRICE_BASE = 100.0; // Precio fijo temporal en MXN
  const SERVICE_FEE_PERCENT = 0.10; // 10% de cargo por servicio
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

    // Modal de Confirmación
    modalConfirm: document.getElementById('evModalConfirm'),
    modalFolio: document.getElementById('ev-modal-folio'),
    modalEvent: document.getElementById('ev-modal-event'),
    modalDate: document.getElementById('ev-modal-date'),
    modalLocation: document.getElementById('ev-modal-location'),
    modalAttendee: document.getElementById('ev-modal-attendee'),
    modalQty: document.getElementById('ev-modal-qty'),
    modalTotal: document.getElementById('ev-modal-total'),
    modalEmail: document.getElementById('ev-modal-email'),
  };

  // Estado local reactivo
  const state = {
    eventData: null,
    quantity: 1,
    timerInterval: null,
    isExpired: false,
    isConfirmed: false,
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

    // Si el usuario no estaba en confirmación, abrir modal de expiración
    if (!state.isConfirmed && typeof bootstrap !== 'undefined' && refs.modalExpired) {
      const expiredModal = bootstrap.Modal.getOrCreateInstance(refs.modalExpired);
      expiredModal.show();
    }
  }

  // ==============================================================
  // CÁLCULO REACTIVO DE PRECIOS
  // ==============================================================
  function updatePricing() {
    const qty = state.quantity;
    const subtotal = qty * TICKET_PRICE_BASE;
    const fee = subtotal * SERVICE_FEE_PERCENT;
    const total = subtotal + fee;

    if (refs.qtyValue) refs.qtyValue.value = qty;
    if (refs.summaryQty) refs.summaryQty.textContent = qty;
    if (refs.priceSubtotal) refs.priceSubtotal.textContent = formatMoney(subtotal);
    if (refs.priceFee) refs.priceFee.textContent = formatMoney(fee);
    if (refs.priceTotal) refs.priceTotal.textContent = formatMoney(total);
    if (refs.btnTotal) refs.btnTotal.textContent = formatMoney(total);

    if (refs.qtyMinus) refs.qtyMinus.disabled = qty <= 1;
    if (refs.qtyPlus) refs.qtyPlus.disabled = qty >= 10;
  }

  // ==============================================================
  // VALIDACIÓN DE FORMULARIO EN TIEMPO REAL
  // ==============================================================
  function checkValidity() {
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

    const isValid = isNombreValid && isEmailValid && doEmailsMatch && isTelValid && isAttendeeValid && termsAccepted;

    if (refs.btnConfirm) {
      refs.btnConfirm.disabled = !isValid;
    }

    if (refs.confirmHint) {
      if (isValid) {
        refs.confirmHint.innerHTML = '<i class="bi bi-check-circle-fill text-success me-1"></i> Formulario completo. Listo para confirmar tu lugar.';
      } else {
        refs.confirmHint.innerHTML = '<i class="bi bi-exclamation-circle me-1"></i> Completa los campos obligatorios y acepta los términos para confirmar.';
      }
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
        renderEvent(matchedEvent);
      } else {
        renderFallbackEvent();
      }
    } catch (err) {
      console.warn('Cargando datos demostrativos:', err);
      renderFallbackEvent();
    }
  }

  function renderEvent(event) {
    if (refs.eventTitle) refs.eventTitle.textContent = event.nombre || 'Evento de SmarTickets';
    if (refs.eventCategory) {
      refs.eventCategory.innerHTML = `<i class="bi bi-tag-fill me-1 text-warning"></i> ${event.categoria || 'General'}`;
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

    // Modal data
    if (refs.modalEvent) refs.modalEvent.textContent = event.nombre || 'Evento';
    if (refs.modalDate) refs.modalDate.textContent = formatDate(event.fechaHora);
    if (refs.modalLocation) refs.modalLocation.textContent = event.ubicacion || 'Recinto';
  }

  function renderFallbackEvent() {
    const fallback = {
      nombre: 'Gran Noche de Concierto en Vivo',
      categoria: 'Música',
      fechaHora: new Date(Date.now() + 86400000 * 5).toISOString(),
      ubicacion: 'Auditorio Principal, Ciudad de México',
      imagen: 'assets/slider/slider1.png',
    };
    renderEvent(fallback);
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
      if (state.quantity < 10) {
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

    // Enviar formulario (Confirmar Compra)
    refs.form?.addEventListener('submit', (e) => {
      e.preventDefault();

      if (!checkValidity()) {
        refs.form.classList.add('was-validated');
        return;
      }

      // Detener temporizador y marcar como confirmado
      state.isConfirmed = true;
      clearInterval(state.timerInterval);
      sessionStorage.removeItem(STORAGE_KEY_EXPIRES);

      // Generar folio único aleatorio
      const folioRandom = `#TK-${Math.floor(10000 + Math.random() * 90000)}`;

      // Poblar modal de confirmación
      if (refs.modalFolio) refs.modalFolio.textContent = folioRandom;

      const compradorNombre = (refs.inputNombre?.value || '').trim();
      let attendeeFinal = compradorNombre;
      if (refs.radioOther?.checked) {
        const otroNombre = (refs.inputAsistente?.value || '').trim();
        attendeeFinal = `${otroNombre} (Comprado por: ${compradorNombre})`;
      }

      if (refs.modalAttendee) refs.modalAttendee.textContent = attendeeFinal;
      if (refs.modalQty) refs.modalQty.textContent = `${state.quantity} boleto(s)`;
      if (refs.modalEmail) refs.modalEmail.textContent = (refs.inputEmail?.value || '').trim();

      const totalCalculado = state.quantity * TICKET_PRICE_BASE * (1 + SERVICE_FEE_PERCENT);
      if (refs.modalTotal) refs.modalTotal.textContent = formatMoney(totalCalculado);

      // Desplegar modal de éxito
      if (typeof bootstrap !== 'undefined' && refs.modalConfirm) {
        const confirmModal = bootstrap.Modal.getOrCreateInstance(refs.modalConfirm);
        confirmModal.show();
      }
    });
  }

  // ==============================================================
  // INICIALIZACIÓN
  // ==============================================================
  document.addEventListener('DOMContentLoaded', () => {
    initTimer();
    updatePricing();
    setupEventListeners();
    loadEventDetails();
    checkValidity();
  });
})();
