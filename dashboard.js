(() => {
  const grid = document.getElementById('eventsGrid'); const status = document.getElementById('eventsStatus'); const empty = document.getElementById('eventsEmpty');
  const escapeHtml = (value) => { const el = document.createElement('div'); el.textContent = value ?? ''; return el.innerHTML; };
  const date = (value) => new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  async function load() {
    try {
      const me = await fetch('/api/auth/me'); if (!me.ok) return window.location.replace('login.html');
      const { user } = await me.json(); document.getElementById('welcomeTitle').textContent = `¡Hola, ${user.nombre}!`;
      const response = await fetch('/api/events'); if (!response.ok) throw new Error();
      const events = (await response.json()).filter((event) => new Date(event.fechaHora) >= new Date());
      status.classList.add('d-none'); empty.classList.toggle('d-none', events.length > 0);
      grid.innerHTML = events.map((event) => `<div class="col"><article class="ticket-card"><div class="ticket-card__img-wrap"><img src="${escapeHtml(event.imagen || 'https://picsum.photos/seed/entrada-event/600/400')}" alt="${escapeHtml(event.nombre)}" loading="lazy"></div><div class="ticket-card__perforation"></div><div class="ticket-card__body"><p class="ticket-card__cat">${escapeHtml(event.categoria)}</p><h2 class="ticket-card__title">${escapeHtml(event.nombre)}</h2><p class="ticket-card__meta"><i class="bi bi-calendar-event"></i> ${date(event.fechaHora)}</p><p class="ticket-card__meta"><i class="bi bi-geo-alt"></i> ${escapeHtml(event.ubicacion)}</p></div></article></div>`).join('');
    } catch (error) { status.classList.add('d-none'); empty.textContent = 'No pudimos cargar los eventos. Inténtalo más tarde.'; empty.classList.remove('d-none'); }
  }
  document.getElementById('logoutBtn').addEventListener('click', async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.replace('login.html'); });
  load();
})();
