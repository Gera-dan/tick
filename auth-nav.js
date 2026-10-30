/* ==========================================================================
   auth-nav.js — estado de sesión en la navbar (compartido por las páginas)
   Uso: en el HTML, envolver el botón "Acceder" así:
     <span data-auth-slot style="display:contents"> <a ...>Acceder</a> </span>
   (opcional: data-auth-size="sm" para botones pequeños)
   Con sesión (entrada_token) muestra el nombre y "Cerrar sesión";
   sin sesión deja el botón "Acceder" original.
   ========================================================================== */
(() => {
  'use strict';

  const KEY_TOKEN = 'entrada_token';
  const KEY_NAME = 'entrada_nombre';
  // Todo lo que guarda Cuenta.js al iniciar sesión
  const SESSION_KEYS = ['entrada_token', 'entrada_nombre', 'entrada_correo', 'entrada_id'];
  const HOME_PAGE = 'index.html';
  const PANEL_PAGE = 'dashboard.html';
  const ME_ENDPOINT = '/api/users/me';

  function read(key) {
    try { return window.localStorage.getItem(key) || ''; } catch { return ''; }
  }

  function clearSession() {
    SESSION_KEYS.forEach((key) => {
      try { window.localStorage.removeItem(key); } catch { /* sin acceso a storage */ }
    });
  }

  function logout() {
    clearSession();
    window.location.replace(HOME_PAGE);
  }

  function buildLoggedIn(small) {
    const size = small ? ' btn-sm' : '';

    const userLink = document.createElement('a');
    userLink.href = PANEL_PAGE;
    userLink.className = 'navbar-text d-inline-flex align-items-center text-decoration-none fw-bold py-0';
    userLink.title = 'Ir a mi panel';

    const userIcon = document.createElement('i');
    userIcon.className = 'bi bi-person-circle me-2';

    const userName = document.createElement('span');
    userName.textContent = read(KEY_NAME) || 'Mi cuenta'; // textContent: nunca HTML
    userName.style.cssText = 'max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;';

    userLink.append(userIcon, userName);

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.className = `btn btn-outline-stamp${size}`;
    logoutBtn.innerHTML = '<i class="bi bi-box-arrow-right me-1"></i>Cerrar sesión';
    logoutBtn.addEventListener('click', logout);

    return [userLink, logoutBtn];
  }

  function render() {
    const loggedIn = Boolean(read(KEY_TOKEN));

    document.querySelectorAll('[data-auth-slot]').forEach((slot) => {
      // Guarda el botón "Acceder" original la primera vez
      if (!slot._loggedOutNodes) {
        slot._loggedOutNodes = Array.from(slot.childNodes).map((node) => node.cloneNode(true));
      }

      const small = slot.dataset.authSize === 'sm';
      if (loggedIn) {
        slot.replaceChildren(...buildLoggedIn(small));
      } else {
        slot.replaceChildren(...slot._loggedOutNodes.map((node) => node.cloneNode(true)));
      }
    });
  }

  // El token dura 7 días: si el servidor ya no lo acepta, limpia la sesión.
  async function verifySession() {
    const token = read(KEY_TOKEN);
    if (!token) return;

    try {
      const res = await fetch(ME_ENDPOINT, { headers: { Authorization: `Bearer ${token}` } });

      if (res.status === 401) {
        clearSession();
        window.location.reload(); // así también se actualiza el resto de la página
        return;
      }

      if (res.ok) {
        const user = await res.json();
        if (user && user.nombre && user.nombre !== read(KEY_NAME)) {
          window.localStorage.setItem(KEY_NAME, user.nombre);
          render();
        }
      }
    } catch {
      // Sin red o servidor dormido (plan gratuito): se conserva lo que hay.
    }
  }

  function init() {
    render();
    verifySession();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Botón "atrás" (caché del navegador) y cambios de sesión en otras pestañas
  window.addEventListener('pageshow', (event) => { if (event.persisted) render(); });
  window.addEventListener('storage', (event) => {
    if (event.key === KEY_TOKEN || event.key === KEY_NAME) render();
  });
})();
