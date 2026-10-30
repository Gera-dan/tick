(() => {
  'use strict';

  const EVENTS_ENDPOINT = '/api/events';
  const FALLBACK_IMAGE = 'https://placehold.co/600x400/464545/ffffff?text=Entrada';

  const token = localStorage.getItem('entrada_token');
  const nombre = localStorage.getItem('entrada_nombre') || 'Usuario';
  const correo = localStorage.getItem('entrada_correo') || '';

  if (!token) {
    window.location.replace('login.html');
    return;
  }

  const heroUserName = document.getElementById('heroUserName');
  const navUserName = document.getElementById('navUserName');
  const navUserEmail = document.getElementById('navUserEmail');
  const userAvatar = document.getElementById('userAvatarInitial');

  if (heroUserName) heroUserName.textContent = nombre;
  if (navUserName) navUserName.textContent = nombre;
  if (navUserEmail) navUserEmail.textContent = correo;
  if (userAvatar) userAvatar.textContent = nombre.charAt(0).toUpperCase();

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('entrada_token');
      localStorage.removeItem('entrada_nombre');
      localStorage.removeItem('entrada_correo');
      localStorage.removeItem('entrada_id');
      window.location.href = 'index.html';
    });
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

  function formatDate(dateString) {
    if (!dateString) return 'Fecha por confirmar';
    const date = new Date(dateString);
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

  function createMetaLine(iconClass, text) {
    const line = document.createElement('p');
    line.className = 'ticket-card__meta';

    const icon = document.createElement('i');
    icon.className = iconClass;

    line.append(icon, document.createTextNode(` ${text}`));
    return line;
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

    const badge = document.createElement('span');
    badge.className = 'ticket-card__badge';
    badge.textContent = eventCategory;
    imageWrap.appendChild(badge);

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

    body.append(
      category,
      title,
      createMetaLine('bi bi-calendar3', formatDate(eventData?.fechaHora)),
      createMetaLine('bi bi-geo-alt', eventLocation),
      createMetaLine('bi bi-ticket-perforated', formatTickets(eventData?.cantidadBoletos))
    );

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

    const small = document.createElement('small');
    small.className = 'd-block';
    small.textContent = 'por boleto';
    price.appendChild(small);

    const buyButton = document.createElement('button');
    buyButton.className = 'btn btn-stamp btn-sm';
    buyButton.type = 'button';
    buyButton.setAttribute('aria-label', `Comprar boleto para ${eventName}`);

    const buyIcon = document.createElement('i');
    buyIcon.className = 'bi bi-cart-plus me-1';
    buyButton.append(buyIcon, document.createTextNode('Comprar'));

    // --- INICIO VALIDACIÓN DE COMPRA CON SESIÓN ---
    buyButton.addEventListener('click', () => {
      const tokenActivo = localStorage.getItem('entrada_token');
      if (!tokenActivo) {
        alert('Debes iniciar sesión o registrarte para poder reservar y comprar boletos.');
        window.location.href = 'Cuenta.html';
      } else {
        window.location.href = `evento.html?id=${eventData._id || 'demo'}`;
      }
    });
    // --- FIN VALIDACIÓN DE COMPRA ---

    footer.append(price, buyButton);
    body.appendChild(footer);

    article.append(imageWrap, perforation, body);
    col.appendChild(article);
    return col;
  }

  function updateStats(events) {
    const totalEl = document.getElementById('statTotalEvents');
    const nextEl = document.getElementById('statNextDays');
    const catsEl = document.getElementById('statCategories');

    if (totalEl) totalEl.textContent = String(events.length);

    const now = new Date();
    const in30 = new Date(now);
    in30.setDate(in30.getDate() + 30);

    const upcoming = events.filter((eventData) => {
      const date = new Date(eventData?.fechaHora);
      return !Number.isNaN(date.getTime()) && date >= now && date <= in30;
    });

    if (nextEl) nextEl.textContent = String(upcoming.length);

    const categories = new Set(
      events
        .map((eventData) => normalizeText(eventData?.categoria))
        .filter(Boolean)
    );
    if (catsEl) catsEl.textContent = categories.size ? String(categories.size) : '—';
  }

  function clearNode(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  async function loadEvents() {
    const grid = document.getElementById('eventsGrid');
    const emptyState = document.getElementById('emptyState');
    const eventsAlert = document.getElementById('eventsAlert');

    if (eventsAlert) {
      eventsAlert.textContent = '';
      eventsAlert.classList.add('d-none');
    }

    try {
      const response = await fetch(EVENTS_ENDPOINT);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const events = await response.json();
      clearNode(grid);

      if (!Array.isArray(events) || events.length === 0) {
        if (emptyState) emptyState.classList.remove('d-none');
        updateStats([]);
        return;
      }

      if (emptyState) emptyState.classList.add('d-none');
      updateStats(events);
      events.forEach((eventData) => {
        grid?.appendChild(createEventCard(eventData));
      });
    } catch (error) {
      clearNode(grid);
      if (emptyState) emptyState.classList.add('d-none');

      if (eventsAlert) {
        eventsAlert.textContent = 'No pudimos cargar los eventos. Verifica tu conexión o intenta recargar la página.';
        eventsAlert.classList.remove('d-none');
      }

      console.error('[Dashboard] Error al cargar eventos:', error);
    }
  }

  // --- INICIO LÓGICA DEL BUSCADOR ---
  function inicializarFiltros() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    const grid = document.getElementById('eventsGrid');
    const emptyState = document.getElementById('emptyState');

    if (!searchBtn || !searchInput || !categoryFilter || !grid) return;

    const filtrarTarjetas = () => {
      const termino = searchInput.value.toLowerCase().trim();
      const categoria = categoryFilter.value.toLowerCase();
      
      const tarjetas = grid.querySelectorAll('.col:not(.skeleton-wrapper)');
      let visibles = 0;

      tarjetas.forEach(tarjeta => {
        const texto = tarjeta.textContent.toLowerCase();
        
        const coincideTexto = texto.includes(termino);
        const coincideCategoria = categoria === 'todas' || texto.includes(categoria);

        if (coincideTexto && coincideCategoria) {
          tarjeta.style.display = '';
          visibles++;
        } else {
          tarjeta.style.display = 'none';
        }
      });

      if (emptyState) {
        if (visibles === 0 && tarjetas.length > 0) {
          emptyState.classList.remove('d-none');
        } else {
          emptyState.classList.add('d-none');
        }
      }
    };

    searchBtn.addEventListener('click', filtrarTarjetas);
    categoryFilter.addEventListener('change', filtrarTarjetas);
    searchInput.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') filtrarTarjetas();
    });
    searchInput.addEventListener('input', filtrarTarjetas);
  }
  // --- FIN LÓGICA DEL BUSCADOR ---

  // Ejecutamos los filtros después de que los eventos hayan cargado
  document.addEventListener('DOMContentLoaded', () => {
    loadEvents().then(() => inicializarFiltros());
  });

})();