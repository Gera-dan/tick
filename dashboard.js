(() => {
  'use strict';

  // ── Auth guard: si no hay sesión, ir al login ─────────────────────────────
  const token  = localStorage.getItem('entrada_token');
  const nombre = localStorage.getItem('entrada_nombre') || 'Usuario';
  const correo = localStorage.getItem('entrada_correo') || '';

  if (!token) {
    window.location.replace('login.html');
    return;
  }

  // ── Poblar datos del usuario en la UI ────────────────────────────────────
  const heroUserName   = document.getElementById('heroUserName');
  const navUserName    = document.getElementById('navUserName');
  const navUserEmail   = document.getElementById('navUserEmail');
  const userAvatar     = document.getElementById('userAvatarInitial');

  if (heroUserName)  heroUserName.textContent  = nombre;
  if (navUserName)   navUserName.textContent    = nombre;
  if (navUserEmail)  navUserEmail.textContent   = correo;
  if (userAvatar)    userAvatar.textContent     = nombre.charAt(0).toUpperCase();

  // ── Logout ────────────────────────────────────────────────────────────────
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

  // ── Renderizar una tarjeta de evento ─────────────────────────────────────
  function formatDate(dateString) {
    if (!dateString) return '—';
    const d = new Date(dateString);
    return d.toLocaleDateString('es-MX', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatPrice(price) {
    if (price === undefined || price === null) return '—';
    if (price === 0) return 'Gratis';
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
    }).format(price);
  }

  function createEventCard(event) {
    const col = document.createElement('div');
    col.className = 'col';

    const imageSrc = event.imagen && event.imagen.trim()
      ? event.imagen
      : `https://placehold.co/600x400/00ACAC/ffffff?text=${encodeURIComponent(event.nombre || 'Evento')}`;

    col.innerHTML = `
      <article class="ticket-card h-100">
        <div class="ticket-card__img-wrap">
          <img
            src="${imageSrc}"
            alt="Imagen del evento: ${event.nombre || 'Evento'}"
            loading="lazy"
            onerror="this.src='https://placehold.co/600x400/464545/ffffff?text=Entrada'"
          >
          ${event.categoria
            ? `<span class="ticket-card__badge">${event.categoria}</span>`
            : ''}
        </div>

        <div class="ticket-card__perforation"></div>

        <div class="ticket-card__body">
          <p class="ticket-card__cat mb-1">${event.categoria || 'Evento'}</p>
          <h3 class="ticket-card__title">${event.nombre || 'Sin nombre'}</h3>

          <p class="ticket-card__meta">
            <i class="bi bi-calendar3"></i>
            ${formatDate(event.fechaHora)}
          </p>
          <p class="ticket-card__meta">
            <i class="bi bi-geo-alt"></i>
            ${event.ubicacion || 'Por confirmar'}
          </p>
          ${event.descripcion
            ? `<p class="ticket-card__meta mt-2" style="color:var(--ink-soft);font-size:0.88rem;">${event.descripcion}</p>`
            : ''}

          <div class="ticket-card__footer mt-auto">
            <div class="ticket-card__price">
              ${formatPrice(event.precioBoleto)}
              <small class="d-block">por boleto</small>
            </div>
            <button
              class="btn btn-stamp btn-sm"
              type="button"
              aria-label="Comprar boleto para ${event.nombre || 'este evento'}">
              <i class="bi bi-cart-plus me-1"></i>Comprar
            </button>
          </div>
        </div>
      </article>
    `;

    return col;
  }

  // ── Actualizar barra de estadísticas ─────────────────────────────────────
  function updateStats(events) {
    const totalEl    = document.getElementById('statTotalEvents');
    const nextEl     = document.getElementById('statNextDays');
    const catsEl     = document.getElementById('statCategories');

    if (totalEl) totalEl.textContent = events.length;

    const now   = new Date();
    const in30  = new Date(now);
    in30.setDate(in30.getDate() + 30);
    const próximos = events.filter((e) => {
      const d = new Date(e.fechaHora);
      return d >= now && d <= in30;
    });
    if (nextEl) nextEl.textContent = próximos.length;

    const cats = new Set(events.map((e) => e.categoria).filter(Boolean));
    if (catsEl) catsEl.textContent = cats.size || '—';
  }

  // ── Cargar y renderizar eventos ───────────────────────────────────────────
  async function loadEvents() {
    const grid       = document.getElementById('eventsGrid');
    const emptyState = document.getElementById('emptyState');
    const eventsAlert = document.getElementById('eventsAlert');

    try {
      const response = await fetch('/api/events');

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const events = await response.json();

      // Quitar skeletons
      if (grid) grid.innerHTML = '';

      if (!Array.isArray(events) || events.length === 0) {
        if (emptyState) emptyState.classList.remove('d-none');
        updateStats([]);
        return;
      }

      updateStats(events);

      events.forEach((event) => {
        if (grid) grid.appendChild(createEventCard(event));
      });
    } catch (err) {
      // Quitar skeletons
      if (grid) grid.innerHTML = '';

      if (eventsAlert) {
        eventsAlert.textContent = 'No pudimos cargar los eventos. Verifica tu conexión o intenta recargar la página.';
        eventsAlert.classList.remove('d-none');
      }

      console.error('[Dashboard] Error al cargar eventos:', err);
    }
  }

  // ── Iniciar ───────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', loadEvents);
})();
