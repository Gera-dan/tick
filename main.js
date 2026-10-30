(() => {
  'use strict';

  const EVENTS_ENDPOINT = '/api/events';
  const FALLBACK_IMAGE = 'https://placehold.co/600x400/464545/ffffff?text=Entrada';

  const refs = {
    searchInput: document.getElementById('searchInput'),
    categoryFilter: document.getElementById('categoryFilter'),
    searchBtn: document.getElementById('searchBtn'),
    eventsStatus: document.getElementById('eventsStatus'),
    eventsError: document.getElementById('eventsError'),
    eventsGrid: document.getElementById('eventsGrid'),
    eventsEmpty: document.getElementById('eventsEmpty'),
    createEventForm: document.getElementById('formCrearEvento'),
    formAlert: document.getElementById('formAlert'),
    submitEventBtn: document.getElementById('btnPublicarEvento'),
  };

  const state = {
    events: [],
  };

  // Tu login guarda el token de sesión en localStorage con esta llave
  const TOKEN_KEY = 'entrada_token';
  const LOGIN_PAGE = 'Cuenta.html';

  function isLoggedIn() {
    try {
      return Boolean(window.localStorage.getItem(TOKEN_KEY));
    } catch {
      return false;
    }
  }

  // Si no hay sesión, manda a iniciar sesión y devuelve false
  function requireLogin() {
    if (isLoggedIn()) return true;
    window.location.href = LOGIN_PAGE;
    return false;
  }

  function normalizeText(value) {
    return typeof value === 'string' ? value.trim() : '';
  }

  function createPlaceholderImage(eventName) {
    const label = normalizeText(eventName) || 'Evento';
    return `https://placehold.co/600x400/00ACAC/ffffff?text=${encodeURIComponent(label)}`;
  }

  function getSafeImageUrl(candidate, eventName) {
    const raw = normalizeText(candidate);
    if (!raw) return createPlaceholderImage(eventName);

    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch {
      return createPlaceholderImage(eventName);
    }

    return createPlaceholderImage(eventName);
  }

  function formatDate(dateValue) {
    if (!dateValue) return 'Fecha por confirmar';
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return 'Fecha por confirmar';

    return date.toLocaleDateString('es-MX', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatPrice(price) {
    const amount = Number(price);
    if (!Number.isFinite(amount)) return '—';
    if (amount === 0) return 'Gratis';

    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
    }).format(amount);
  }

  function formatTickets(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount < 0) return 'Boletos por confirmar';
    return `${amount.toLocaleString('es-MX')} boletos`;
  }

  function setVisible(element, visible) {
    if (!element) return;
    element.classList.toggle('d-none', !visible);
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function setError(message) {
    if (!refs.eventsError) return;
    refs.eventsError.textContent = message;
    setVisible(refs.eventsError, Boolean(message));
  }

  function createMetaLine(iconClass, text) {
    const p = document.createElement('p');
    p.className = 'ticket-card__meta';

    const icon = document.createElement('i');
    icon.className = iconClass;

    const content = document.createTextNode(` ${text}`);
    p.append(icon, content);
    return p;
  }

  function createEventCard(eventData) {
    const eventName = normalizeText(eventData?.nombre) || 'Sin nombre';
    const eventCategory = normalizeText(eventData?.categoria) || 'Evento';
    const eventLocation = normalizeText(eventData?.ubicacion) || 'Ubicación por confirmar';
    const eventDescription = normalizeText(eventData?.descripcion);

    const col = document.createElement('div');
    col.className = 'col';

    const article = document.createElement('article');
    article.className = 'ticket-card h-100';

    const imageWrap = document.createElement('div');
    imageWrap.className = 'ticket-card__img-wrap';

    const image = document.createElement('img');
    image.src = getSafeImageUrl(eventData?.imagen, eventName);
    image.alt = `Imagen del evento: ${eventName}`;
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      image.src = FALLBACK_IMAGE;
    }, { once: true });

    imageWrap.appendChild(image);

    if (eventCategory) {
      const badge = document.createElement('span');
      badge.className = 'ticket-card__badge';
      badge.textContent = eventCategory;
      imageWrap.appendChild(badge);
    }

    const perforation = document.createElement('div');
    perforation.className = 'ticket-card__perforation';

    const body = document.createElement('div');
    body.className = 'ticket-card__body';

    const category = document.createElement('p');
    category.className = 'ticket-card__cat mb-1';
    category.textContent = eventCategory;

    const title = document.createElement('h3');
    title.className = 'ticket-card__title';
    title.textContent = eventName;

    const dateMeta = createMetaLine('bi bi-calendar3', formatDate(eventData?.fechaHora));
    const locationMeta = createMetaLine('bi bi-geo-alt', eventLocation);
    const ticketsMeta = createMetaLine('bi bi-ticket-perforated', formatTickets(eventData?.cantidadBoletos));

    // --- INICIO CRITERIO 06: GARANTÍA VISIBLE ---
    const garantiaBadge = document.createElement('div');
    garantiaBadge.className = 'badge bg-success bg-opacity-10 text-success mt-2 mb-2 d-inline-block border border-success';
    garantiaBadge.innerHTML = '<i class="bi bi-shield-check me-1"></i> Garantía de compra segura';
    // --- FIN CRITERIO 06 ---
    body.append(category, title, dateMeta, locationMeta, ticketsMeta, garantiaBadge);

    if (eventDescription) {
      const description = document.createElement('p');
      description.className = 'ticket-card__meta mt-2';
      description.style.color = 'var(--ink-soft)';
      description.style.fontSize = '0.88rem';
      description.textContent = eventDescription;
      body.appendChild(description);
    }

    const footer = document.createElement('div');
    footer.className = 'ticket-card__footer mt-auto';

    const price = document.createElement('div');
    price.className = 'ticket-card__price';
    price.textContent = formatPrice(eventData?.precioBoleto);

    const priceLabel = document.createElement('small');
    priceLabel.className = 'd-block';
    priceLabel.textContent = 'por boleto';
    price.appendChild(priceLabel);

    const buyButton = document.createElement('button');
    buyButton.className = 'btn btn-stamp btn-sm';
    buyButton.type = 'button';
    buyButton.setAttribute('aria-label', `Comprar boleto para ${eventName}`);

    // Redirige al checkout pasando el ID del evento
    buyButton.addEventListener('click', () => {
      if (!requireLogin()) return;

      const eventId = eventData?._id;
      if (eventId) {
        window.location.href = `evento.html?id=${encodeURIComponent(eventId)}`;
      }
    });

    const buyIcon = document.createElement('i');
    buyIcon.className = 'bi bi-cart-plus me-1';
    buyButton.appendChild(buyIcon);
    buyButton.appendChild(document.createTextNode('Comprar'));

    footer.append(price, buyButton);
    body.appendChild(footer);

    article.append(imageWrap, perforation, body);
    col.appendChild(article);
    return col;
  }

  function renderEvents(eventsToRender) {
    clearNode(refs.eventsGrid);

    if (!Array.isArray(eventsToRender) || eventsToRender.length === 0) {
      setVisible(refs.eventsEmpty, true);
      return;
    }

    setVisible(refs.eventsEmpty, false);

    eventsToRender.forEach((eventData) => {
      refs.eventsGrid?.appendChild(createEventCard(eventData));
    });
  }

  function applyFilters() {
    const searchTerm = normalizeText(refs.searchInput?.value).toLowerCase();
    const selectedCategory = normalizeText(refs.categoryFilter?.value);

    const filtered = state.events.filter((eventData) => {
      const categoryValue = normalizeText(eventData?.categoria);
      const byCategory =
        !selectedCategory ||
        selectedCategory === 'todas' ||
        categoryValue.toLowerCase() === selectedCategory.toLowerCase();

      if (!byCategory) return false;

      if (!searchTerm) return true;

      const searchable = [
        eventData?.nombre,
        eventData?.categoria,
        eventData?.ubicacion,
        eventData?.descripcion,
      ]
        .map((value) => normalizeText(value).toLowerCase())
        .join(' ');

      return searchable.includes(searchTerm);
    });

    renderEvents(filtered);
  }

  async function loadEvents() {
    setVisible(refs.eventsStatus, true);
    setVisible(refs.eventsEmpty, false);
    setError('');

    try {
      const response = await fetch(EVENTS_ENDPOINT);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      state.events = Array.isArray(data) ? data : [];
      applyFilters();
    } catch (error) {
      state.events = [];
      clearNode(refs.eventsGrid);
      setVisible(refs.eventsEmpty, false);
      setError('No pudimos cargar los eventos. Verifica tu conexión o inténtalo más tarde.');
      console.error('[Main] Error al cargar eventos:', error);
    } finally {
      setVisible(refs.eventsStatus, false);
    }
  }

  function showFormAlert(message, type) {
    if (!refs.formAlert) return;

    if (!message) {
      refs.formAlert.textContent = '';
      refs.formAlert.className = 'alert d-none';
      return;
    }

    refs.formAlert.textContent = message;
    refs.formAlert.className = `alert alert-${type}`;
  }

  function setFormLoading(isLoading) {
    if (!refs.submitEventBtn) return;

    refs.submitEventBtn.disabled = isLoading;
    refs.submitEventBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Publicando...'
      : '<i class="bi bi-send-fill me-1"></i>Publicar evento';
  }

  function getFormPayload(formData) {
    return {
      nombre: normalizeText(formData.get('nombre')),
      categoria: normalizeText(formData.get('categoria')),
      fechaHora: normalizeText(formData.get('fechaHora')),
      ubicacion: normalizeText(formData.get('ubicacion')),
      descripcion: normalizeText(formData.get('descripcion')),
      precioBoleto: Number(formData.get('precioBoleto')),
      cantidadBoletos: Number(formData.get('cantidadBoletos')),
      imagen: normalizeText(formData.get('imagen')),
    };
  }

  async function submitEventForm(event) {
    event.preventDefault();
    event.stopPropagation();

    if (!refs.createEventForm) return;

    if (!requireLogin()) return;

    showFormAlert('', 'success');

    if (!refs.createEventForm.checkValidity()) {
      refs.createEventForm.classList.add('was-validated');
      return;
    }

    const payload = getFormPayload(new FormData(refs.createEventForm));

    if (!Number.isFinite(payload.precioBoleto) || payload.precioBoleto < 0) {
      showFormAlert('Ingresa un precio válido para el boleto.', 'warning');
      return;
    }

    if (!Number.isInteger(payload.cantidadBoletos) || payload.cantidadBoletos < 1) {
      showFormAlert('Ingresa una cantidad de boletos válida.', 'warning');
      return;
    }

    if (!payload.fechaHora || Number.isNaN(new Date(payload.fechaHora).getTime())) {
      showFormAlert('Ingresa una fecha y hora válidas.', 'warning');
      return;
    }

    setFormLoading(true);

    try {
      const response = await fetch(EVENTS_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const errorMessage = normalizeText(data?.message) || 'No se pudo publicar el evento.';
        throw new Error(errorMessage);
      }

      showFormAlert('Evento publicado correctamente.', 'success');
      refs.createEventForm.reset();
      refs.createEventForm.classList.remove('was-validated');

      await loadEvents();

      const modalEl = document.getElementById('modalCrearEvento');
      const modalInstance =
        modalEl && window.bootstrap && window.bootstrap.Modal
          ? window.bootstrap.Modal.getInstance(modalEl)
          : null;

      if (modalInstance) {
        setTimeout(() => modalInstance.hide(), 900);
      }
    } catch (error) {
      showFormAlert(error.message || 'No se pudo publicar el evento. Inténtalo más tarde.', 'danger');
      console.error('[Main] Error al publicar evento:', error);
    } finally {
      setFormLoading(false);
    }
  }

  function bindUIEvents() {
    refs.searchInput?.addEventListener('input', applyFilters);
    refs.categoryFilter?.addEventListener('change', applyFilters);
    refs.searchBtn?.addEventListener('click', applyFilters);
    refs.createEventForm?.addEventListener('submit', submitEventForm);

    // "Publicar mi evento" / "Crear mi evento": sin sesión van a iniciar sesión
    document.querySelectorAll('a[href="crear-evento.html"]').forEach((link) => {
      link.addEventListener('click', (clickEvent) => {
        if (!isLoggedIn()) {
          clickEvent.preventDefault();
          window.location.href = LOGIN_PAGE;
        }
      });
    });

    // El modal "Publicar evento" solo se abre con sesión iniciada
    document.getElementById('modalCrearEvento')?.addEventListener('show.bs.modal', (modalEvent) => {
      if (!isLoggedIn()) {
        modalEvent.preventDefault();
        window.location.href = LOGIN_PAGE;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindUIEvents();
    loadEvents();
  });
  document.addEventListener('DOMContentLoaded', () => {
  const contactForm = document.getElementById('contact-form');
  
  if (contactForm) {
    contactForm.addEventListener('submit', function(event) {
      event.preventDefault();
      
      const submitBtn = document.getElementById('button-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando...';

      // REEMPLAZA 'TU_SERVICE_ID' y 'TU_TEMPLATE_ID' con los datos de tu cuenta de EmailJS
      emailjs.sendForm('Servicio_ticket', 'template_nv6qelg', this)
        .then(() => {
            alert('¡Mensaje enviado con éxito a Gmail!');
            contactForm.reset();
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Mensaje';
        }, (error) => {
            console.error('Error al enviar:', error);
            alert('Hubo un error al enviar el mensaje. Inténtalo de nuevo.');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Mensaje';
        });
    });
  }
});
})();
// ==========================================
// MÓDULO DE RESEÑAS (Página Principal)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  const reviewContainer = document.getElementById('review-action-container');

  // El nombre lo escribe el usuario al registrarse: se escapa antes de usarlo en innerHTML
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  if (reviewContainer) {
    const token = localStorage.getItem('entrada_token');
    const nombre = localStorage.getItem('entrada_nombre') || 'Usuario';

    if (token) {
      // 1. EL USUARIO TIENE SESIÓN: Mostrar el formulario para opinar
      reviewContainer.innerHTML = `
        <h4 class="h5 fw-bold mb-3 text-dark">¡Hola ${escapeHtml(nombre)}! Déjanos tu opinión</h4>
        <p class="text-muted small mb-4">¿Cómo calificarías tu experiencia usando la plataforma de Entrada?</p>
        <form id="form-resena" class="text-start">
          <div class="mb-3 d-flex justify-content-center gap-2 text-warning fs-3" style="cursor: pointer;">
            <i class="bi bi-star-fill"></i>
            <i class="bi bi-star-fill"></i>
            <i class="bi bi-star-fill"></i>
            <i class="bi bi-star-fill"></i>
            <i class="bi bi-star"></i>
          </div>
          <div class="mb-3">
            <textarea class="form-control border-secondary" rows="3" placeholder="Escribe tu reseña sobre nuestro servicio..." required></textarea>
          </div>
          <button type="submit" class="btn btn-stage w-100 py-2 fw-bold">Publicar reseña</button>
        </form>
      `;

      // Simulación del envío de la reseña
      const formResena = document.getElementById('form-resena');
      formResena.addEventListener('submit', (e) => {
        e.preventDefault();
        alert('¡Gracias por tu reseña! Ha sido enviada y pronto aparecerá en la plataforma.');
        formResena.reset();
      });

    } else {
      // 2. EL USUARIO NO TIENE SESIÓN: Bloquear y pedir Login
      reviewContainer.innerHTML = `
        <h4 class="h5 fw-bold mb-2 text-dark">¿Ya usaste SmarTickets?</h4>
        <p class="text-muted mb-4">Solo los usuarios registrados pueden dejar una reseña sobre el servicio. Inicia sesión para compartir tu experiencia con la comunidad.</p>
        <a href="Cuenta.html" class="btn btn-outline-stamp px-4 py-2 fw-bold">
          <i class="bi bi-box-arrow-in-right me-2"></i> Iniciar sesión para opinar
        </a>
      `;
    }
  }
});