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

  // --- INICIO LÓGICA DE RESEÑAS DE LA COMUNIDAD ---
  function inicializarResenas() {
    const reviewsGrid = document.getElementById('reviewsGrid');
    const formResena = document.getElementById('form-resena-dashboard');
    
    if (!reviewsGrid || !formResena) return;

    // Base de datos simulada con reseñas transparentes (buenas y malas)
    const resenas = [
      { nombre: 'Ana Gómez', estrellas: 5, texto: 'Súper rápido y seguro. Pude comprar mis boletos sin hacer filas y todo salió a la perfección.' },
      { nombre: 'Carlos R.', estrellas: 4.5, texto: 'Como organizador, publicar mi evento fue súper intuitivo y muy ágil.' },
      { nombre: 'Luis F.', estrellas: 3, texto: 'La página es buena, pero me costó un poco encontrar el botón de contacto.' },
      { nombre: 'Sofía M.', estrellas: 5, texto: 'La plataforma es muy limpia y no me cobraron comisiones ocultas. Recomendado.' },
      { nombre: 'Marta P.', estrellas: 2, texto: 'Se me fue el internet justo en el checkout y la página no guardó mi carrito.' }
    ];

    const renderEstrellas = (calificacion) => {
      let html = '';
      for(let i = 1; i <= 5; i++) {
        if (i <= calificacion) html += '<i class="bi bi-star-fill"></i>';
        else if (i - 0.5 === calificacion) html += '<i class="bi bi-star-half"></i>';
        else html += '<i class="bi bi-star"></i>';
      }
      return html;
    };

    const mostrarResenas = () => {
      reviewsGrid.innerHTML = '';
      resenas.forEach(res => {
        const div = document.createElement('div');
        div.className = 'col-md-4';
        div.innerHTML = `
          <div class="card h-100 border-0 shadow-sm p-3 rounded-4 bg-white">
            <div class="card-body">
              <div class="d-flex text-warning mb-2 fs-5">
                ${renderEstrellas(res.estrellas)}
              </div>
              <p class="card-text text-muted">"${res.texto}"</p>
              <div class="fw-bold mt-3 text-dark">- ${res.nombre}</div>
            </div>
          </div>
        `;
        reviewsGrid.appendChild(div);
      });
    };

    mostrarResenas();

    // Capturar el envío de la nueva reseña del usuario
    formResena.addEventListener('submit', (e) => {
      e.preventDefault();
      const texto = document.getElementById('resena-texto').value;
      const nombreUsuario = localStorage.getItem('entrada_nombre') || 'Usuario';
      
      // Agrega la nueva reseña al inicio del arreglo
      resenas.unshift({
        nombre: nombreUsuario,
        estrellas: 5,
        texto: texto
      });
      
      mostrarResenas();
      formResena.reset();
      alert('¡Tu reseña ha sido publicada y ya es visible para la comunidad!');
    });
  }
  // --- FIN LÓGICA DE RESEÑAS ---

  // =====================================
  // HISTORIAL DE COMPRAS (datos reales: /api/users/mis-compras)
  // =====================================
  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  function formatMXN(amount) {
    return `$${Number(amount || 0).toFixed(2)} MXN`;
  }

  function formatFechaLarga(value) {
    const d = new Date(value);
    if (!value || Number.isNaN(d.getTime())) return 'Fecha por confirmar';
    return d.toLocaleDateString('es-MX', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  function setHistorialMensaje(grid, html) {
    grid.innerHTML = `<div class="col-12 text-center text-muted py-4">${html}</div>`;
  }

  // Abre el modal con un QR por cada boleto de la compra
  function abrirBoleto(compra) {
    document.getElementById('modalBoletoEvento').textContent = compra.eventoNombre;
    document.getElementById('modalBoletoFecha').innerHTML =
      `<i class="bi bi-calendar-event me-1"></i>${escapeHtml(formatFechaLarga(compra.fechaEvento))}`;
    document.getElementById('modalBoletoCantidad').textContent = compra.cantidad;
    document.getElementById('modalBoletoTotal').textContent = formatMXN(compra.totalCobrado);
    document.getElementById('modalBoletoFolio').textContent =
      compra.folio || `#${String(compra._id).slice(-6).toUpperCase()}`;

    const contenedor = document.getElementById('modalBoletoQRs');
    contenedor.innerHTML = '';

    const codigos = Array.isArray(compra.boletos) ? compra.boletos : [];
    if (codigos.length === 0) {
      contenedor.innerHTML = '<p class="text-muted small mb-0">Tus códigos aún se están generando. Revisa tu correo en unos minutos.</p>';
    }

    codigos.forEach((codigo, i) => {
      const item = document.createElement('div');
      item.className = 'text-center';

      const img = document.createElement('img');
      img.src = `/api/boletos/qr/${encodeURIComponent(codigo)}.png`;
      img.alt = `Código QR del boleto ${i + 1}`;
      img.className = 'border p-2 rounded';
      img.style.width = '150px';
      img.style.height = '150px';

      const etiqueta = document.createElement('div');
      etiqueta.className = 'small text-muted mt-1';
      etiqueta.textContent = `Boleto ${i + 1} de ${codigos.length}`;

      const cod = document.createElement('div');
      cod.className = 'small';
      cod.style.fontFamily = 'monospace';
      cod.textContent = codigo;

      item.append(img, etiqueta, cod);
      contenedor.appendChild(item);
    });

    bootstrap.Modal.getOrCreateInstance(document.getElementById('modalBoleto')).show();
  }

  async function cargarHistorialCompras() {
    const grid = document.getElementById('historialGrid');
    if (!grid) return;

    let compras = [];
    try {
      const res = await fetch('/api/users/mis-compras', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem('entrada_token');
        window.location.replace('Cuenta.html');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      compras = await res.json();
    } catch (error) {
      console.error('[Dashboard] No se pudo cargar el historial:', error);
      setHistorialMensaje(grid, '<i class="bi bi-exclamation-triangle me-1"></i> No pudimos cargar tus compras. Inténtalo más tarde.');
      return;
    }

    if (!Array.isArray(compras) || compras.length === 0) {
      setHistorialMensaje(grid, 'Aún no tienes boletos comprados. <a href="index.html#comprador">Ver la cartelera</a>');
      return;
    }

    grid.innerHTML = '';

    compras.forEach((compra) => {
      const folio = compra.folio || `#${String(compra._id).slice(-6).toUpperCase()}`;
      const ubicacion = compra.ubicacion
        ? `<p class="text-muted small mb-1"><i class="bi bi-geo-alt me-1"></i>${escapeHtml(compra.ubicacion)}</p>`
        : '';

      const card = document.createElement('div');
      card.className = 'col-md-6 col-xl-4';

      card.innerHTML = `
        <div class="card border-0 shadow-sm rounded-4 h-100 position-relative overflow-hidden">
          <div class="bg-dark text-white p-3 d-flex justify-content-between align-items-center">
            <span class="badge bg-success"><i class="bi bi-check-circle me-1"></i>Pagado</span>
            <span class="small opacity-75">Folio: ${escapeHtml(folio)}</span>
          </div>
          <div class="card-body">
            <h5 class="fw-bold mb-1 text-dark">${escapeHtml(compra.eventoNombre)}</h5>
            <p class="text-muted small mb-1"><i class="bi bi-calendar-event me-1"></i>${escapeHtml(formatFechaLarga(compra.fechaEvento))}</p>
            ${ubicacion}
            <div class="d-flex justify-content-between align-items-end mt-auto pt-3 border-top">
              <div>
                <span class="d-block small text-muted text-uppercase">Boletos</span>
                <strong class="fs-5 text-dark">${escapeHtml(compra.cantidad)}</strong>
              </div>
              <div class="text-end">
                <span class="d-block small text-muted text-uppercase">Total Pagado</span>
                <strong class="fs-6 text-danger">${escapeHtml(formatMXN(compra.totalCobrado))}</strong>
              </div>
            </div>
          </div>
          <div class="card-footer bg-white border-top-0 pt-0 pb-3">
            <button class="btn btn-outline-dark btn-sm w-100 fw-semibold btn-ver-boleto">
              <i class="bi bi-qr-code-scan me-1"></i> Ver Boletos
            </button>
          </div>
        </div>
      `;

      card.querySelector('.btn-ver-boleto').addEventListener('click', () => abrirBoleto(compra));
      grid.appendChild(card);
    });
  }

  // =====================================
  // INICIALIZACIÓN GENERAL (UNIFICADA)
  // =====================================
  document.addEventListener('DOMContentLoaded', () => {
    // 1. Cargar Eventos, Filtros y Reseñas
    loadEvents().then(() => {
      inicializarFiltros();
      inicializarResenas();
    });

    // 2. Cargar Historial de Compras
    cargarHistorialCompras();
  
    // 3. Lógica de Ajustes de Perfil (Modal)
    const tokenStorage = localStorage.getItem('entrada_token');
    
    const inputNombrePerfil = document.getElementById('inputNuevoNombre');
    if (inputNombrePerfil) inputNombrePerfil.value = localStorage.getItem('entrada_nombre') || '';

    document.getElementById('btnGuardarPerfil')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnGuardarPerfil');
      const nombreInput = inputNombrePerfil.value.trim();
      if (nombreInput.length < 3) return alert('Mínimo 3 caracteres.');
      
      btn.disabled = true; btn.innerHTML = '...';
      try {
        const res = await fetch('/api/users/me', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenStorage}` }, body: JSON.stringify({ nombre: nombreInput }) });
        if (res.ok) {
          const data = await res.json();
          localStorage.setItem('entrada_nombre', data.user.nombre);
          alert('Perfil actualizado.'); location.reload();
        } else { alert('Error al actualizar.'); }
      } catch (err) { alert('Error de conexión.'); }
      finally { btn.disabled = false; btn.innerHTML = 'Actualizar'; }
    });

    document.getElementById('btnSolicitarCodigoPass')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnSolicitarCodigoPass');
      btn.disabled = true; btn.innerHTML = 'Enviando...';
      try {
        const res = await fetch('/api/users/solicitar-cambio-password', { method: 'POST', headers: { 'Authorization': `Bearer ${tokenStorage}` } });
        if (res.ok) {
          const divSolicitar = document.getElementById('pasoSolicitarCodigoDash') || document.getElementById('pasoSolicitarCodigo');
          const divCambiar = document.getElementById('pasoCambiarPasswordDash') || document.getElementById('pasoCambiarPassword');
          
          if (divSolicitar) divSolicitar.classList.add('d-none');
          if (divCambiar) divCambiar.classList.remove('d-none');
        } else { 
          alert('Error al solicitar código.'); 
          btn.disabled = false; 
          btn.innerHTML = '<i class="bi bi-envelope-check me-2"></i>Solicitar código de seguridad'; 
        }
      } catch (err) { 
        alert('Error de conexión.'); 
        btn.disabled = false; 
        btn.innerHTML = '<i class="bi bi-envelope-check me-2"></i>Solicitar código de seguridad'; 
      }
    });

    document.getElementById('btnConfirmarPasswordDash')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnConfirmarPasswordDash');
      
      const codigoInput = document.getElementById('inputCodigoPassDash') || document.getElementById('inputCodigoPass');
      const passInput = document.getElementById('inputNuevaPassDash') || document.getElementById('inputNuevaPass');
      
      const codigo = codigoInput ? codigoInput.value.trim() : '';
      const nuevaPassword = passInput ? passInput.value : '';
      
      if (nuevaPassword.length < 8) return alert('Mínimo 8 caracteres.');
      
      btn.disabled = true; btn.innerHTML = 'Verificando...';
      try {
        const res = await fetch('/api/users/cambiar-password', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenStorage}` }, 
          body: JSON.stringify({ codigo, nuevaPassword }) 
        });
        
        if (res.ok) {
          alert('¡Contraseña cambiada con éxito!'); 
          location.reload();
        } else { 
          alert('Código incorrecto o expirado.'); 
        }
      } catch (err) { 
        alert('Error de conexión.'); 
      } finally { 
        btn.disabled = false; btn.innerHTML = 'Guardar Nueva Contraseña'; 
      }
    });
  });
})();